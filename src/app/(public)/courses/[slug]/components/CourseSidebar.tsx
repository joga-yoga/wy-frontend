import { CalendarDays, Clock, GraduationCap, Laptop, MapPin, Shuffle } from "lucide-react";

import { SidebarCancellationPolicy } from "@/app/(public)/retreats/[slug]/components/CancellationPolicySection";
import { EventReservation } from "@/app/(public)/retreats/[slug]/components/EventReservation";
import { SidebarInstructors } from "@/app/(public)/retreats/[slug]/components/InstructorSection";
import {
  OfferAside,
  OfferFact,
  offerIconProps,
  OfferPrice,
  OfferSummary,
} from "@/app/(public)/retreats/[slug]/components/OfferSummary";
import { getCurrencySymbol } from "@/lib/currency";
import { formatDateRange } from "@/lib/formatDateRange";
import { offerFacts } from "@/lib/offerFacts";

import type { CourseEventDetail } from "../types";

const courseHours = new Intl.NumberFormat("pl-PL", {
  style: "unit",
  unit: "hour",
  unitDisplay: "long",
});

function courseFormat({ is_online, is_onsite }: CourseEventDetail) {
  if (is_online && is_onsite) return { label: "Hybrydowo", Icon: Shuffle };
  if (is_online) return { label: "Online", Icon: Laptop };
  if (is_onsite) return { label: "Stacjonarnie", Icon: MapPin };
  return null;
}

export function CourseSidebar({ event }: { event: CourseEventDetail }) {
  const currency = getCurrencySymbol(event.currency);
  const { price } = offerFacts(event);
  const format = courseFormat(event);

  return (
    <OfferAside className="lg:order-2">
      <OfferSummary
        project="courses"
        event={event}
        header={<EventReservation event={event} project="courses" />}
      >
        {event.total_hours != null && event.total_hours > 0 && (
          <OfferFact icon={<Clock {...offerIconProps} />} label="Czas trwania">
            {courseHours.format(event.total_hours)}
          </OfferFact>
        )}
        <OfferPrice currency={currency} event={event}>
          {price != null ? `${price.toLocaleString("pl-PL")} ${currency}` : "Cena niepodana"}
        </OfferPrice>
        {format && (
          <OfferFact icon={<format.Icon {...offerIconProps} />} label="Forma zajęć">
            {format.label}
          </OfferFact>
        )}
        {event.is_teacher_training && (
          <OfferFact icon={<GraduationCap {...offerIconProps} />} label="Rodzaj kursu">
            Kurs nauczycielski
          </OfferFact>
        )}
        {event.enrollment_closes && (
          <OfferFact icon={<CalendarDays {...offerIconProps} />} label="Zapisy do">
            {formatDateRange(event.enrollment_closes, null, "long")}
          </OfferFact>
        )}
      </OfferSummary>
      <SidebarInstructors event={event} title="Prowadzący" />
      <SidebarCancellationPolicy event={event} />
    </OfferAside>
  );
}
