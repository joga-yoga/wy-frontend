import { PublicLink } from "@/components/navigation/PublicLink";
import { buttonVariants } from "@/components/ui/button";

import type { EventDetail } from "../types";

const catalogues = {
  retreats: { href: "/wyjazdy", label: "Zobacz aktualne wyjazdy" },
  workshops: { href: "/wydarzenia", label: "Zobacz aktualne wydarzenia" },
} as const;

export function OfferAvailability({
  event,
  project,
}: {
  event: EventDetail;
  project?: keyof typeof catalogues;
}) {
  const { organizers, phase } = event;
  const catalogue = phase === "completed" && project ? catalogues[project] : null;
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
      {catalogue && (
        <PublicLink
          href={catalogue.href}
          className={buttonVariants({
            className:
              "mt-2 h-auto min-h-11 w-full whitespace-normal rounded-full px-3 text-center",
          })}
        >
          {catalogue.label}
        </PublicLink>
      )}
      {unavailable && (
        <p>
          {event.inquiry_unavailable_reason === "unclaimed_studio"
            ? "Ogłoszenie ma charakter informacyjny. Organizator nie uruchomił jeszcze zapisów przez joga.yoga"
            : "Rezerwacja przez joga.yoga jest niedostępna."}
        </p>
      )}
    </section>
  );
}
