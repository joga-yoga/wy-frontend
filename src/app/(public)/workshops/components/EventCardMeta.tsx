"use client";

import { Calendar } from "lucide-react";

import { BookmarkButton } from "@/components/custom/BookmarkButton";
import { useEventsFilter } from "@/context/EventsFilterContext";

export function EventCardHeader({ id, date }: { id: string; date: string }) {
  const { bookmarkedEventIds, addBookmark, removeBookmark } = useEventsFilter();
  const saved = bookmarkedEventIds.includes(id);

  return (
    <div className="flex items-center justify-between gap-2 w-full min-h-8 md:min-h-[55px]">
      <div className="flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-0.5 md:py-1.5 rounded-[4px] bg-gray-100">
        <Calendar className="size-6 lg:size-7 shrink-0" />
        <span className="text-lg sm:text-xl lg:text-2xl font-medium text-black leading-tight md:pt-[2px]">
          {date}
        </span>
      </div>
      <BookmarkButton
        isActive={saved}
        label={saved ? "Usuń z zapisanych" : "Dodaj do zapisanych"}
        toggleHandler={(e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          if (saved) removeBookmark(id);
          else addBookmark(id);
        }}
        variant="black"
      />
    </div>
  );
}

export function EventTypeBadge({ kind }: { kind: "course" | "workshop" }) {
  const course = kind === "course";
  return (
    <span className="pointer-events-none absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-[4px] bg-white/95 px-2.5 py-1 text-sm md:text-base font-medium text-black">
      <img
        src={course ? "/images/logo/logo-courses.png" : "/images/logo/logo-workshops.png"}
        className="size-5 md:size-6"
        alt=""
      />
      {course ? "Kurs" : "Wydarzenie"}
    </span>
  );
}
