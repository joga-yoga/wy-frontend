import { WyImage } from "@/components/custom/WyImage";

import { formatMultiLineText } from "../helpers";
import type { ProgramDay } from "../types";

export function OfferProgramItem({ day, title }: { day: ProgramDay; title?: string }) {
  return (
    <div className="flex items-start gap-4 md:gap-5">
      {day.imageId && (
        <div className="relative size-20 shrink-0 md:size-28">
          <WyImage
            src={day.imageId}
            alt={title || "Program"}
            fill
            sizes="(min-width: 768px) 112px, 80px"
            className="rounded-2xl object-cover"
          />
        </div>
      )}
      <div className="min-w-0 grow space-y-2">
        {title && <h3 className="text-item-title text-offer-ink">{title}</h3>}
        {day.description && (
          <div className="text-reading text-offer-ink md:text-offer-body">
            {formatMultiLineText(day.description)}
          </div>
        )}
      </div>
    </div>
  );
}
