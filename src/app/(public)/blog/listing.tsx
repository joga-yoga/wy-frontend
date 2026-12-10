import { notFound } from "next/navigation";
import { cache } from "react";

import { getPublishedArticles } from "./api";
import { BlogIndex } from "./blog-index";
import { parseBlogPage, parseBlogQuery } from "./pagination";
import type { BlogCategory, BlogRubric } from "./rubrics";
import { blogMetadata } from "./seo";

export type BlogSearchParams = Promise<Record<string, string | string[] | undefined>>;

// Metadata and content share the same filtered response during a render.
const readListing = cache(async (page: number, q: string, category?: BlogCategory) => {
  const list = await getPublishedArticles({ page, q, category });
  if (page > 1 && list.items.length === 0) notFound();
  return list;
});

async function loadBlogListing(searchParams: BlogSearchParams, rubric?: BlogRubric) {
  const params = await searchParams;
  const page = parseBlogPage(params.page);
  const q = parseBlogQuery(params.q);
  if (page === null || q === null) notFound();

  const { items, total } = await readListing(page, q, rubric?.slug);
  return { page, q, items, total };
}

export async function blogListingMetadata(searchParams: BlogSearchParams, rubric?: BlogRubric) {
  const { page, q, total } = await loadBlogListing(searchParams, rubric);
  return blogMetadata(undefined, page, { rubric, q, emptyRubric: !!rubric && total === 0 });
}

export async function BlogListing({
  searchParams,
  rubric,
}: {
  searchParams: BlogSearchParams;
  rubric?: BlogRubric;
}) {
  const listing = await loadBlogListing(searchParams, rubric);
  return <BlogIndex {...listing} rubric={rubric} />;
}
