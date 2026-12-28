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
        <h2
          id={id}
          className={
            studio
              ? "text-[18px] font-semibold text-[#222222]"
              : "flex items-center gap-2 text-[22px] font-semibold leading-[30px] text-[#222222]"
          }
        >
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
        "flex w-full items-stretch gap-3 overflow-hidden",
        wrap ? "min-h-[132px] md:min-h-[150px]" : "h-[150px] max-w-[366px] md:max-w-none",
        item.href && "transition-opacity hover:opacity-90",
      )}
    >
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-2xl bg-[#F7F7F7]",
          wrap ? "w-1/3 max-w-[150px]" : "h-[150px] w-[150px]",
        )}
      >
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

      <div className="flex min-w-0 flex-1 flex-col py-1">
        <div className={cn("text-m-header text-[#717171]", !wrap && "truncate")}>
          {item.dateLabel}
          {item.timeLabel ? `  ${item.timeLabel}` : ""}
        </div>

        <h3
          className={cn(
            "text-m-header font-semibold text-[#222222]",
            wrap ? "mt-2 break-words" : "mt-3 line-clamp-1",
          )}
        >
          {item.title}
        </h3>
        <p className="mt-1 line-clamp-4 text-m-sunscript-font text-[#717171]">{item.excerpt}</p>

        <div className="mt-auto truncate text-right text-sub-descript-18 text-[#222222]">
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
