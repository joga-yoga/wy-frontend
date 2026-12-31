"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { amenityIcon } from "@/lib/amenityIcons";
import type { StudioAmenity } from "@/types/studio";

const AMENITIES_PREVIEW_COUNT = 10;

function amenityCountLabel(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (count === 1) return "udogodnienie";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return "udogodnienia";
  return "udogodnień";
}

export function AmenitiesSection({ amenities }: { amenities?: StudioAmenity[] }) {
  const [showAll, setShowAll] = useState(false);

  if (!amenities?.length) return null;

  const hasMore = amenities.length > AMENITIES_PREVIEW_COUNT;
  const visibleAmenities =
    showAll || !hasMore ? amenities : amenities.slice(0, AMENITIES_PREVIEW_COUNT);

  return (
    <section className="mx-auto max-w-5xl px-4 py-5">
      <h2 className="mb-4 text-section-title text-[#222222]">Udogodnienia</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {visibleAmenities.map((amenity) => {
          const Icon = amenityIcon(amenity.icon_id);
          return (
            <div key={amenity.id} className="flex items-center gap-2">
              <Icon className="h-5 w-5 shrink-0 text-gray-500" />
              <span className="min-w-0 wrap-anywhere text-reading text-[#444444]">
                {amenity.name}
              </span>
            </div>
          );
        })}
      </div>
      {hasMore && !showAll && (
        <Button
          variant="muted"
          className="mt-4 h-12 w-full rounded-xl"
          onClick={() => setShowAll(true)}
        >
          Pokaż wszystkie {amenities.length} {amenityCountLabel(amenities.length)}
        </Button>
      )}
    </section>
  );
}
