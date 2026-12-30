import type { Event } from "@/app/(public)/retreats/types";

import { EVENTS_PER_PAGE } from "./offerPagination";
import { prepareSearchParams } from "./prepareSearchParams";

export type CatalogueEvent = Event & { details_type: "course" | "workshop" };
export type CatalogueResult = { items: CatalogueEvent[]; total: number };

export function eventCataloguePath(query: string, skip: number) {
  const params = new URLSearchParams(query);
  params.set("skip", String(skip));
  params.set("limit", String(EVENTS_PER_PAGE));
  params.set("sortBy", params.get("sortBy") === "price" ? "price" : "start_date");
  params.set("sortOrder", params.get("sortOrder") === "desc" ? "desc" : "asc");
  return "/public/events/catalogue?" + prepareSearchParams(params).toString();
}
