import { Event } from "@/app/(public)/retreats/types";
import { getCachedEventList } from "@/lib/api/eventLists";

import { type CatalogueResult, eventCataloguePath } from "../eventCatalogue";
import { prepareSearchParams } from "../prepareSearchParams";

export async function getWorkshops(
  searchParams: URLSearchParams,
): Promise<{ items: Event[]; total: number }> {
  const preparedSearchParams = prepareSearchParams(searchParams);
  return getCachedEventList("workshops", preparedSearchParams.toString());
}

export async function getEventCatalogue(params: URLSearchParams): Promise<CatalogueResult> {
  const baseUrl = process.env.API_ENDPOINT ?? process.env.NEXT_PUBLIC_API_ENDPOINT;
  if (!baseUrl) throw new Error("NEXT_PUBLIC_API_ENDPOINT is not configured");
  const path = eventCataloguePath(params.toString(), Number(params.get("skip")));
  // Use the same live list for the server-rendered page and client continuations.
  const response = await fetch(baseUrl + path, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to fetch events: " + response.status);
  return response.json();
}
