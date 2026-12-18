import Link from "next/link";

import type { EventDetail } from "../types";

export function OfferAvailability({
  event,
  showSessions = false,
}: {
  event: EventDetail;
  showSessions?: boolean;
}) {
  const phase = event.phase;
  const closed = phase === "completed" || phase === "cancelled";
  return (
    <section className="my-4 space-y-2" aria-label="Organizator i dostępność">
      {event.organizers?.map(({ name, slug }, i) => (
        <p key={i}>
          Organizator · <strong>{name}</strong>{" "}
          {slug && (
            <Link href={`/studio/${encodeURIComponent(slug)}`} className="underline">
              Zobacz profil organizatora
            </Link>
          )}
        </p>
      ))}
      {phase === "completed" && <strong>Wydarzenie zakończone</strong>}
      {phase === "cancelled" && <strong>Wydarzenie odwołane</strong>}
      {phase === "ongoing" && <strong>W trakcie</strong>}
      {event.can_inquire === false && (
        <>
          <p>Rezerwacja przez joga.yoga jest niedostępna.</p>
          <p>
            {event.start_date?.slice(0, 10)}
            {event.end_date &&
              event.end_date.slice(0, 10) !== event.start_date?.slice(0, 10) &&
              " – " + event.end_date.slice(0, 10)}
          </p>
          {!closed && event.price != null && (
            <p>
              Cena · {event.price.toLocaleString("pl-PL")} {event.currency}
            </p>
          )}
        </>
      )}
      {showSessions &&
        event.occurrences?.map((session) => (
          <p key={session.id}>
            {session.status === "cancelled" && "Odwołane · "}
            {session.start_time.slice(0, 16).replace("T", " ")} –{" "}
            {session.end_time.slice(0, 16).replace("T", " ")}
          </p>
        ))}
    </section>
  );
}
