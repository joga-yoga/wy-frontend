import { Button } from "@/components/ui/button";
import useIsMobile from "@/hooks/useIsMobile";
import { formatDateRange, formatDateTimeRange } from "@/lib/formatDateRange";
import { scrollTo } from "@/lib/scrollTo";
import { cn } from "@/lib/utils";

import type { EventDetail, EventOccurrence } from "../types";

interface ReservationBoxProps {
  project: "retreats" | "workshops";
  event: EventDetail;
  sessions?: EventDetail["occurrences"];
  className?: string;
  onReserveClick?: () => void;
}

function sessionTime({ start_time, end_time }: EventOccurrence) {
  const start = formatDateTimeRange(start_time);
  if (!end_time?.includes("T") || end_time.includes("T23:59:59")) return start;
  if (start_time.slice(0, 10) !== end_time.slice(0, 10)) {
    return formatDateTimeRange(start_time, end_time);
  }
  return `${start} – ${end_time.slice(11, 16)}`;
}

export function ReservationBox({
  project,
  event,
  sessions,
  className,
  onReserveClick,
}: ReservationBoxProps) {
  const isMobile = useIsMobile(1024);
  const multiple = (sessions?.length ?? 0) > 1;
  return (
    <div className={className}>
      <div
        className={cn(
          "flex gap-3 px-5 py-5 md:py-8",
          multiple ? "flex-col" : "flex-wrap justify-between items-center",
        )}
      >
        <div>
          {project === "retreats" ? (
            <p className="font-medium text-h-small md:text-descr-under-big-head">
              {formatDateRange(event.start_date, event.end_date)}
            </p>
          ) : sessions?.length ? (
            <ul className="space-y-2" aria-label="Terminy wydarzenia">
              {sessions.map((session) => (
                <li
                  key={session.id}
                  className={
                    multiple ? "text-m-descript md:text-sub-descript-18" : "font-medium text-xl"
                  }
                >
                  {session.status === "cancelled" && (
                    <span className="text-gray-500">Odwołane · </span>
                  )}
                  {sessionTime(session)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-medium text-xl">{formatDateTimeRange(event.start_date)}</p>
          )}
          {event.cancellation_policy && (
            <button
              type="button"
              onClick={() =>
                scrollTo(
                  isMobile ? "cancellation-policy-mobile" : "cancellation-policy",
                  isMobile ? 92 : undefined,
                )
              }
              className="text-m-sunscript-font md:text-sub-descript-18 text-gray-500 underline cursor-pointer"
            >
              Zasady rezygnacji
            </button>
          )}
        </div>
        {onReserveClick && (
          <Button
            className={cn("text-base md:text-base", multiple && "hidden md:flex")}
            variant="cta"
            size="cta"
            onClick={onReserveClick}
          >
            {event.can_contact_organizer === false ? "Kontakt" : "Zapytaj o miejsce"}
          </Button>
        )}
      </div>
    </div>
  );
}
