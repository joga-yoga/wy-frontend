import type { BlogCategory } from "./rubrics";

export const BLOG_PAGE_SIZE = 12;
export const BLOG_QUERY_MAX_LENGTH = 160;

export function parseBlogQuery(value: string | string[] | undefined): string | null {
  if (value === undefined) return "";
  if (typeof value !== "string") return null;
  const query = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  const hasControl = Array.from(query).some(
    (char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127,
  );
  return query.length <= BLOG_QUERY_MAX_LENGTH && !hasControl ? query : null;
}
const MAX_PAGE = Math.floor(2_147_483_647 / BLOG_PAGE_SIZE) + 1;

export function parseBlogPage(value: string | string[] | undefined): number | null {
  if (value === undefined) return 1;
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 && page <= MAX_PAGE ? page : null;
}

export function normalizeBlogPage(params: URLSearchParams): "invalid" | "unchanged" | "normalized" {
  const values = params.getAll("page");
  const page = parseBlogPage(values.length > 1 ? values : values[0]);
  if (page === null) return "invalid";
  if (!values.length || (page > 1 && values[0] === String(page))) return "unchanged";

  if (page === 1) params.delete("page");
  else params.set("page", String(page));
  return "normalized";
}

export function normalizeBlogList(params: URLSearchParams): "invalid" | "unchanged" | "normalized" {
  const values = params.getAll("q");
  const q = parseBlogQuery(values.length > 1 ? values : values[0]);
  if (q === null) return "invalid";

  const pagination = normalizeBlogPage(params);
  if (pagination === "invalid") return pagination;
  if (!values.length || (q && values[0] === q)) return pagination;

  if (q) params.set("q", q);
  else params.delete("q");
  return "normalized";
}

export function blogIndexPath(page = 1, category?: BlogCategory, q?: string): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const path = category ? `/blog/${category}` : "/blog";
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function blogPageNumbers(page: number, totalPages: number): number[] {
  return [...new Set([1, page - 1, page, page + 1, totalPages])]
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);
}
