export type OfferCatalogue = "wyjazdy" | "wydarzenia";

export const EVENTS_PER_PAGE = 10;

export function cataloguePath(section: OfferCatalogue, page: number) {
  return page === 1 ? "/" + section : "/" + section + "/strona/" + page;
}

export function catalogueOffset(segment: string) {
  const page = Number(segment);
  if (!Number.isSafeInteger(page) || page < 2 || String(page) !== segment) return null;
  const skip = (page - 1) * EVENTS_PER_PAGE;
  return skip <= 2_147_483_647 ? skip : null;
}

// Do not expose a crawlable URL for every search/filter combination.
export function nextCatalogueLink(section: OfferCatalogue, skip: number, params: URLSearchParams) {
  if (!skip || skip % EVENTS_PER_PAGE !== 0) return null;
  for (const key of params.keys()) {
    if (!key.startsWith("utm_") && key !== "gclid" && key !== "fbclid") return null;
  }
  return cataloguePath(section, skip / EVENTS_PER_PAGE + 1);
}

export function continuationNumbers(total: number) {
  const count = Math.ceil(total / EVENTS_PER_PAGE);
  return Array.from({ length: Math.max(0, count - 1) }, (_, i) => String(i + 2));
}
