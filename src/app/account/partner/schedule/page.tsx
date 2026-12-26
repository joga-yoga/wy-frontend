"use client";

import { AlertCircle, Calendar, ChevronLeft, ChevronRight, Coffee, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { usePartnerCapabilities } from "@/context/PartnerCapabilitiesContext";
import { useToast } from "@/hooks/use-toast";
import { useCurrentStudio } from "@/hooks/useCurrentStudio";
import { useHorizontalSwipe } from "@/hooks/useHorizontalSwipe";
import { axiosInstance } from "@/lib/axiosInstance";
import { sesje } from "@/lib/polishPlural";
import { cn } from "@/lib/utils";

import type { DayStripHandle } from "./components/DayStrip";
import { DayStrip } from "./components/DayStrip";
import { GrafikContextChips, INSTRUCTOR_VIEW_PARAM } from "./components/GrafikContextChips";
import { GrafikSessionCard } from "./components/GrafikSessionCard";
import type { ScheduleOccurrence, ScheduleWeekResponse } from "./types";

function getMonday(d: Date): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function formatDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "Poniedziałek, 13 lipca" — full month, capitalized weekday, as drawn in A1. */
function formatDayHeader(dateStr: string, weekday: "long" | "short" = "long"): string {
  const d = new Date(dateStr + "T00:00:00");
  const label = d.toLocaleDateString("pl-PL", {
    weekday,
    day: "numeric",
    month: "long",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function SchedulePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const { capabilities, isLoading: isLoadingCapabilities } = usePartnerCapabilities();
  const { studio: currentStudio } = useCurrentStudio();

  // One page, two modes, switched by `?studio_id=` (a real studio id → owner Grafik for
  // that studio; the `INSTRUCTOR_VIEW_PARAM` sentinel → the read-only "Mój grafik" view of
  // the partner's own sessions) — was two separate routes/page components until this
  // was consolidated so the Grafik switcher never needs to leave the page.
  const studioParam = searchParams.get("studio_id") ?? "";
  const isInstructorView =
    Boolean(capabilities?.soloStudioId) || studioParam === INSTRUCTOR_VIEW_PARAM;

  // Route to wherever the partner actually has something to see: no managed studio at all
  // sends them to "Mój grafik" (if they teach anywhere) or Rezerwacje (if not); asking for
  // "Mój grafik" without any teaching link bounces back to the owner view (spec-b2b §3).
  useEffect(() => {
    if (isLoadingCapabilities || !capabilities) return;
    if (isInstructorView) {
      if (capabilities.teachingStudios.length === 0 && !capabilities.soloStudioId) {
        router.replace("/account/partner/schedule");
      }
      return;
    }
    if (capabilities.managedStudios.length > 0) return;
    router.replace(
      capabilities.teachingStudios.length > 0
        ? `/account/partner/schedule?studio_id=${INSTRUCTOR_VIEW_PARAM}`
        : "/account/partner/bookings",
    );
  }, [isLoadingCapabilities, capabilities, isInstructorView, router]);

  const [studioId, setStudioId] = useState(isInstructorView ? "" : studioParam);
  const [view, setView] = useState<"day" | "week">("day");
  const [weekStart, setWeekStart] = useState(() => getMonday(new Date()));
  const [selectedDayIndex, setSelectedDayIndex] = useState(() => {
    const today = new Date().getDay();
    return today === 0 ? 6 : today - 1;
  });
  const [occurrences, setOccurrences] = useState<ScheduleOccurrence[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reconciliation, setReconciliation] = useState<{
    sessionCount: number;
    cancellationReviewCount: number;
    showStudioLabels: boolean;
    studioName: string | null;
  }>({ sessionCount: 0, cancellationReviewCount: 0, showStudioLabels: false, studioName: null });
  const hasReconciliation =
    reconciliation.sessionCount > 0 || reconciliation.cancellationReviewCount > 0;

  // Studio comes from `managedStudios` (`is_owner=True` links only, same source the
  // add-session flow uses) — irrelevant in instructor view, where sessions can span
  // several studios.
  useEffect(() => {
    if (isInstructorView) return;
    if (!capabilities) return;
    const match = studioParam && capabilities.managedStudios.find((s) => s.id === studioParam);
    if (match) {
      setStudioId(match.id);
    } else if (!studioId && capabilities.managedStudios.length > 0) {
      setStudioId(capabilities.managedStudios[0].id);
    }
  }, [isInstructorView, capabilities, studioParam, studioId]);

  // The reconciliation strip is global across every studio the partner manages and
  // independent of the selected Grafik chip (reception-desk §5) — it must not read
  // as "nothing to do" just because a different studio is the current context. Not shown
  // at all in instructor view (read-only, no owner actions to take from here).
  useEffect(() => {
    axiosInstance
      .get<{
        sessions: { studio_id?: string; studio_name?: string }[];
        total: number;
        cancellation_review_count?: number;
        show_studio_labels: boolean;
      }>("/partner/reconciliation")
      .then(({ data }) => {
        const distinctStudioNames = [
          ...new Set(data.sessions.map((s) => s.studio_name).filter(Boolean)),
        ];
        setReconciliation({
          // The strip counts *sessions* ("2 sesje do rozliczenia", A1), and the list it links to
          // is grouped by session. The endpoint's `total` is the number of unresolved *bookings*
          // (sum of per-session counts), so using it here read as "7 sesji" when 7 people owed
          // money across 6 sessions.
          sessionCount: data.sessions.length,
          cancellationReviewCount: data.cancellation_review_count ?? 0,
          showStudioLabels: data.show_studio_labels,
          // Only unambiguous when every flagged session belongs to the same studio —
          // a mixed set gets its per-session labels in the reconciliation list instead.
          studioName: distinctStudioNames.length === 1 ? (distinctStudioNames[0] as string) : null,
        });
      })
      .catch(() =>
        setReconciliation({
          sessionCount: 0,
          cancellationReviewCount: 0,
          showStudioLabels: false,
          studioName: null,
        }),
      );
  }, []);

  const fetchWeek = useCallback(() => {
    if (isInstructorView) {
      setIsLoading(true);
      axiosInstance
        .get<ScheduleOccurrence[]>("/class-grafik/instructor", {
          params: { week_start: formatDate(weekStart) },
        })
        .then((r) => setOccurrences(r.data ?? []))
        .catch(() =>
          toast({ description: "Nie udało się załadować grafiku.", variant: "destructive" }),
        )
        .finally(() => setIsLoading(false));
      return;
    }
    if (!studioId) return;
    setIsLoading(true);
    axiosInstance
      .get<ScheduleWeekResponse>("/class-grafik/week", {
        params: { studio_id: studioId, week_start: formatDate(weekStart) },
      })
      .then((r) => setOccurrences(r.data.days.flatMap((d) => d.occurrences)))
      .catch(() =>
        toast({ description: "Nie udało się załadować grafiku.", variant: "destructive" }),
      )
      .finally(() => setIsLoading(false));
  }, [isInstructorView, studioId, weekStart, toast]);

  useEffect(() => {
    fetchWeek();
  }, [fetchWeek]);

  const weekDates = useMemo(() => {
    const dates: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      dates.push(formatDate(d));
    }
    return dates;
  }, [weekStart]);

  const originFilter = searchParams.get("origin") ?? "all";
  const visibleOccurrences = useMemo(
    () =>
      occurrences.filter(
        (occ) =>
          !capabilities?.soloStudioId ||
          originFilter === "all" ||
          (originFilter === "own"
            ? occ.studio_id === capabilities.soloStudioId
            : occ.studio_id === originFilter),
      ),
    [occurrences, originFilter, capabilities?.soloStudioId],
  );
  const days = useMemo(
    () => weekDates.map((date) => visibleOccurrences.filter((occ) => occ.calendar_date === date)),
    [visibleOccurrences, weekDates],
  );
  const sessionCounts = useMemo(() => days.map((day) => day.length), [days]);

  const hasAnySessions = visibleOccurrences.length > 0;

  // Derived from the strip's own state rather than from fetched data, so the header title
  // stays correct (and stable) while a week is still loading or came back empty.
  const selectedDate = useMemo(
    () => weekDates[selectedDayIndex] ?? formatDate(weekStart),
    [weekDates, selectedDayIndex, weekStart],
  );
  const dayOccurrences = days[selectedDayIndex];
  const dayStripRef = useRef<DayStripHandle>(null);
  const stickySentinelRef = useRef<HTMLDivElement>(null);
  const [isStuck, setIsStuck] = useState(false);

  // The live window (spec §2.1) must re-evaluate while the screen stays open, not just on
  // load — a card should go live and stop being live without a reload.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const sentinel = stickySentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(([entry]) => setIsStuck(!entry.isIntersecting), {
      // The sentinel disappears under the header, not off the top of the viewport.
      rootMargin: "-64px 0px 0px 0px",
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  function shiftWeek(deltaDays: number) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + deltaDays);
    setWeekStart(d);
  }

  /** Moves one day, rolling into the neighbouring week at the edges so neither the swipe
   * nor the chevrons ever dead-end on Monday or Sunday. Shared by both so the two controls
   * cannot drift apart. */
  const shiftDay = useCallback((direction: 1 | -1) => {
    setSelectedDayIndex((current) => {
      const next = current + direction;
      if (next < 0) {
        dayStripRef.current?.goToPreviousWeek();
        return 6;
      }
      if (next > 6) {
        dayStripRef.current?.goToNextWeek();
        return 0;
      }
      return next;
    });
  }, []);

  const daySwipe = useHorizontalSwipe(shiftDay);

  // Tapping a card navigates straight to the session screen (spec §1) — no intermediate
  // drawer. Legacy null-studio_id occurrences fall back to the studio this Grafik is already
  // showing (research finding F), or the link would break for ~35 of 45 dev schedules.
  function goToSession(occ: ScheduleOccurrence) {
    const targetStudioId = occ.studio_id ?? currentStudio?.id ?? studioId;
    if (!targetStudioId) return;
    router.push(`/account/partner/studio/${targetStudioId}/front-desk/${occ.id}`);
  }

  function sessionCard(occ: ScheduleOccurrence) {
    return (
      <GrafikSessionCard
        key={occ.id}
        occ={occ}
        onClick={goToSession}
        context={
          isInstructorView && occ.studio_id !== capabilities?.soloStudioId ? "instructor" : "owner"
        }
        now={now}
      />
    );
  }

  function weekLabel() {
    const end = new Date(weekStart);
    end.setDate(end.getDate() + 6);
    return new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long" }).formatRange(
      weekStart,
      end,
    );
  }

  return (
    // Sized to exactly fill the viewport rather than `min-h-screen`: the sticky header
    // (--dashboard-header-h) and the layout's pb-28 tab-bar gutter both sit *outside* this
    // element, so a full 100dvh here made every day scroll by ~176px even when it held one
    // session. Flex column so the day content below can claim the leftover height.
    <div className="mx-auto flex min-h-[calc(100dvh-var(--dashboard-header-h)-7rem)] max-w-lg flex-col px-4 pt-0 md:min-h-[calc(100dvh-var(--dashboard-header-h))]">
      <GrafikContextChips />

      {/* Sentinel: while it is still on screen the block above hasn't pinned yet. Must sit
       * *before* the sticky element — once stuck, the sticky element itself never leaves the
       * viewport, so it can't observe its own state. */}
      <div ref={stickySentinelRef} className="h-0" />

      {/* Week nav + day strip pin together below the header. Offsetting from
       * --dashboard-header-h rather than a literal top-16 keeps this correct at md:,
       * where the header grows to 5rem. */}
      <div
        className="sticky z-30 -mx-4 bg-background px-4 pb-3"
        style={{ top: "var(--dashboard-header-h)" }}
      >
        <div
          role="group"
          aria-label="Widok grafiku"
          className="mb-2 flex rounded-xl bg-gray-100 p-1"
        >
          {(["day", "week"] as const).map((value) => (
            <button
              type="button"
              key={value}
              onClick={() => setView(value)}
              aria-pressed={view === value}
              className={cn(
                "flex-1 rounded-lg px-3 py-2 text-sm font-medium",
                view === value
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900",
              )}
            >
              {value === "day" ? "Dzień" : "Tydzień"}
            </button>
          ))}
        </div>
        {view === "day" && (
          <DayStrip
            ref={dayStripRef}
            weekStart={weekStart}
            sessionCounts={sessionCounts}
            selectedIndex={selectedDayIndex}
            isLoading={isLoading}
            onSelectDay={setSelectedDayIndex}
            onShiftWeek={shiftWeek}
          />
        )}

        <div className="flex items-center justify-between gap-3 pt-3">
          <span className="text-lg font-bold text-gray-900 max-[380px]:text-base">
            {view === "day" ? formatDayHeader(selectedDate) : weekLabel()}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={() => (view === "day" ? shiftDay(-1) : shiftWeek(-7))}
              aria-label={view === "day" ? "Poprzedni dzień" : "Poprzedni tydzień"}
              className="rounded p-1 hover:bg-gray-100"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={() => (view === "day" ? shiftDay(1) : shiftWeek(7))}
              aria-label={view === "day" ? "Następny dzień" : "Następny tydzień"}
              className="rounded p-1 hover:bg-gray-100"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
        {/* Hairline only once stuck, so the unscrolled page looks unchanged. */}
        {isStuck && <div className="-mx-4 mt-2 h-px bg-gray-200" />}
      </div>

      {/* Day content — swipeable left/right to change day. `flex-1` so it claims all the
       * leftover height: the gesture used to be dead above the whitespace under a short day,
       * because the handlers only covered the cards themselves. It carries the page's bottom
       * padding too (rather than the container) so that gutter is swipeable as well. */}
      <div
        className={cn(
          "mt-0 flex-1",
          (!isInstructorView || capabilities?.soloStudioId) && hasReconciliation ? "pb-24" : "pb-4",
        )}
        {...(view === "day" ? daySwipe : {})}
      >
        {isLoading ? (
          <p className="text-center text-gray-400 py-8">Ładowanie...</p>
        ) : view === "week" ? (
          <div
            className={cn(
              "space-y-3",
              (!isInstructorView || capabilities?.soloStudioId) && "pb-16 md:pb-0",
            )}
          >
            {weekDates.map((date, index) => {
              const sessions = days[index];
              const empty = sessions.length === 0;
              const today = date === formatDate(now);
              return (
                <section key={date} aria-labelledby={"day-" + date}>
                  <div
                    className={cn(
                      "-mx-4 flex items-center justify-between gap-2 border-b px-4 py-2",
                      empty
                        ? "border-gray-200 bg-gray-50 text-gray-600"
                        : "border-b2b-green-border bg-b2b-green-bg/50 text-gray-900 shadow-sm",
                      today && "border-brand-green-700 bg-b2b-green-bg text-b2b-green-strong",
                    )}
                  >
                    <h2 id={"day-" + date} className="text-lg font-bold">
                      <time dateTime={date} aria-current={today ? "date" : undefined}>
                        <span className="max-[380px]:hidden">{formatDayHeader(date)}</span>
                        <span className="min-[380px]:hidden">{formatDayHeader(date, "short")}</span>
                      </time>
                    </h2>
                    {empty && <p className="shrink-0 text-sm text-gray-500">Brak zajęć</p>}
                  </div>
                  {!empty && <div className="mt-3 space-y-2">{sessions.map(sessionCard)}</div>}
                </section>
              );
            })}
          </div>
        ) : !hasAnySessions && !isInstructorView ? (
          <div className="rounded-b2b border border-dashed bg-gray-50 py-8 px-4 text-center space-y-3">
            <Calendar size={24} className="mx-auto text-gray-400" />
            <p className="text-sm font-semibold text-gray-900">Grafik jest pusty</p>
            <p className="text-xs text-gray-500">
              Dodaj pierwsze zajęcia, żeby zbudować cotygodniowy grafik.
            </p>
            <Link
              href={`/account/partner/class-schedules/create?studio_id=${capabilities?.soloStudioId ?? studioId}`}
            >
              <Button variant="outline" size="sm">
                <Plus size={14} className="mr-1" />
                Dodaj zajęcia
              </Button>
            </Link>
          </div>
        ) : dayOccurrences.length === 0 ? (
          isInstructorView ? (
            <div className="rounded-b2b border border-dashed bg-gray-50 py-8 px-4 text-center space-y-2">
              <Coffee size={20} className="mx-auto text-gray-400" />
              <p className="text-sm text-gray-500">Wolne — dziś nie prowadzisz zajęć</p>
            </div>
          ) : (
            <div className="rounded-b2b border border-dashed bg-gray-50 py-8 px-4 text-center space-y-3">
              <Calendar size={20} className="mx-auto text-gray-400" />
              {selectedDate < formatDate(new Date()) ? (
                <p className="text-sm text-gray-500">Nie było zajęć w ten dzień</p>
              ) : (
                <>
                  <p className="text-sm text-gray-500">
                    Brak zajęć w {formatDayHeader(selectedDate).split(",")[0]}
                  </p>
                  <Link
                    href={`/account/partner/class-schedules/create?studio_id=${capabilities?.soloStudioId ?? studioId}`}
                  >
                    <Button variant="outline" size="sm">
                      <Plus size={14} className="mr-1" />
                      Dodaj zajęcia
                    </Button>
                  </Link>
                </>
              )}
            </div>
          )
        ) : (
          // Separated cards, as on the public studio schedule — the day is already named by
          // the header row above, so no title repeats here.
          <div className="space-y-2">{dayOccurrences.map(sessionCard)}</div>
        )}
      </div>

      {/* Reconciliation entry (spec §2.2) — pinned right above the bottom tab bar rather than
       * flowing with the day list: a class starting in eight minutes outranks an idle-moment
       * task for top-of-screen position, but a strip that only happens to land near the bottom
       * on a short day (and collides with the fixed add button) reads as broken, not deprioritized.
       * Owner view only — instructor view is read-only, no reconciliation action to take here. */}
      {(!isInstructorView || capabilities?.soloStudioId) && hasReconciliation && (
        <Link
          href="/account/partner/reconciliation"
          data-toast-anchor=""
          className="fixed inset-x-4 bottom-[calc(var(--bottom-tab-h)+0.5rem)] z-30 mx-auto flex h-14 max-w-lg items-center justify-between rounded-xl border border-b2b-amber-border bg-b2b-amber-bg px-4 text-sm font-medium text-b2b-amber-text shadow-md transition-opacity hover:opacity-90 md:bottom-6"
        >
          <span className="flex items-center gap-2">
            <AlertCircle size={16} />
            {reconciliation.cancellationReviewCount > 0
              ? "Sprawdź rozliczenia"
              : `${sesje(reconciliation.sessionCount)} do rozliczenia`}
            {reconciliation.cancellationReviewCount === 0 &&
              reconciliation.showStudioLabels &&
              reconciliation.studioName && <> · {reconciliation.studioName}</>}
          </span>
          <ChevronRight size={16} />
        </Link>
      )}

      {/* Fixed add button. Always rendered — it used to be hidden whenever the week had no
       * sessions, which is exactly when adding one matters most. Offsets from
       * --bottom-tab-h (a Tailwind class, not an inline style, so the md: override still
       * wins) because at md: the tab bar becomes a sidebar and the offset is unnecessary.
       * Bumped higher still when the reconciliation strip is showing, so the two never cross.
       * Owner view only — instructor view is read-only, there is nothing to add from here. */}
      {(!isInstructorView || capabilities?.soloStudioId) && (
        <Link
          href={`/account/partner/class-schedules/create?studio_id=${capabilities?.soloStudioId ?? studioId}`}
          aria-label="Dodaj zajęcia"
          data-toast-anchor=""
          className={cn(
            "fixed right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gray-900 text-white shadow-lg transition-colors hover:bg-gray-800",
            hasReconciliation
              ? "bottom-[calc(var(--bottom-tab-h)+5rem)] md:bottom-24"
              : "bottom-[calc(var(--bottom-tab-h)+1rem)] md:bottom-6",
          )}
        >
          <Plus size={24} />
        </Link>
      )}
    </div>
  );
}
