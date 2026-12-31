"use client";

import { ArrowDown, ArrowUp, Calendar, DollarSign, Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { BookmarkButton } from "@/components/custom/BookmarkButton";
import CustomFilterOnlineIcon from "@/components/icons/CustomFilterOnlineIcon";
import CustomFilterTagsIcon from "@/components/icons/CustomFilterTagsIcon";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useEventsFilter } from "@/context/EventsFilterContext";
import useIsMobile from "@/hooks/useIsMobile";
import { cn } from "@/lib/utils";

import { FiltersModal } from "./filters-modal";
import { useFilterInitialData } from "./filters-modal/hooks/useFilterInitialData";

const Filters = () => {
  const {
    searchTerm,
    setSearchTerm,
    isSearchActive,
    setIsSearchActiveAndReset,
    isBookmarksActive,
    toggleBookmarksView,
    debouncedSearchTerm,
  } = useEventsFilter();

  const searchParams = useSearchParams();
  const router = useRouter();
  const isMobile = useIsMobile();
  const [isFiltersModalOpen, setIsFiltersModalOpen] = useState(false);

  // Sort state derived directly from URL — no context, no stale-state risk across navigation
  const sortByParam = searchParams.get("sortBy");
  const sortOrderParam = searchParams.get("sortOrder");

  const handleSortClick = (field: "start_date" | "price") => {
    const params = new URLSearchParams(searchParams.toString());
    if (params.get("sortBy") === field) {
      if (params.get("sortOrder") === "asc") {
        params.set("sortOrder", "desc");
      } else {
        params.delete("sortBy");
        params.delete("sortOrder");
      }
    } else {
      params.set("sortBy", field);
      params.set("sortOrder", "asc");
    }
    router.push(`/wydarzenia?${params.toString()}`);
  };

  const filterInitialData = useFilterInitialData();

  // Initialize search from URL on mount

  useEffect(() => {
    setSearchTerm(searchParams.get("search") || "");
  }, []);

  // Sync debounced search term to URL
  useEffect(() => {
    const currentUrlSearch = searchParams.get("search") || "";
    if (debouncedSearchTerm === currentUrlSearch) return;
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedSearchTerm) {
      params.set("search", debouncedSearchTerm);
    } else {
      params.delete("search");
    }
    router.push(`/wydarzenia?${params.toString()}`);
  }, [debouncedSearchTerm, router, searchParams]);

  const hasActiveFiltersFromUrl = () => {
    const cities = searchParams.get("cities");
    const startDateFrom = searchParams.get("start_date_from");
    const startDateTo = searchParams.get("start_date_to");
    const priceMin = searchParams.get("price_min");
    const priceMax = searchParams.get("price_max");
    const language = searchParams.get("language");
    const tags = searchParams.get("tags");
    const isOnline = searchParams.get("is_online");
    const isOnsite = searchParams.get("is_onsite");

    return !!(
      cities ||
      startDateFrom ||
      startDateTo ||
      priceMin ||
      priceMax ||
      language ||
      tags ||
      isOnline === "true" ||
      isOnline === "false" ||
      isOnsite === "true" ||
      isOnsite === "false"
    );
  };

  const isOnlineActive = searchParams.get("is_online") === "true";

  const handleToggleOnlineQuick = () => {
    const params = new URLSearchParams(searchParams.toString());
    const isOnlineParam = params.get("is_online");
    const isOnsiteParam = params.get("is_onsite");

    if (isOnlineParam === "true") {
      // If active, remove both is_online & is_onsite
      params.delete("is_online");
      params.delete("is_onsite");
    } else if (isOnsiteParam === "true") {
      // If onsite is set, switching to online should replace it
      params.set("is_online", "true");
      params.delete("is_onsite");
    } else {
      // No format filters: set online=true
      params.set("is_online", "true");
    }

    router.push(`/wydarzenia?${params.toString()}`);
  };

  const handleCityClick = (cityName: string) => {
    const currentCity = searchParams.get("cities");
    const params = new URLSearchParams(searchParams.toString());
    if (currentCity === cityName) {
      params.delete("cities");
    } else {
      params.set("cities", cityName);
    }
    router.push(`/wydarzenia?${params.toString()}`);
  };

  const selectedCityFromUrl = searchParams.get("cities");

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchActive && searchInputRef.current) {
      searchInputRef.current.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSearchActiveAndReset(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (searchInputRef.current && !searchInputRef.current.contains(event.target as Node)) {
        setIsSearchActiveAndReset(false);
      }
    };

    if (isSearchActive) {
      document.addEventListener("keydown", handleKeyDown);
      if (!isMobile) {
        document.addEventListener("mousedown", handleClickOutside);
      }
    } else {
      document.removeEventListener("keydown", handleKeyDown);
      if (!isMobile) {
        document.removeEventListener("mousedown", handleClickOutside);
      }
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (!isMobile) {
        document.removeEventListener("mousedown", handleClickOutside);
      }
    };
  }, [isSearchActive, setIsSearchActiveAndReset, isMobile]);

  return (
    <>
      {/* Mobile footer */}
      <div
        data-toast-anchor=""
        className="block md:hidden fixed bottom-0 z-50 w-full border-t bg-background"
      >
        <div className="flex items-center justify-between gap-[8px] px-[20px] py-[8px]">
          <button
            aria-label="Sortuj według daty"
            onClick={() => handleSortClick("start_date")}
            className={cn(
              "flex items-center justify-center rounded-full relative",
              "size-[48px]",
              "hover:bg-gray-100 duration-200",
              sortByParam === "start_date" &&
                "border-2 border-brand-green hover:border-brand-green",
            )}
          >
            <Calendar className="size-[24px]" />
            <div className="absolute bottom-[-6px] right-[-6px]">
              {sortByParam === "start_date" && sortOrderParam === "asc" && (
                <ArrowUp className="size-[12px] text-brand-green stroke-3" />
              )}
              {sortByParam === "start_date" && sortOrderParam === "desc" && (
                <ArrowDown className="size-[12px] text-brand-green stroke-3" />
              )}
            </div>
          </button>

          <button
            aria-label="Sortuj według ceny"
            onClick={() => handleSortClick("price")}
            className={cn(
              "flex items-center justify-center rounded-full relative",
              "size-[48px]",
              "hover:bg-gray-100 duration-200",
              sortByParam === "price" && "border-2 border-brand-green hover:border-brand-green",
            )}
          >
            <DollarSign className="size-[24px]" />
            <div className="absolute bottom-[-6px] right-[-6px]">
              {sortByParam === "price" && sortOrderParam === "asc" && (
                <ArrowUp className="size-[12px] text-brand-green stroke-3" />
              )}
              {sortByParam === "price" && sortOrderParam === "desc" && (
                <ArrowDown className="size-[12px] text-brand-green stroke-3" />
              )}
            </div>
          </button>
          <button
            aria-label="Filtruj wydarzenia"
            onClick={() => setIsFiltersModalOpen(true)}
            className={cn(
              "flex items-center justify-center rounded-full",
              "size-[48px]",
              "hover:bg-gray-100 duration-200",
              hasActiveFiltersFromUrl() && "border-2 border-brand-green hover:border-brand-green",
            )}
          >
            <CustomFilterTagsIcon className="w-[40px] h-[40px] stroke-1" />
          </button>
          <button
            aria-label="Szukaj wydarzeń"
            onClick={() => setIsSearchActiveAndReset(!isSearchActive)}
            className={cn(
              "flex items-center justify-center rounded-full relative",
              "size-[48px]",
              "hover:bg-gray-100 duration-200",
              isSearchActive && "border-2 border-brand-green hover:border-brand-green",
            )}
          >
            <Search className="size-[24px]" />
          </button>

          <BookmarkButton
            isActive={isBookmarksActive}
            label={isBookmarksActive ? "Pokaż wszystkie" : "Pokaż zapisane"}
            toggleHandler={toggleBookmarksView}
            size="mobile-footer"
            className={
              isBookmarksActive
                ? "border-2 border-brand-green hover:border-brand-green bg-transparent"
                : "bg-transparent"
            }
          />
        </div>
      </div>

      {/* Desktop sticky bar */}
      <div
        className={cn(
          "sticky top-[calc(64px+1px)] md:top-[calc(80px+1px)] z-50 w-full border-b bg-background",
          isSearchActive ? "block" : "hidden md:block",
        )}
      >
        <div
          className={cn(
            "flex container mx-auto justify-between gap-2 py-5 md:px-8",
            isSearchActive && "hidden",
          )}
        >
          <div
            role="group"
            aria-label="Miasta wydarzeń"
            className="flex min-w-0 items-center gap-0.5 overflow-x-auto xl:gap-1 2xl:gap-4"
          >
            {filterInitialData?.cities.map(({ name, Icon }) =>
              Icon ? (
                <Tooltip key={name}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label={name}
                      aria-pressed={selectedCityFromUrl === name}
                      className="flex aspect-square w-20 min-w-16 items-center justify-center border-2 border-transparent text-gray-800 transition-colors focus-visible:outline-offset-[-4px] aria-[pressed=false]:hover:bg-gray-100 aria-pressed:border-brand-green"
                      onClick={() => handleCityClick(name)}
                    >
                      <Icon aria-hidden="true" className="h-[68px] w-full stroke-[1.75px]" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">{name}</TooltipContent>
                </Tooltip>
              ) : null,
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 lg:gap-4">
            <button
              aria-label="Filtruj wydarzenia"
              onClick={() => setIsFiltersModalOpen(true)}
              className={cn(
                "flex items-center justify-center rounded-full relative",
                "h-[80px] w-[80px]",
                "hover:bg-gray-100 duration-200",
                hasActiveFiltersFromUrl() && "border-2 border-brand-green hover:border-brand-green",
              )}
            >
              <CustomFilterTagsIcon className="w-[56px] h-[56px] stroke-[0.8px]" />
            </button>
            <button
              aria-label="Sortuj według daty"
              onClick={() => handleSortClick("start_date")}
              className={cn(
                "flex items-center justify-center rounded-full relative",
                "h-[80px] w-[80px]",
                "hover:bg-gray-100 duration-200",
                sortByParam === "start_date" &&
                  "border-2 border-brand-green hover:border-brand-green",
              )}
            >
              <Calendar className="w-[48px] h-[48px] stroke-[0.8px]" />
              <div className="absolute bottom-[-6px] right-[-6px]">
                {sortByParam === "start_date" && sortOrderParam === "asc" && (
                  <ArrowUp className="h-4 w-4 text-brand-green stroke-3" />
                )}
                {sortByParam === "start_date" && sortOrderParam === "desc" && (
                  <ArrowDown className="h-4 w-4 text-brand-green stroke-3" />
                )}
              </div>
            </button>
            <button
              aria-label="Sortuj według ceny"
              onClick={() => handleSortClick("price")}
              className={cn(
                "flex items-center justify-center rounded-full relative",
                "h-[80px] w-[80px]",
                "hover:bg-gray-100 duration-200",
                sortByParam === "price" && "border-2 border-brand-green hover:border-brand-green",
              )}
            >
              <DollarSign className="w-[48px] h-[48px] stroke-[0.8px]" />
              <div className="absolute bottom-[-6px] right-[-6px]">
                {sortByParam === "price" && sortOrderParam === "asc" && (
                  <ArrowUp className="h-4 w-4 text-brand-green stroke-3" />
                )}
                {sortByParam === "price" && sortOrderParam === "desc" && (
                  <ArrowDown className="h-4 w-4 text-brand-green stroke-3" />
                )}
              </div>
            </button>
            <button
              aria-label="Pokaż wydarzenia online"
              aria-pressed={isOnlineActive}
              onClick={handleToggleOnlineQuick}
              className={cn(
                "flex items-center justify-center rounded-full relative",
                "h-[80px] w-[80px]",
                "hover:bg-gray-100 duration-200",
                isOnlineActive && "border-2 border-brand-green hover:border-brand-green",
              )}
            >
              <CustomFilterOnlineIcon className="w-[56px] h-[56px] stroke-[0.8px]" />
            </button>

            <button
              aria-label="Szukaj wydarzeń"
              onClick={() => setIsSearchActiveAndReset(true)}
              className={cn(
                "flex items-center justify-center rounded-full",
                "h-[80px] w-[80px]",
                "hover:bg-gray-100 duration-200",
              )}
            >
              <Search className="w-[48px] h-[48px] stroke-[0.8px]" />
            </button>
          </div>
        </div>

        <div
          className={cn(
            "container mx-auto items-center py-3 md:py-5 relative gap-1 md:h-[120px] px-5 md:px-8",
            isSearchActive ? "flex" : "hidden",
          )}
        >
          <div className="relative flex-grow w-full">
            <Input
              type="text"
              ref={searchInputRef}
              placeholder="Wyszukaj warsztaty..."
              className="pl-[48px] md:pl-[52px] w-full text-base md:text-xl rounded-[44px] h-[48px] md:h-[64px] pr-12"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="h-5 w-5 absolute left-5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <button
              aria-label="Close search"
              onClick={() => setIsSearchActiveAndReset(false)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      <FiltersModal
        initialData={filterInitialData}
        isOpen={isFiltersModalOpen}
        title="Filtr"
        onOpenChange={setIsFiltersModalOpen}
      />
    </>
  );
};

export default Filters;
