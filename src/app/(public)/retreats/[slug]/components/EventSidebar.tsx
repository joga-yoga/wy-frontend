import { Clock } from "lucide-react";
import React from "react";

import { getCurrencySymbol } from "@/lib/currency";
import { formatDurationInHours } from "@/lib/formatDateRange";
import { offerFacts } from "@/lib/offerFacts";

import type { EventDetail } from "../types";
import { SidebarCancellationPolicy } from "./CancellationPolicySection";
import { EventReservation } from "./EventReservation";
import { SidebarInstructors } from "./InstructorSection";
import { OfferAside, OfferFact, offerIconProps, OfferPrice, OfferSummary } from "./OfferSummary";

interface EventSidebarProps {
  event: EventDetail;
  className?: string;
  project: "retreats" | "workshops";
  isMultiDay: boolean;
  showSessions?: boolean;
  inlineTerms?: boolean;
}

export const EventSidebar: React.FC<EventSidebarProps> = ({
  event,
  className,
  project,
  isMultiDay,
  showSessions = false,
  inlineTerms = false,
}) => {
  const facts = offerFacts(event);
  const currency = getCurrencySymbol(event.currency);
  // Workshop deposits belong in the payment prose, never in either price summary.
  const priceEvent = project === "workshops" ? { ...event, deposit_amount: null } : event;
  const sessions = showSessions ? event.occurrences : undefined;
  const duration =
    project === "workshops" && !isMultiDay && (sessions?.length ?? 0) <= 1
      ? formatDurationInHours(event.start_date, event.end_date)
      : "";
  return (
    <OfferAside className={className}>
      <OfferSummary
        event={event}
        project={project}
        header={<EventReservation event={priceEvent} project={project} sessions={sessions} />}
      >
        {duration && (
          <OfferFact label="Czas trwania" icon={<Clock {...offerIconProps} />}>
            {duration}
          </OfferFact>
        )}
        <OfferPrice currency={currency} event={priceEvent}>
          {facts.details ??
            (event.price != null
              ? `${event.price.toLocaleString("pl-PL")} ${currency} za jedną osobę`
              : "Cena niepodana")}
        </OfferPrice>
      </OfferSummary>
      <SidebarInstructors event={event} />
      {!inlineTerms && <SidebarCancellationPolicy event={event} />}
    </OfferAside>
  );
};
