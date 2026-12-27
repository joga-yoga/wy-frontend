import { cacheLife, cacheTag } from "next/cache";
import { headers } from "next/headers";

import { getPublishedArticle, getPublishedArticles, revisionHeader } from "./api";
import type { BlogCategory } from "./rubrics";

// Next includes all arguments in the cache key. The proxy replaces client-supplied
// versions and verifies live visibility before a new request can read this cache.
async function articleForVersion(slug: string, revision: string) {
  "use cache";
  cacheLife({ stale: 0, revalidate: 900, expire: 3600 });
  cacheTag("blog", "blog:" + slug);
  if (!revision) throw new Error("Missing article revision");
  return getPublishedArticle(slug);
}
async function listingForVersion(
  page: number,
  category: BlogCategory | undefined,
  revision: string,
) {
  "use cache";
  cacheLife({ stale: 0, revalidate: 900, expire: 3600 });
  cacheTag("blog");
  if (!revision) throw new Error("Missing listing revision");
  return getPublishedArticles({ page, category });
}

export async function readPublicArticle(slug: string) {
  const revision = (await headers()).get(revisionHeader);
  return revision ? articleForVersion(slug, revision) : getPublishedArticle(slug);
}
export async function readPublicListing(page: number, q: string, category?: BlogCategory) {
  const revision = (await headers()).get(revisionHeader);
  return revision && !q
    ? listingForVersion(page, category, revision)
    : getPublishedArticles({ page, q, category });
}
