import { PublicLink } from "@/components/navigation/PublicLink";

import type { EventDetail } from "../types";

export function OfferAvailability({ event }: { event: EventDetail }) {
  const { organizers, phase } = event;
  const status =
    phase === "completed"
      ? "Wydarzenie zakończone"
      : phase === "cancelled"
        ? "Wydarzenie odwołane"
        : phase === "ongoing"
          ? "W trakcie"
          : null;
  const unavailable = event.can_inquire === false && phase !== "completed" && phase !== "cancelled";
  if (!organizers?.length && !status && !unavailable) return null;

  return (
    <section aria-label="Organizator i dostępność" className="space-y-1 text-sm text-gray-500">
      {organizers?.map(({ name, slug }, i) => (
        <p key={slug ?? i}>
          Organizator:{" "}
          {slug ? (
            <PublicLink
              href={`/studio/${encodeURIComponent(slug)}`}
              className="font-medium text-gray-800 underline underline-offset-2 hover:text-primary"
            >
              {name}
            </PublicLink>
          ) : (
            <span className="font-medium text-gray-800">{name}</span>
          )}
        </p>
      ))}
      {status && <p className="font-medium text-gray-900">{status}</p>}
      {unavailable && (
        <p>
          {event.inquiry_unavailable_reason === "unclaimed_studio"
            ? "Ogłoszenie ma charakter informacyjny. Studio nie uruchomiło jeszcze zapisów przez joga.yoga."
            : "Rezerwacja przez joga.yoga jest niedostępna."}
        </p>
      )}
    </section>
  );
}
