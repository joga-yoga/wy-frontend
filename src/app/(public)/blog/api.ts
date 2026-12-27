import { isAxiosError } from "axios";
import { z, ZodError } from "zod";

import { axiosInstance } from "@/lib/axiosInstance";

import { BLOG_PAGE_SIZE } from "./pagination";
import type { BlogCategory } from "./rubrics";
import {
  articleCollectionSchema,
  type ArticleDetail,
  articleDetailSchema,
  type ArticleList,
  articleListSchema,
} from "./types";

export const ARTICLES_ENDPOINT = "/public/articles";

export type ArticleFilters = { q?: string; category?: BlogCategory };
type ArticleListQuery = ArticleFilters & Partial<{ limit: number; offset: number }>;

export function usesArticleFixtures(): boolean {
  return process.env.NODE_ENV === "development" && process.env.BLOG_USE_LOCAL_FIXTURES === "1";
}

// Server-only consumers (pages, sitemap and proxy). Use the shared HTTP client and the
// existing server API_ENDPOINT override; never log response bodies or axios configs.
async function requestArticles(
  path: string,
  params?: ArticleListQuery & { compact?: boolean; slug?: string },
): Promise<unknown> {
  const baseURL = process.env.API_ENDPOINT ?? process.env.NEXT_PUBLIC_API_ENDPOINT;
  if (!baseURL) throw new Error("Article API endpoint is not configured");
  // Bound retries to transient read failures. Never retry a 404 or malformed data.
  for (const timeout of [5000, 3500]) {
    try {
      const response = await axiosInstance.get<unknown>(path, { baseURL, timeout, params });
      return response.data;
    } catch (error) {
      if (
        !isAxiosError(error) ||
        timeout === 3500 ||
        !(
          ["ECONNABORTED", "ECONNRESET", "ETIMEDOUT"].includes(error.code ?? "") ||
          [502, 503, 504].includes(error.response?.status ?? 0)
        )
      )
        throw error;
    }
  }
  throw new Error("Article service unavailable");
}

export function getPublishedArticles({
  page,
  q,
  category,
  allowFixtures,
}: ArticleFilters & { allowFixtures?: boolean; page?: number } = {}): Promise<ArticleList> {
  return loadPublishedArticles(
    {
      ...(page === undefined ? {} : { limit: BLOG_PAGE_SIZE, offset: (page - 1) * BLOG_PAGE_SIZE }),
      ...(q ? { q } : {}),
      ...(category ? { category } : {}),
    },
    allowFixtures,
  );
}

export async function publishedArticlePageExists(
  page: number,
  { q, category }: ArticleFilters = {},
): Promise<boolean> {
  const { total } = await loadPublishedArticles({
    limit: 1,
    offset: 0,
    ...(q ? { q } : {}),
    ...(category ? { category } : {}),
  });
  return page === 1 || (page - 1) * BLOG_PAGE_SIZE < total;
}

async function loadPublishedArticles(
  query: ArticleListQuery,
  allowFixtures = true,
): Promise<ArticleList> {
  const { limit, offset = 0 } = query;
  try {
    let data: unknown;
    if (allowFixtures && usesArticleFixtures()) {
      const fixtures = (await import("./fixtures")).articleFixtureList(query);
      data =
        limit === undefined
          ? fixtures
          : { ...fixtures, items: fixtures.items.slice(offset, offset + limit) };
    } else {
      data = await requestArticles(
        ARTICLES_ENDPOINT,
        Object.keys(query).length ? query : undefined,
      );
    }
    if (limit === undefined) return articleCollectionSchema.parse(data);
    const list = articleListSchema.parse(data);
    if (list.items.length !== Math.min(limit, Math.max(0, list.total - offset))) {
      throw new Error("Unexpected article page size");
    }
    return list;
  } catch (error) {
    logArticleFailure("list", error);
    throw new Error("Article service unavailable");
  }
}

export async function getPublishedArticle(slug: string): Promise<ArticleDetail | null> {
  try {
    if (usesArticleFixtures()) {
      const data = (await import("./fixtures")).articleFixtures.find(
        (article) => article.slug === slug,
      );
      return data ? articleDetailSchema.parse(data) : null;
    }
    const data = await requestArticles(`${ARTICLES_ENDPOINT}/${encodeURIComponent(slug)}`);
    const article = articleDetailSchema.parse(data);
    if (article.slug !== slug) throw new Error("Article slug mismatch");
    return article;
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null;
    logArticleFailure("detail", error);
    throw new Error("Article service unavailable");
  }
}

function logArticleFailure(operation: string, error: unknown) {
  console.error("Article API failure", {
    operation,
    status: isAxiosError(error) ? error.response?.status : undefined,
    reason:
      error instanceof ZodError
        ? error.issues.map((issue) => `${issue.path.join(".")}: ${issue.code}`)
        : isAxiosError(error)
          ? error.code
          : error instanceof Error
            ? error.message
            : "Unknown error",
  });
}

const indexVersion = z.object({
  total: z.number().int().nonnegative(),
  revision: z.string().regex(/^[a-f0-9]{64}$/),
});
const articleSlug = z
  .string()
  .min(1)
  .refine((slug) => !/[/?#]/.test(slug) && slug !== "." && slug !== "..");

const navigationSchema = z
  .object({
    total: z.number().int().min(0).max(6),
    items: z.array(
      z.object({
        slug: articleSlug,
        title: z.string().trim().min(1),
        published_at: z.string().datetime({ offset: true }).nullable(),
      }),
    ),
  })
  .refine(
    ({ total, items }) =>
      items.length === total && new Set(items.map((item) => item.slug)).size === total,
  );

// This optional block has its own time budget. Do not retry the catalogue or
// turn a transport error into a cacheable, authoritative empty publication list.
export async function getReadingLinks(pinned: string[]) {
  const baseURL = process.env.API_ENDPOINT ?? process.env.NEXT_PUBLIC_API_ENDPOINT;
  if (!baseURL) throw new Error("Article API endpoint is not configured");
  try {
    const { data } = await axiosInstance.get<unknown>(ARTICLES_ENDPOINT + "/navigation/links", {
      baseURL,
      params: { pinned: pinned.join(",") },
      timeout: 1800,
      signal: AbortSignal.timeout(2000),
    });
    return navigationSchema.parse(data).items;
  } catch (error) {
    logArticleFailure("navigation", error);
    throw new Error("Article navigation unavailable");
  }
}

const articleIndex = indexVersion
  .extend({
    items: z.array(
      z.object({
        slug: articleSlug,
        title: z.string().min(1),
        updated_at: z.string().datetime({ offset: true }),
        categories: z.array(z.string()),
        robots: z.string().nullable(),
      }),
    ),
  })
  .refine(
    ({ total, items }) =>
      items.length === total && new Set(items.map((a) => a.slug)).size === total,
  );

export const revisionHeader = "x-joga-blog-revision";

export async function publishedVersion(slug?: string, category?: BlogCategory) {
  return indexVersion.parse(
    await requestArticles(ARTICLES_ENDPOINT + "/index/entries", { compact: true, slug, category }),
  );
}

export async function publishedIndexSnapshot() {
  const snapshot = articleIndex.parse(await requestArticles(ARTICLES_ENDPOINT + "/index/entries"));
  const items = snapshot.items.filter(
    (a) =>
      !a.robots
        ?.toLowerCase()
        .split(/[\s,]+/)
        .some((r) => r === "noindex" || r === "none"),
  );
  return { revision: snapshot.revision, items };
}

export async function publishedIndex() {
  return (await publishedIndexSnapshot()).items;
}
