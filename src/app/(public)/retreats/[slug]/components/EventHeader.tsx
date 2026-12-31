"use client";

import { ShareIcon } from "lucide-react";
import React from "react";

import { BookmarkButton } from "@/components/custom/BookmarkButton";
import { useEventsFilter } from "@/context/EventsFilterContext";
import { cn } from "@/lib/utils";

interface EventHeaderProps {
  title: string;
  eventId: string;
}

export const EventHeader: React.FC<EventHeaderProps> = ({ title, eventId }) => {
  const { bookmarkedEventIds, addBookmark, removeBookmark } = useEventsFilter();
  const isBookmarked = bookmarkedEventIds.includes(eventId);

  const handleBookmarkClick = () => {
    if (isBookmarked) {
      removeBookmark(eventId);
    } else {
      addBookmark(eventId);
    }
  };

  const getCleanUrl = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("from");
    return url.toString();
  };

  const handleShareClick = async () => {
    const cleanUrl = getCleanUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Check out this event: ${title}`,
          url: cleanUrl,
        });
      } catch (error) {
        console.error("Error sharing:", error);
      }
    } else {
      try {
        await navigator.clipboard.writeText(cleanUrl);
        alert("Link copied to clipboard!");
      } catch (err) {
        console.error("Could not copy text: ", err);
      }
    }
  };

  return (
    <section aria-labelledby="event-title-and-images">
      <div className="flex flex-wrap justify-between items-start gap-2 md:gap-5">
        <h1
          id="event-title-and-images"
          className="min-w-[min(100%,11rem)] flex-1 max-w-3xl wrap-anywhere text-balance text-page-title text-offer-ink md:text-h-middle md:leading-[1.2]"
        >
          {title}
        </h1>
        <div className="ml-auto flex shrink-0 items-center gap-1 text-offer-ink md:gap-2">
          <button
            aria-label="Udostępnij"
            onClick={handleShareClick}
            className={cn(
              "flex items-center justify-center bg-gray-100 rounded-full",
              "h-8 w-8 md:h-10 md:w-10",
              "hover:bg-gray-200 duration-200",
            )}
          >
            <ShareIcon className="size-5 stroke-[1.75px] md:size-6 md:stroke-[1.5px]" />
          </button>
          <BookmarkButton
            label={isBookmarked ? "Usuń z ulubionych" : "Zapisz w ulubionych"}
            isActive={isBookmarked}
            toggleHandler={handleBookmarkClick}
            size="small"
          />
        </div>
      </div>
    </section>
  );
};
