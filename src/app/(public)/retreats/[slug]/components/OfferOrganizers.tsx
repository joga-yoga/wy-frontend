import { ArrowUpRight } from "lucide-react";

import { PublicLink } from "@/components/navigation/PublicLink";
import { studioProfilePath } from "@/lib/directorySearch";

import type { EventDetail } from "../types";

export function OfferOrganizers({
  organizers,
  newTab = false,
}: {
  organizers: EventDetail["organizers"];
  newTab?: boolean;
}) {
  return organizers?.map(({ name, slug }, i) => (
    <p key={slug ?? i} className="break-words text-sm text-gray-500">
      Organizator:{" "}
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
    </p>
  ));
}
