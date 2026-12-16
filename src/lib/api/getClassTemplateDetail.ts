import { cache } from "react";

import type { ClassTemplateDetail } from "@/app/(public)/studio/[slug]/classes/types";

// Deduplicate metadata and page reads without keeping a removed template or a 404
// across requests.
export const getClassTemplateDetail = cache(
  async (studioSlug: string, classSlug: string): Promise<ClassTemplateDetail | null> => {
    const baseUrl = process.env.NEXT_PUBLIC_API_ENDPOINT;
    if (!baseUrl) {
      throw new Error("NEXT_PUBLIC_API_ENDPOINT is not configured");
    }

    const res = await fetch(
      `${baseUrl}/public/studios/${studioSlug}/class-templates/${classSlug}`,
      {
        cache: "no-store",
      },
    );
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new Error(`Failed to fetch class template: ${res.status} ${res.statusText}`);
    }

    return res.json();
  },
);
