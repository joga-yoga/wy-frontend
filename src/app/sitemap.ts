import { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { z } from "zod";

import { getPublishedArticles } from "@/app/(public)/blog/api";
import { articleSitemapEntries, blogRubricSitemapEntries } from "@/app/(public)/blog/seo";
import { cityStudiosPath, cityStylePath, styleHubPath } from "@/lib/directoryPaths";
import { studioProfilePath } from "@/lib/directorySearch";
import { getStyleCopy } from "@/lib/yogaStyleCopy";

const BASE_URL = "https://joga.yoga";
const API_URL = process.env.NEXT_PUBLIC_API_ENDPOINT;

const sitemapSlug = z
  .string()
  .min(1)
  .refine((value) => !/[/?#]/.test(value));
const citySource = z.array(z.object({ slug: sitemapSlug }));
const slugList = z.array(sitemapSlug);
const styleSource = z.array(
  z.object({ city_slug: sitemapSlug.nullable(), style_slug: sitemapSlug }),
);

async function readSitemapSource<T>(
  path: string,
  schema: z.ZodType<T>,
  timeoutMs = 8000,
): Promise<T> {
  const baseUrl = process.env.API_ENDPOINT ?? API_URL;
  if (!baseUrl) throw new Error("Sitemap API endpoint is not configured");

  try {
    const response = await fetch(baseUrl + path, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return schema.parse(await response.json());
  } catch (error) {
    throw new Error("Could not read the sitemap source " + path, { cause: error });
  }
}

// Style aggregation can take longer than the ordinary directory requests.
// Cache only validated public style data. Profile membership stays request-time.
async function sitemapStyles() {
  "use cache";
  cacheLife({ stale: 600, revalidate: 600, expire: 3600 });
  cacheTag("directory", "directory:styles");
  return readSitemapSource("/directory/style-pages", styleSource, 20_000);
}

async function studioDirectorySitemap(): Promise<MetadataRoute.Sitemap> {
  // A failed source must never remove an entire group from a successful sitemap.
  const [cities, studios, styles] = await Promise.all([
    readSitemapSource("/directory/cities", citySource),
    readSitemapSource("/public/studios/slugs", slugList),
    sitemapStyles(),
  ]);
  const routes: MetadataRoute.Sitemap = [
    ...cities.map(({ slug }) => ({
      url: BASE_URL + cityStudiosPath(slug),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...studios.map((slug) => ({
      url: BASE_URL + studioProfilePath(slug),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...styles
      .filter(({ style_slug }) => getStyleCopy(style_slug))
      .map(({ city_slug, style_slug }) => ({
        url:
          BASE_URL + (city_slug ? cityStylePath(city_slug, style_slug) : styleHubPath(style_slug)),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
  ];
  return [...new Map(routes.map((route) => [route.url, route])).values()];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();

  const staticRoutes = [
    "/",
    "/contact",
    "/blog",
    "/policy",
    "/terms",
    // The instructor directory. Every card on it links to a claimed profile, and
    // `/instructors/slugs` below lists exactly the same set — both go through
    // `publicly_listable` on the backend — so no entry here points at a noindex page.
    "/instruktorzy",
    "/instruktor/dodaj",
    "/studio/dodaj",
    "/system-dla-studiow-jogi",
    "/cennik",
    // The studio directory index. Every city it links to is in `cityRoutes` below and every
    // studio it links to is in `studioRoutes`, so nothing here reaches an unlisted page.
    "/studia",
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    changeFrequency: "monthly" as const,
    priority: route === "/" ? 1 : 0.7,
  }));

  const staticWorkshopRoutes = [
    "/wydarzenia",
    "/wydarzenia/dodaj",
    "/wydarzenia/faq/travelers",
    "/wydarzenia/faq/organizers",
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    changeFrequency: "monthly" as const,
    priority: route === "/wydarzenia" ? 0.9 : 0.7,
  }));

  const staticRetreatRoutes = [
    "/wyjazdy",
    "/wyjazdy/dodaj",
    "/wyjazdy/faq/travelers",
    "/wyjazdy/faq/organizers",
  ].map((route) => ({
    url: `${BASE_URL}${route}`,
    changeFrequency: "monthly" as const,
    priority: route === "/wyjazdy" ? 0.9 : 0.7,
  }));

  // Empty collections are valid. A failed request must not publish incomplete XML.
  const [workshops, retreats, courses, instructors, directoryRoutes, articles] = await Promise.all([
    readSitemapSource("/workshops/slugs", slugList),
    readSitemapSource("/retreats/slugs", slugList),
    readSitemapSource("/courses/slugs", slugList),
    readSitemapSource("/instructors/slugs", slugList),
    studioDirectorySitemap(),
    getPublishedArticles({ allowFixtures: false }),
  ]);

  function routes(
    section: string,
    slugs: string[],
    changeFrequency: "daily" | "weekly",
  ): MetadataRoute.Sitemap {
    return slugs.map((slug) => ({
      url: BASE_URL + "/" + section + "/" + slug,
      changeFrequency,
      priority: changeFrequency === "daily" ? 0.8 : 0.7,
    }));
  }

  return [
    ...staticRoutes,
    ...staticWorkshopRoutes,
    ...staticRetreatRoutes,
    ...routes("wydarzenia", workshops, "daily"),
    ...routes("wyjazdy", retreats, "daily"),
    ...routes("kursy", courses, "daily"),
    ...routes("instruktor", instructors, "weekly"),
    ...directoryRoutes,
    ...blogRubricSitemapEntries(articles),
    ...articleSitemapEntries(articles),
  ];
}
