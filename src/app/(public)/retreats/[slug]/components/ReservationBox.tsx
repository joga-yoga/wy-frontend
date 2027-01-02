import type { Ref } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import useIsMobile from "@/hooks/useIsMobile";
import { formatDateRange, formatDateTimeParts } from "@/lib/formatDateRange";
import { scrollTo } from "@/lib/scrollTo";
import { cn } from "@/lib/utils";

import type { EventDetail } from "../types";

interface ReservationBoxProps {
  project: "retreats" | "workshops" | "courses";
  event: EventDetail;
  sessions?: EventDetail["occurrences"];
  buttonRef?: Ref<HTMLButtonElement>;
  onReserveClick?: () => void;
}

const dateStyle = "font-medium text-h-small md:text-descr-under-big-head";

function sessionParts(start: string, end: string | null | undefined) {
  if (!start?.includes("T")) {
    return [{ date: formatDateRange(start, end, "long"), time: undefined }];
  }
  // An all-day closing marker is not a time the participant should see.
  const endsAt = end?.includes("T") && !end.includes("T23:59:59") ? end : null;
  return formatDateTimeParts(start, endsAt, "long");
}

function SessionDate({
  parts,
  sameDay = false,
  cancelled = false,
}: {
  parts: ReturnType<typeof sessionParts>;
  sameDay?: boolean;
  cancelled?: boolean;
}) {
  return parts.map(({ date, time }, index) => (
    <span key={index} className="block">
      {index > 0 && <span> – </span>}
      {!sameDay && <span className={dateStyle}>{date}</span>}{" "}
      {(time || cancelled) && (
        <span className="mt-1 block font-medium tabular-nums text-reading text-gray-700">
          {time}
          {cancelled && index === 0 && (
            <span className="text-reading text-gray-600">{time && " · "}Odwołane</span>
          )}
        </span>
      )}
    </span>
  ));
}

export function ReservationBox({
  project,
  event,
  sessions,
  buttonRef,
  onReserveClick,
}: ReservationBoxProps) {
  const isMobile = useIsMobile(1024);
  const soldOut =
    project === "retreats" &&
    event.is_sold_out &&
    event.phase !== "completed" &&
    event.phase !== "cancelled";
  const multiple = (sessions?.length ?? 0) > 1;
  const dates = formatDateRange(event.start_date, event.end_date, "long");
  const slots = sessions?.map((session) => ({
    ...session,
    parts: sessionParts(session.start_time, session.end_time),
  }));
  return (
    <div className="border border-gray-100 rounded-t-[22px] rounded-b-[4px]">
      <div
        className={cn(
          "flex gap-3 wrap-anywhere px-5 py-5 md:py-8",
          multiple ? "flex-col" : "flex-wrap justify-between items-center",
        )}
      >
        <div className={cn("min-w-0 text-balance text-offer-ink", soldOut && "w-full")}>
          {project !== "workshops" ? (
            <p
              className={cn(
                dateStyle,
                soldOut && "flex items-center justify-between gap-2 max-[360px]:text-base",
              )}
            >
              {dates.replace(/(– \d+) /, "$1\u00a0")}
              {soldOut && (
                <Badge className="rounded-full bg-gray-100 px-2.5 py-1 text-sm font-medium text-red-700 max-[360px]:px-2">
                  Brak miejsc
                </Badge>
              )}
            </p>
          ) : slots?.length ? (
            <ul aria-label="Terminy wydarzenia">
              {slots.map(({ id, parts, status }, index) => {
                const previous = slots[index - 1]?.parts;
                // Keep consecutive slots under one date without merging overnight sessions.
                const sameDay =
                  previous?.length === 1 &&
                  parts.length === 1 &&
                  !!previous[0].time &&
                  !!parts[0].time &&
                  parts[0].date === previous[0].date;
                return (
                  <li
                    key={id}
                    className={
                      index > 0 && !sameDay ? "mt-4 border-t border-gray-100 pt-4" : undefined
                    }
                  >
                    <SessionDate
                      parts={parts}
                      sameDay={sameDay}
                      cancelled={status === "cancelled"}
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <SessionDate parts={sessionParts(event.start_date, event.end_date)} />
          )}
          {event.cancellation_policy?.trim() && (
            <button
              type="button"
              onClick={() =>
                scrollTo(
                  isMobile && document.getElementById("cancellation-policy-mobile")
                    ? "cancellation-policy-mobile"
                    : "cancellation-policy",
                  isMobile ? 92 : undefined,
                )
              }
              className="mt-1 text-left text-reading font-medium md:text-offer-body text-gray-600 underline underline-offset-2 cursor-pointer"
            >
              Zasady rezygnacji
            </button>
          )}
        </div>
        {onReserveClick && (
          <Button
            ref={buttonRef}
            className="hidden h-auto min-h-12 max-w-full grow whitespace-normal py-1 text-base md:text-base lg:flex"
            variant="cta"
            size="cta"
            onClick={onReserveClick}
          >
            Zapytaj o miejsce
          </Button>
        )}
      </div>
    </div>
  );
}
