import { cityStudiosPath } from "./directoryPaths";

export const STUDIA_PATH = "/studia";
export const DIRECTORY_QUERY_MAX_LENGTH = 100;
export const DIRECTORY_SUGGESTION_LIMIT = 4;
export const DIRECTORY_SEARCH_PAGE_SIZE = 20;
const MAX_OFFSET = 100_000;

export type DirectoryCityMatch = { slug: string; name: string };
export type DirectoryStudioMatch = DirectoryCityMatch & { city: string | null };
export type DirectorySearchResults = {
  cities: DirectoryCityMatch[];
  studios: DirectoryStudioMatch[];
  has_more: boolean;
};

export function parseDirectoryQuery(value: string | string[] | undefined): string | null {
  if (value === undefined) return "";
  if (typeof value !== "string") return null;
  const query = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  const hasControl = Array.from(query).some((char) => {
    const code = char.charCodeAt(0);
    return code < 32 || code === 127;
  });
  return query.length <= DIRECTORY_QUERY_MAX_LENGTH && !hasControl ? query : null;
}

type CatalogueSearchParams = { q?: string | string[]; page?: string | string[] };

export function parseDirectorySearch(params: CatalogueSearchParams) {
  const q = parseDirectoryQuery(params.q);
  if (q === null) return null;
  if (!q) return { q, page: 1 };

  const rawPage = params.page ?? "1";
  if (typeof rawPage !== "string" || !/^\d+$/.test(rawPage)) return null;
  const page = Number(rawPage);
  if (!Number.isSafeInteger(page) || page < 1 || directorySearchOffset(page) > MAX_OFFSET) {
    return null;
  }
  return { q, page };
}

export function directorySearchOffset(page: number) {
  return (page - 1) * DIRECTORY_SEARCH_PAGE_SIZE;
}

export function directorySearchPath(q: string, page = 1) {
  if (!q) return STUDIA_PATH;
  const params = new URLSearchParams({ q });
  if (page > 1) params.set("page", String(page));
  return STUDIA_PATH + "?" + params.toString();
}

export function cityMatchPath(slug: string) {
  return cityStudiosPath(encodeURIComponent(slug));
}

export function studioProfilePath(slug: string) {
  return "/studio/" + encodeURIComponent(slug);
}
