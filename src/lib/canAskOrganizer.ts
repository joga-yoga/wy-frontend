import type { EventDetail } from "@/app/(public)/retreats/[slug]/types";

// Only the API can confirm that a public offer has a managed organizer and a recipient.
// A public studio link or a price alone is not permission to accept questions.
export function canAskOrganizer(event: EventDetail) {
  return (
    event.is_public === true &&
    !event.is_sold_out &&
    event.can_inquire === true &&
    event.can_contact_organizer === true &&
    event.inquiry_unavailable_reason == null &&
    event.phase !== "completed" &&
    event.phase !== "cancelled"
  );
}

export function canAskAboutCourse(event: EventDetail) {
  return event.price != null && canAskOrganizer(event);
}
