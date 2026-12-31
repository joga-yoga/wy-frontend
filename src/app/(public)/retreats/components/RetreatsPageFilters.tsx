"use client";

import { ArrowDown, ArrowUp, Calendar, DollarSign, Search, Settings2, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { FiltersModal } from "@/app/(public)/retreats/components/filters-modal";
import { useFilterInitialData } from "@/app/(public)/retreats/components/filters-modal/hooks/useFilterInitialData";
import { BookmarkButton } from "@/components/custom/BookmarkButton";
import { Input } from "@/components/ui/input";
import { useEventsFilter } from "@/context/EventsFilterContext";
import useIsMobile from "@/hooks/useIsMobile";
import { cn } from "@/lib/utils";

import { destinations, mapDestinations, selectedDestination, setDestination } from "./destinations";

export const RetreatsPageFilters = () => {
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
    router.push(`/wyjazdy?${params.toString()}`);
  };

  // Load filter initial data to get available countries from server
  const { data: filterInitialData } = useFilterInitialData(true);
  const filterItems = destinations(filterInitialData);
  const selected = selectedDestination(searchParams);

  const editingSearch = useRef(false);
  const urlSearch = searchParams.get("search") || "";
  useEffect(() => {
    editingSearch.current = false;
    setSearchTerm(urlSearch);
  }, [urlSearch, setSearchTerm]);

  useEffect(() => {
    if (!editingSearch.current || debouncedSearchTerm !== searchTerm) return;
    editingSearch.current = false;
    if (debouncedSearchTerm === urlSearch) return;
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedSearchTerm) params.set("search", debouncedSearchTerm);
    else params.delete("search");
    params.delete("skip");
    router.push(params.size ? `/wyjazdy?${params}` : "/wyjazdy");
  }, [debouncedSearchTerm, searchTerm, urlSearch, router, searchParams]);

  const hasActiveFilters = [
    "country",
    "state_province",
    "start_date_from",
    "start_date_to",
    "price_min",
    "price_max",
    "language",
  ].some((key) => searchParams.has(key));

  const handleLocationClick = (value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const next = selected === value ? null : value;
    setDestination(params, next);
    if (isBookmarksActive) toggleBookmarksView();
    router.push(params.size ? `/wyjazdy?${params}` : "/wyjazdy");
  };

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchActive && searchInputRef.current) {
      searchInputRef.current.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        editingSearch.current = true;
        setIsSearchActiveAndReset(false);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (searchInputRef.current && !searchInputRef.current.contains(event.target as Node)) {
        editingSearch.current = true;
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
      {/* Mobile version of filters */}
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
            aria-label="Filtry wyjazdów"
            onClick={() => setIsFiltersModalOpen(true)}
            className={cn(
              "flex size-[48px] items-center justify-center rounded-full hover:bg-gray-100 duration-200",
              hasActiveFilters && "border-2 border-brand-green hover:border-brand-green",
            )}
          >
            <Settings2 className="size-[28px]" />
          </button>
          <button
            onClick={() => {
              editingSearch.current = isSearchActive;
              setIsSearchActiveAndReset(!isSearchActive);
            }}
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

      {/* Desktop version of filters */}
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
            aria-label="Kierunki wyjazdów"
            className="flex min-w-0 items-center gap-0.5 overflow-x-auto xl:gap-4"
          >
            {mapDestinations(filterItems).map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={selected === value}
                className="flex aspect-square w-20 min-w-17 items-center justify-center rounded-xl border-2 border-transparent text-gray-600 transition-colors focus-visible:outline-offset-[-4px] aria-[pressed=false]:hover:bg-gray-100 aria-pressed:border-brand-green"
                onClick={() => handleLocationClick(value)}
              >
                <Icon aria-hidden="true" className="size-full stroke-[1.75px]" />
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1 lg:gap-4">
            <button
              aria-label="Filtry wyjazdów"
              onClick={() => setIsFiltersModalOpen(true)}
              className={cn(
                "flex items-center justify-center rounded-full relative",
                "h-[80px] w-[80px]",
                "hover:bg-gray-100 duration-200",
                hasActiveFilters && "border-2 border-brand-green hover:border-brand-green",
              )}
            >
              <Settings2 className="w-[48px] h-[48px] stroke-1" />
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
              <Calendar className="w-[48px] h-[48px] stroke-1" />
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
              <DollarSign className="w-[48px] h-[48px] stroke-1" />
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
              onClick={() => setIsSearchActiveAndReset(true)}
              className={cn(
                "flex items-center justify-center rounded-full",
                "h-[80px] w-[80px]",
                "hover:bg-gray-100 duration-200",
              )}
            >
              <Search className="w-[48px] h-[48px] stroke-1" />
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
              placeholder="Wyszukaj wyjazdy..."
              className="pl-[48px] md:pl-[52px] w-full text-base md:text-xl rounded-[44px] h-[48px] md:h-[64px] pr-12"
              value={searchTerm}
              onChange={(e) => {
                editingSearch.current = true;
                setSearchTerm(e.target.value);
              }}
            />
            <Search className="h-5 w-5 absolute left-5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <button
              aria-label="Close search"
              onClick={() => {
                editingSearch.current = true;
                setIsSearchActiveAndReset(false);
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>

      <FiltersModal
        initialData={filterInitialData}
        destinations={filterItems}
        isOpen={isFiltersModalOpen}
        title="Filtr"
        onOpenChange={setIsFiltersModalOpen}
      />
    </>
  );
};
