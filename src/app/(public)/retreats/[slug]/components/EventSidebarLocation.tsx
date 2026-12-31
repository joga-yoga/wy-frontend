import { formatVenueAddress } from "@/components/common/location/publicLocationUtils";
import { VenueAddressText } from "@/components/common/location/VenueAddressText";

import type { LocationDetail } from "../types";

interface EventSidebarLocationProps {
  location: LocationDetail;
}

export const EventSidebarLocation: React.FC<EventSidebarLocationProps> = ({ location }) => {
  const address = formatVenueAddress(location);
  if (!address) {
    return null;
  }

  return (
    <a href="#map" className="flex items-center gap-3 cursor-pointer text-left">
      <span
        aria-hidden="true"
        className="size-8 shrink-0 rounded-md border-2 border-gray-600 bg-[url('/images/map.png')] bg-cover bg-center"
      />
      <span className="text-reading font-medium md:text-offer-body">
        <VenueAddressText address={address} />
      </span>
    </a>
  );
};
