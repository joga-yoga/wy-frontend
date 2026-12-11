import { z } from "zod";

import type { DirectorySearchResults } from "@/lib/directorySearch";

const cityMatch = z.object({ slug: z.string().min(1), name: z.string().min(1) });
const searchResults = z.object({
  cities: z.array(cityMatch),
  studios: z.array(cityMatch.extend({ city: z.string().nullable() })),
  has_more: z.boolean(),
});

export async function getDirectorySearch(
  q: string,
  limit: number,
  offset = 0,
  signal?: AbortSignal,
): Promise<DirectorySearchResults> {
  const baseUrl = process.env.API_ENDPOINT ?? process.env.NEXT_PUBLIC_API_ENDPOINT;
  if (!baseUrl) throw new Error("Directory API endpoint is not configured");

  const params = new URLSearchParams({ q, limit: String(limit), offset: String(offset) });
  const timeout = AbortSignal.timeout(5000);
  const response = await fetch(baseUrl + "/directory/search?" + params, {
    cache: "no-store",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) throw new Error("Directory search failed: " + response.status);
  return searchResults.parse(await response.json());
}
