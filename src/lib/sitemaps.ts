import { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { z } from "zod";

import { publishedIndex } from "@/app/(public)/blog/api";
import { blogRubrics, hasBlogRubric } from "@/app/(public)/blog/rubrics";
import { blogUrl } from "@/app/(public)/blog/seo";
import { cityStudiosPath, cityStylePath, styleHubPath } from "@/lib/directoryPaths";
import { studioProfilePath } from "@/lib/directorySearch";
import { getStyleCopy } from "@/lib/yogaStyleCopy";

const BASE_URL = "https://joga.yoga";
const API_URL = process.env.NEXT_PUBLIC_API_ENDPOINT;

const sitemapSlug = z
  .string()
  .min(1)
  .refine((value) => value !== "." && value !== ".." && !/[\s/\\?#<>]/.test(value));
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
    const read = (ms: number) =>
      fetch(baseUrl + path, { cache: "no-store", signal: AbortSignal.timeout(ms) });
    let response: Response;
    try {
      response = await read(timeoutMs);
    } catch {
      response = await read(3000);
    }
    if ([502, 503, 504].includes(response.status)) response = await read(2500);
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

async function sitemapCities() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 1800 });
  cacheTag("directory", "directory:cities");
  return readSitemapSource("/directory/cities", citySource, 12000);
}

export async function studioDirectorySitemap(): Promise<MetadataRoute.Sitemap> {
  // A failed source must never remove an entire group from a successful sitemap.
  const [cities, studios, styles, instructors] = await Promise.all([
    sitemapCities(),
    readSitemapSource("/public/studios/slugs", slugList),
    sitemapStyles(),
    readSitemapSource("/instructors/slugs", slugList),
  ]);
  const routes: MetadataRoute.Sitemap = [
    ...instructors.map((slug) => ({ url: BASE_URL + "/instruktor/" + slug })),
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

export function staticSitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    "/contact",
    "/pomoc",
    "/pomoc/studio",
    "/pomoc/instruktor",
    "/pomoc/solo",
    "/policy",
    "/terms",
    "/instruktorzy",
    "/instruktor/dodaj",
    "/studio/dodaj",
    "/system-dla-studiow-jogi",
    "/jak-dzialaja-zapisy",
    "/cennik",
    "/studia",
    ...["/wydarzenia", "/wyjazdy"].flatMap((section) => [
      section,
      section + "/dodaj",
      section + "/faq/travelers",
      section + "/faq/organizers",
    ]),
  ].map((path) => ({ url: BASE_URL + path }));
}

// Event and profile slugs are live visibility decisions. Never keep a stale
// public snapshot of withdrawn records. The other maps remain independent.
export async function eventSitemap(): Promise<MetadataRoute.Sitemap> {
  const sections = [
    ["workshops", "wydarzenia"],
    ["retreats", "wyjazdy"],
    ["courses", "kursy"],
  ] as const;
  return (
    await Promise.all(
      sections.map(async ([collection, section]) => {
        const slugs = await readSitemapSource("/" + collection + "/slugs", slugList);
        return slugs.map((slug) => ({ url: BASE_URL + "/" + section + "/" + slug }));
      }),
    )
  ).flat();
}

export async function articleSitemap(): Promise<MetadataRoute.Sitemap> {
  const items = await publishedIndex();
  return [
    { url: blogUrl() },
    ...blogRubrics
      .filter((r) => items.some((item) => hasBlogRubric(item.categories, r)))
      .map((r) => ({ url: blogUrl(r.slug) })),
    ...items.map((item) => ({ url: blogUrl(item.slug), lastModified: item.updated_at })),
  ];
}

const groups = ["static", "events", "articles", "directory"] as const;
const namespace = "http://www.sitemaps.org/schemas/sitemap/0.9";
const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>\n';
function xml(body: string, stable = false) {
  return new Response(xmlHeader + body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": stable ? "public, max-age=300" : "private, no-store",
      ...(stable
        ? { "Vercel-CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" }
        : {}),
    },
  });
}
export function sitemapIndex() {
  const children = groups
    .map((group) => `<sitemap><loc>${BASE_URL}/sitemap-${group}.xml</loc></sitemap>`)
    .join("\n");
  return xml(`<sitemapindex xmlns="${namespace}">\n${children}\n</sitemapindex>`, true);
}

function urlSet(entries: MetadataRoute.Sitemap, stable = false) {
  const seen = new Set<string>();
  const body = entries
    .map(({ url, lastModified }) => {
      const parsed = new URL(url);
      if (parsed.origin !== BASE_URL || parsed.search || parsed.hash || seen.has(parsed.href))
        throw new Error("Unexpected or duplicate sitemap URL");
      seen.add(parsed.href);
      const loc = parsed.href.replaceAll("&", "&amp;");
      const date = lastModified instanceof Date ? lastModified.toISOString() : lastModified;
      return `<url><loc>${loc}</loc>${date ? "<lastmod>" + date + "</lastmod>" : ""}</url>`;
    })
    .join("\n");
  return xml(`<urlset xmlns="${namespace}">\n${body}\n</urlset>`, stable);
}
export function staticXml() {
  return urlSet(staticSitemap(), true);
}
export async function dynamicXml(group: string, read: () => Promise<MetadataRoute.Sitemap>) {
  await connection();
  try {
    return urlSet(await read());
  } catch (error) {
    console.error(
      "Sitemap group unavailable",
      group,
      error instanceof Error ? error.message.slice(0, 120) : "invalid source",
    );
    return new Response("Temporarily unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store", "Retry-After": "60" },
    });
  }
}
