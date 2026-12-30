"use client";

import React, { useCallback, useEffect, useState } from "react";

import { DetailPageLink } from "@/components/navigation/DetailPageLink";
import { OfferLoadMore } from "@/components/navigation/OfferLoadMore";
import { Separator } from "@/components/ui/separator";
import { useEventsFilter } from "@/context/EventsFilterContext";
import { axiosInstance } from "@/lib/axiosInstance";
import { EVENTS_PER_PAGE, nextCatalogueLink } from "@/lib/offerPagination";
import { prepareSearchParams } from "@/lib/prepareSearchParams";

import { Event } from "../types";
import EventCard from "./EventCard";

interface RetreatsListProps {
  initialEvents: Event[];
  initialTotal: number;
  offset?: number;
  query?: string;
}

const RetreatsList: React.FC<RetreatsListProps> = ({
  initialEvents,
  initialTotal,
  offset = 0,
  query = "",
}) => {
  const searchParams = new URLSearchParams(query);
  const { debouncedSearchTerm, isBookmarksActive, bookmarkedEventIds } = useEventsFilter();

  const [events, setEvents] = useState<Event[]>(initialEvents);
  const [loading, setLoading] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [skip, setSkip] = useState<number>(offset + initialEvents.length);
  const [totalEvents, setTotalEvents] = useState<number>(initialTotal);

  // Sync with server data when URL params change (reflected in initialEvents)
  // But only if bookmarks are NOT active
  useEffect(() => {
    if (!isBookmarksActive) {
      setEvents(initialEvents);
      setTotalEvents(initialTotal);
      setSkip(offset + initialEvents.length);
      setError(null);
    }
  }, [initialEvents, initialTotal, isBookmarksActive, offset]);

  const getBookmarkedEvents = useCallback(async () => {
    if (bookmarkedEventIds.length === 0) return [];
    const response = await axiosInstance.post(`/retreats/public/by-ids`, {
      event_ids: bookmarkedEventIds,
    });
    return response.data;
  }, [bookmarkedEventIds]);

  // Fetch bookmarked events
  useEffect(() => {
    const fetchBookmarkedEvents = async () => {
      if (!isBookmarksActive) return;
      setLoading(true);
      setError(null);

      try {
        const response = await getBookmarkedEvents();

        if (response && Array.isArray(response)) {
          const processedEvents = response as Event[];
          setEvents(processedEvents);
          setTotalEvents(processedEvents.length);
          setSkip(processedEvents.length);
        } else {
          setEvents([]);
          setTotalEvents(0);
        }
      } catch (err) {
        console.error("Nie udało się załadować wyjazdów:", err);
        const errorMessage = err instanceof Error ? err.message : "Wystąpił nieznany błąd";
        setError(`Nie udało się załadować wyjazdów: ${errorMessage}. Proszę spróbować ponownie.`);
        setEvents([]);
        setTotalEvents(0);
      } finally {
        setLoading(false);
      }
    };

    fetchBookmarkedEvents();
  }, [isBookmarksActive, getBookmarkedEvents]);

  const handleLoadMore = async () => {
    if (loading || skip >= totalEvents || isLoadingMore) return;

    setIsLoadingMore(true);
    setError(null);
    try {
      const params = new URLSearchParams(query);

      // Override/ensure these params are correct for pagination
      params.set("limit", EVENTS_PER_PAGE.toString());
      params.set("skip", skip.toString());
      const preparedParams = prepareSearchParams(params);
      const apiUrl = `/retreats/public?${preparedParams.toString()}`;
      const response = await axiosInstance.get(apiUrl);
      const responseData = response.data;

      if (responseData && typeof responseData === "object" && Array.isArray(responseData.items)) {
        const newEventsData: Event[] = responseData.items;

        setEvents((prevEvents) => [...prevEvents, ...newEventsData]);
        setSkip((prevSkip) => prevSkip + newEventsData.length);
      }
    } catch (err) {
      console.error("Failed to load more events:", err);
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred";
      setError(
        `Nie udało się załadować więcej wyjazdów: ${errorMessage}. Proszę spróbować ponownie.`,
      );
    } finally {
      setIsLoadingMore(false);
    }
  };

  if (loading && events.length === 0) {
    return <p className="text-center py-10">Ładowanie wyjazdów...</p>;
  }

  if (error) {
    return <p className="text-center text-red-600 py-10">Error: {error}</p>;
  }

  if (events.length === 0) {
    return (
      <p className="text-center py-10 text-gray-500">
        {isBookmarksActive
          ? "Nie znaleziono zapisanych wyjazdów."
          : debouncedSearchTerm
            ? `Nie znaleziono wyjazdów dla "${debouncedSearchTerm}".`
            : "Nie znaleziono wyjazdów."}
      </p>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3 md:gap-6">
        {events.map((event, index) => (
          <React.Fragment key={event.id}>
            <DetailPageLink href={`/wyjazdy/${event.slug}`}>
              <EventCard event={event} />
            </DetailPageLink>
            {index < events.length - 1 && (
              <div className="w-full px-5">
                <Separator className="bg-gray-400" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
      {events.length > 0 && skip < totalEvents && !isBookmarksActive && (
        <div className="text-center mt-8">
          <OfferLoadMore
            href={nextCatalogueLink("wyjazdy", skip, searchParams)}
            busy={loading || isLoadingMore}
            onLoad={handleLoadMore}
          />
        </div>
      )}
    </>
  );
};

export default RetreatsList;
