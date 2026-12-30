"use client";

import React, { useEffect, useMemo, useState } from "react";

import { CourseCard, type CourseCardEvent } from "@/app/(public)/courses/CourseCard";
import { Event } from "@/app/(public)/retreats/types";
import { DetailPageLink } from "@/components/navigation/DetailPageLink";
import { OfferLoadMore } from "@/components/navigation/OfferLoadMore";
import { Separator } from "@/components/ui/separator";
import { useEventsFilter } from "@/context/EventsFilterContext";
import { axiosInstance } from "@/lib/axiosInstance";
import { EVENTS_PER_PAGE, nextCatalogueLink } from "@/lib/offerPagination";
import { prepareSearchParams } from "@/lib/prepareSearchParams";

import { WorkshopCard } from "../WorkshopCard";

type WorkshopItem = Event & { _type: "workshop" };
type CourseItem = CourseCardEvent & { _type: "course" };
type CombinedItem = WorkshopItem | CourseItem;

interface CombinedEventsListProps {
  initialWorkshops: Event[];
  initialCourses: CourseCardEvent[];
  initialTotal: number;
  offset?: number;
  query?: string;
}

function mergeAndSort(
  workshops: Event[],
  courses: CourseCardEvent[],
  sortBy: string | null,
  sortOrder: string | null,
): CombinedItem[] {
  const tagged: CombinedItem[] = [
    ...workshops.map((e) => ({ ...e, _type: "workshop" as const })),
    ...courses.map((e) => ({ ...e, _type: "course" as const })),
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
  initialWorkshops,
  initialCourses,
  initialTotal,
  offset = 0,
  query = "",
}) => {
  const searchParams = new URLSearchParams(query);
  const { debouncedSearchTerm, isBookmarksActive, bookmarkedEventIds } = useEventsFilter();

  const [workshopEvents, setWorkshopEvents] = useState<Event[]>(initialWorkshops);
  const [saved, setSaved] = useState<{ workshops: Event[]; courses: CourseCardEvent[] } | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [skip, setSkip] = useState(offset + initialWorkshops.length);
  const [totalWorkshops, setTotalWorkshops] = useState(initialTotal);

  // Sync workshops when server re-renders with new filter params (but not in bookmark mode)
  useEffect(() => {
    if (!isBookmarksActive) {
      setWorkshopEvents(initialWorkshops);
      setTotalWorkshops(initialTotal);
      setSkip(offset + initialWorkshops.length);
      setError(null);
    }
  }, [initialWorkshops, initialTotal, isBookmarksActive, offset]);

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
    if (loading || skip >= totalWorkshops || isLoadingMore) return;
    setIsLoadingMore(true);
    setError(null);
    try {
      const params = new URLSearchParams(query);
      params.set("limit", EVENTS_PER_PAGE.toString());
      params.set("skip", skip.toString());
      const prepared = prepareSearchParams(params);
      const response = await axiosInstance.get(`/workshops/public?${prepared.toString()}`);
      const data = response.data;
      if (data && Array.isArray(data.items)) {
        const newEvents: Event[] = data.items;
        setWorkshopEvents((prev) => [...prev, ...newEvents]);
        setSkip((prev) => prev + newEvents.length);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "An unknown error occurred";
      setError(`Nie udało się załadować więcej wydarzeń: ${msg}.`);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const sortBy = searchParams.get("sortBy");
  const sortOrder = searchParams.get("sortOrder");

  const combined = useMemo(() => {
    if (isBookmarksActive) {
      return mergeAndSort(saved?.workshops ?? [], saved?.courses ?? [], sortBy, sortOrder);
    }
    return mergeAndSort(workshopEvents, initialCourses, sortBy, sortOrder);
  }, [workshopEvents, initialCourses, isBookmarksActive, saved, sortBy, sortOrder]);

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
            {item._type === "course" ? (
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
      {skip < totalWorkshops && !isBookmarksActive && (
        <div className="text-center mt-8">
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
