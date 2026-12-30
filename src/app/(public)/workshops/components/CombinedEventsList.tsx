"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

import { CourseCard, type CourseCardEvent } from "@/app/(public)/courses/CourseCard";
import { Event } from "@/app/(public)/retreats/types";
import { DetailPageLink } from "@/components/navigation/DetailPageLink";
import { OfferLoadMore } from "@/components/navigation/OfferLoadMore";
import { Separator } from "@/components/ui/separator";
import { useEventsFilter } from "@/context/EventsFilterContext";
import { axiosInstance } from "@/lib/axiosInstance";
import {
  type CatalogueEvent,
  type CatalogueResult,
  eventCataloguePath,
} from "@/lib/eventCatalogue";
import { nextCatalogueLink } from "@/lib/offerPagination";

import { WorkshopCard } from "../WorkshopCard";

interface CombinedEventsListProps {
  initialEvents: CatalogueEvent[];
  initialTotal: number;
  offset?: number;
  query?: string;
}

function mergeAndSort(
  workshops: Event[],
  courses: CourseCardEvent[],
  sortBy: string | null,
  sortOrder: string | null,
): CatalogueEvent[] {
  const tagged: CatalogueEvent[] = [
    ...workshops.map((e) => ({ ...e, details_type: "workshop" as const })),
    ...courses.map((e) => ({ ...e, details_type: "course" as const })),
  ];
  const dir = sortOrder === "desc" ? -1 : 1;
  return tagged.sort((a, b) => {
    if (sortBy === "price") {
      const pa = a.price ?? Infinity;
      const pb = b.price ?? Infinity;
      return (pa - pb) * dir;
    }
    // default: sort by start_date
    if (!a.start_date) return 1;
    if (!b.start_date) return -1;
    return (new Date(a.start_date).getTime() - new Date(b.start_date).getTime()) * dir;
  });
}

const CombinedEventsList: React.FC<CombinedEventsListProps> = ({
  initialEvents,
  initialTotal,
  offset = 0,
  query = "",
}) => {
  const searchParams = new URLSearchParams(query);
  const { debouncedSearchTerm, isBookmarksActive, bookmarkedEventIds } = useEventsFilter();

  const [events, setEvents] = useState(initialEvents);
  const [total, setTotal] = useState(initialTotal);
  const [skip, setSkip] = useState(offset + initialEvents.length);
  const [loadFailed, setLoadFailed] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const [saved, setSaved] = useState<{ workshops: Event[]; courses: CourseCardEvent[] } | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEvents(initialEvents);
    setTotal(initialTotal);
    setSkip(offset + initialEvents.length);
    setLoadFailed(false);
    setIsLoadingMore(false);
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [initialEvents, initialTotal, offset]);

  useEffect(() => {
    if (!isBookmarksActive || bookmarkedEventIds.length === 0) {
      setSaved(null);
      setLoading(false);
      setError(null);
      return;
    }
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const body = { event_ids: bookmarkedEventIds };
    setLoading(true);
    setError(null);
    Promise.all([
      axiosInstance.post<Event[]>("/workshops/public/by-ids", body, options),
      axiosInstance.post<CourseCardEvent[]>("/courses/public/by-ids", body, options),
    ])
      .then(([workshops, courses]) => {
        if (!controller.signal.aborted)
          setSaved({ workshops: workshops.data, courses: courses.data });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setSaved(null);
        setError("Nie udało się wczytać zapisanych wydarzeń. Spróbuj ponownie.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [isBookmarksActive, bookmarkedEventIds]);

  const handleLoadMore = async () => {
    if (isBookmarksActive || skip >= total || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setIsLoadingMore(true);
    setLoadFailed(false);
    try {
      const { data } = await axiosInstance.get<CatalogueResult>(eventCataloguePath(query, skip), {
        signal: controller.signal,
        timeout: 15000,
      });
      if (controller.signal.aborted) return;
      if (!Array.isArray(data.items) || !Number.isInteger(data.total)) {
        throw new Error("Invalid catalogue response");
      }
      // A new publication can shift offset boundaries while the reader is browsing.
      setEvents((prev) => {
        const seen = new Set(prev.map((event) => event.id));
        return [...prev, ...data.items.filter((event) => !seen.has(event.id))];
      });
      setSkip(skip + data.items.length);
      setTotal(data.items.length ? data.total : skip);
    } catch {
      if (!controller.signal.aborted) setLoadFailed(true);
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setIsLoadingMore(false);
      }
    }
  };

  const sortBy = searchParams.get("sortBy");
  const sortOrder = searchParams.get("sortOrder");

  const combined = useMemo(() => {
    if (isBookmarksActive) {
      return mergeAndSort(saved?.workshops ?? [], saved?.courses ?? [], sortBy, sortOrder);
    }
    return events;
  }, [events, isBookmarksActive, saved, sortBy, sortOrder]);

  if (loading && combined.length === 0) {
    return <p className="text-center py-10">Ładowanie wydarzeń...</p>;
  }

  if (error) {
    return <p className="text-center text-red-600 py-10">{error}</p>;
  }

  if (combined.length === 0) {
    return (
      <p className="text-center py-10 text-gray-500">
        {isBookmarksActive
          ? "Nie znaleziono zapisanych wydarzeń."
          : debouncedSearchTerm
            ? `Nie znaleziono wydarzeń dla "${debouncedSearchTerm}".`
            : "Nie znaleziono wydarzeń."}
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-6">
        {combined.map((item, index) => (
          <React.Fragment key={item.id}>
            {item.details_type === "course" ? (
              <DetailPageLink href={`/kursy/${item.slug}`}>
                <CourseCard event={item} />
              </DetailPageLink>
            ) : (
              <DetailPageLink href={`/wydarzenia/${item.slug}`}>
                <WorkshopCard event={item} showType />
              </DetailPageLink>
            )}
            {index < combined.length - 1 && (
              <div className="w-full px-5 md:hidden">
                <Separator className="bg-gray-400" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
      {skip < total && !isBookmarksActive && (
        <div className="text-center mt-8">
          {loadFailed && (
            <p role="alert" className="mb-3 text-red-600">
              Nie udało się wczytać kolejnych wydarzeń. Spróbuj ponownie.
            </p>
          )}
          <OfferLoadMore
            href={nextCatalogueLink("wydarzenia", skip, searchParams)}
            busy={loading || isLoadingMore}
            onLoad={handleLoadMore}
          />
        </div>
      )}
    </>
  );
};

export default CombinedEventsList;
