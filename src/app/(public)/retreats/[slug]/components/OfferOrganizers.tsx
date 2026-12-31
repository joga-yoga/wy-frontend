import { ArrowUpRight } from "lucide-react";
import { Fragment } from "react";

import { PublicLink } from "@/components/navigation/PublicLink";
import { studioProfilePath } from "@/lib/directorySearch";

import type { EventDetail } from "../types";

// Only the public organizer list establishes credit. A venue may host many studios.
export function publicOrganizers(event: EventDetail) {
  return event.organizers?.filter(({ name }) => name.trim()) ?? [];
}

export function OfferOrganizers({
  organizers,
  newTab = false,
}: {
  organizers: EventDetail["organizers"];
  newTab?: boolean;
}) {
  if (!organizers?.length) return null;
  return (
    <p className={newTab ? "wrap-anywhere text-reading text-gray-700" : undefined}>
      {organizers.length > 1 ? "Organizatorzy" : "Organizator"}:{" "}
      {organizers.map(({ name, slug }, i) => (
        <Fragment key={slug ?? i}>
          {i > 0 && (i === organizers.length - 1 ? " i " : ", ")}
          {slug ? (
            <PublicLink
              href={studioProfilePath(slug)}
              target={newTab ? "_blank" : undefined}
              rel={newTab ? "noopener" : undefined}
              className="font-medium text-gray-800 underline underline-offset-2 hover:text-primary"
            >
              {name}
              {newTab && (
                <>
                  <ArrowUpRight aria-hidden className="ml-0.5 inline size-3.5" />
                  <span className="sr-only"> (otwiera się w nowej karcie)</span>
                </>
              )}
            </PublicLink>
          ) : (
            <span className="font-medium text-gray-800">{name}</span>
          )}
        </Fragment>
      ))}
    </p>
  );
}
