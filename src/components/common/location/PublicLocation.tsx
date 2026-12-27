import { Route } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { PublicLocationMap } from "./PublicLocationMap";
import {
  buildGoogleMapsHref,
  formatDisplayAddress,
  formatVenueAddress,
  hasMapPin,
  type PublicLocationData,
} from "./publicLocationUtils";

export type { PublicLocationData } from "./publicLocationUtils";

interface PublicLocationProps {
  location: PublicLocationData | null;
  title: string;
  id?: string;
  variant?: "default" | "venue";
  googleMapsHref?: string | null;
  className?: string;
}

export function PublicLocation({
  location,
  title,
  id,
  variant = "default",
  googleMapsHref,
  className,
}: PublicLocationProps) {
  if (!location) return null;

  const venue = variant === "venue";
  const address = venue ? formatVenueAddress(location) : formatDisplayAddress(location);
  const hasCoordinates = hasMapPin(location);
  const mapsHref = googleMapsHref ?? buildGoogleMapsHref(location, venue);
  if (venue && !address && !hasCoordinates && !location.google_place_id) return null;

  return (
    <section
      aria-labelledby={id ? `${id}-heading` : "location-heading"}
      id={id}
      className={cn(venue && "scroll-mt-24", className)}
    >
      <div className="mb-3 md:mb-4">
        <h2
          id={id ? `${id}-heading` : "location-heading"}
          className={cn("mb-1 text-lg md:text-2xl font-semibold text-gray-900")}
        >
          Lokalizacja
        </h2>
        {address && <p className="text-sm md:text-lg text-gray-500">{address}</p>}
      </div>
      {hasCoordinates ? (
        <div className="aspect-[16/9] w-full overflow-hidden rounded-xl md:aspect-auto md:h-96">
          <PublicLocationMap
            defer={venue}
            latitude={location.latitude}
            longitude={location.longitude}
            title={title}
          />
        </div>
      ) : venue ? null : (
        <div className="flex aspect-[16/9] w-full items-center justify-center rounded-xl bg-muted md:aspect-auto md:h-96">
          <p className="text-muted-foreground">Mapa niedostępna.</p>
        </div>
      )}
      <div className={cn("mt-3", !mapsHref && "hidden")}>
        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "muted" }), "h-12 w-full rounded-xl")}
        >
          <Route className="h-4 w-4" />
          {venue && !hasCoordinates ? "Znajdź w Google Maps" : "Nawiguj w Google Maps"}
        </a>
      </div>
    </section>
  );
}
