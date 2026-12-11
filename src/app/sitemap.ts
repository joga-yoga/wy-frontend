import { MetadataRoute } from "next";
import { connection } from "next/server";
import { z } from "zod";

import { getPublishedArticles } from "@/app/(public)/blog/api";
import { articleSitemapEntries, blogRubricSitemapEntries } from "@/app/(public)/blog/seo";
import { cityStudiosPath, cityStylePath, styleHubPath } from "@/lib/directoryPaths";
import { studioProfilePath } from "@/lib/directorySearch";
import { getStyleCopy } from "@/lib/yogaStyleCopy";

const BASE_URL = "https://joga.yoga";
const API_URL = process.env.NEXT_PUBLIC_API_ENDPOINT;

const directorySlug = z
  .string()
  .min(1)
  .refine((value) => !/[/?#]/.test(value));
const citySource = z.array(z.object({ slug: directorySlug }));
const studioSource = z.array(directorySlug);
const styleSource = z.array(
  z.object({ city_slug: directorySlug.nullable(), style_slug: directorySlug }),
);

async function readDirectorySource<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const baseUrl = process.env.API_ENDPOINT ?? API_URL;
  if (!baseUrl) throw new Error("Directory sitemap API endpoint is not configured");

  try {
    const response = await fetch(baseUrl + path, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return schema.parse(await response.json());
  } catch (error) {
    throw new Error("Could not read the studio sitemap source " + path, { cause: error });
  }
}

async function studioDirectorySitemap(): Promise<MetadataRoute.Sitemap> {
  // A failed source must never remove an entire group from a successful sitemap.
  const [cities, studios, styles] = await Promise.all([
    readDirectorySource("/directory/cities", citySource),
    readDirectorySource("/public/studios/slugs", studioSource),
    readDirectorySource("/directory/style-pages", styleSource),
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

  let workshopRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/workshops/slugs`);
    if (res.ok) {
      const slugs: string[] = await res.json();
      workshopRoutes = slugs.map((slug) => ({
        url: `${BASE_URL}/wydarzenia/${slug}`,
        changeFrequency: "daily" as const,
        priority: 0.8,
      }));
    }
  } catch (error) {
    console.error("Failed to fetch workshop slugs for sitemap", error);
  }

  let retreatRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/retreats/slugs`);
    if (res.ok) {
      const slugs: string[] = await res.json();
      retreatRoutes = slugs.map((slug) => ({
        url: `${BASE_URL}/wyjazdy/${slug}`,
        changeFrequency: "daily" as const,
        priority: 0.8,
      }));
    }
  } catch (error) {
    console.error("Failed to fetch retreat slugs for sitemap", error);
  }

  let courseRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/courses/slugs`);
    if (res.ok) {
      const slugs: string[] = await res.json();
      courseRoutes = slugs.map((slug) => ({
        url: `${BASE_URL}/kursy/${slug}`,
        changeFrequency: "daily" as const,
        priority: 0.8,
      }));
    }
  } catch (error) {
    console.error("Failed to fetch course slugs for sitemap", error);
  }

  let instructorRoutes: MetadataRoute.Sitemap = [];
  try {
    const res = await fetch(`${API_URL}/instructors/slugs`);
    if (res.ok) {
      const slugs: string[] = await res.json();
      instructorRoutes = slugs.map((slug) => ({
        url: `${BASE_URL}/instruktor/${slug}`,
        // lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }));
    }
  } catch (error) {
    console.error("Failed to fetch instructor slugs for sitemap", error);
  }

  const directoryRoutes = await studioDirectorySitemap();

  // Fail the sitemap request on a blog outage rather than silently deleting published
  // URLs from a successful sitemap. Fixtures never participate, even during next dev.
  const articles = await getPublishedArticles({ allowFixtures: false });

  return [
    ...staticRoutes,
    ...staticWorkshopRoutes,
    ...staticRetreatRoutes,
    ...workshopRoutes,
    ...retreatRoutes,
    ...courseRoutes,
    ...instructorRoutes,
    ...directoryRoutes,
    ...blogRubricSitemapEntries(articles),
    ...articleSitemapEntries(articles),
  ];
}
