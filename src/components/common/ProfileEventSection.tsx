"use client";

import { ImageIcon } from "lucide-react";

import { WyImage } from "@/components/custom/WyImage";
import { DetailPageLink } from "@/components/navigation/DetailPageLink";
import { cn } from "@/lib/utils";

export type ProfileEventCardViewModel = {
  id: string;
  href: string | null;
  dateLabel: string;
  timeLabel: string | null;
  title: string;
  excerpt: string;
  priceLabel: string;
  imageId: string | null;
};

type ProfileEventSectionProps = {
  id: string;
  title: string;
  items: ProfileEventCardViewModel[];
  studio?: boolean;
  wrapCards?: boolean;
};

export function ProfileEventSection({
  id,
  title,
  items,
  studio,
  wrapCards = studio,
}: ProfileEventSectionProps) {
  const emoji = title === "Wyjazdy" ? "🏕️" : title === "Wydarzenia" ? "🧘" : null;

  return (
    <section
      className={studio ? "mx-auto max-w-5xl px-4 py-5" : "px-4 py-7 md:px-8 md:py-10"}
      aria-labelledby={id}
    >
      <div className="flex flex-col gap-1">
        <h2 id={id} className="flex items-center gap-2 text-section-title text-[#222222]">
          {!studio && emoji && (
            <span className="text-[22px] leading-none" aria-hidden="true">
              {emoji}
            </span>
          )}
          <span>{title}</span>
        </h2>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((item) => (
          <ProfileEventCard key={item.id} item={item} wrap={wrapCards} />
        ))}
      </div>
    </section>
  );
}

function ProfileEventCard({ item, wrap }: { item: ProfileEventCardViewModel; wrap?: boolean }) {
  const content = (
    <article
      className={cn(
        "flex min-h-[132px] w-full items-stretch gap-3 md:min-h-[150px]",
        !wrap && "max-w-[366px] md:max-w-none",
        item.href && "transition-opacity hover:opacity-90",
      )}
    >
      <div className="relative w-1/3 max-w-[150px] shrink-0 overflow-hidden rounded-2xl bg-[#F7F7F7]">
        {item.imageId ? (
          <WyImage
            src={item.imageId}
            alt={item.title}
            fill
            className="object-cover"
            sizes="150px"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageIcon className="h-8 w-8 text-[#B0B0B0]" />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col wrap-anywhere py-1">
        <div className="text-sm text-gray-600">
          {item.dateLabel}
          {item.timeLabel ? `  ${item.timeLabel}` : ""}
        </div>

        <h3 className="mt-2 text-item-title text-[#222222]">{item.title}</h3>
        <p className={cn("mt-1 text-reading text-gray-700", item.href && "line-clamp-4")}>
          {item.excerpt}
        </p>

        <div className="mt-auto pt-2 text-right text-sub-descript-18 text-[#222222]">
          {item.priceLabel}
        </div>
      </div>
    </article>
  );

  if (!item.href) {
    return content;
  }

  return (
    <DetailPageLink href={item.href} className="block h-full">
      {content}
    </DetailPageLink>
  );
}
