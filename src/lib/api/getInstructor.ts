import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";

import type { InstructorDetails } from "@/types/instructor";

async function getCachedInstructor(slug: string): Promise<InstructorDetails | null> {
  "use cache";

  cacheLife({ stale: 900, revalidate: 900, expire: 3600 });
  cacheTag("instructors", `instructor:${slug}`);

  return fetchInstructor(slug);
}

// Metadata and the profile share one live snapshot for this request.
export const getLiveInstructor = cache((slug: string) =>
  fetchInstructor(slug, { cache: "no-store" }),
);

async function fetchInstructor(
  slug: string,
  init?: RequestInit,
): Promise<InstructorDetails | null> {
  const baseUrl = process.env.API_ENDPOINT ?? process.env.NEXT_PUBLIC_API_ENDPOINT;
  if (!baseUrl) {
    throw new Error("API_ENDPOINT or NEXT_PUBLIC_API_ENDPOINT is not configured");
  }

  const res = await fetch(`${baseUrl}/instructor/${slug}`, init);

  if (res.status === 404) {
    // Return a sentinel: errors crossing a use-cache boundary lose their identity.
    return null;
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch instructor: ${res.status} ${res.statusText}`);
  }

  return res.json();
}

export async function getInstructor(slug: string): Promise<InstructorDetails | null> {
  try {
    return await getCachedInstructor(slug);
  } catch (error) {
    console.error("Error fetching instructor:", error);
    throw error;
  }
}
