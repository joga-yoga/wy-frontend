"use client";

import Image from "next/image";

import { formatDisplayAddress } from "@/components/common/location/publicLocationUtils";
import { scrollTo } from "@/lib/scrollTo";

import { LocationDetail } from "../types";

interface EventSidebarLocationProps {
  location: LocationDetail;
}

export const EventSidebarLocation: React.FC<EventSidebarLocationProps> = ({ location }) => {
  const address = formatDisplayAddress(location);
  if (!address) {
    return null;
  }

  return (
    <button
      type="button"
      className="flex items-center gap-3 cursor-pointer text-left"
      onClick={() => scrollTo("map")}
    >
      <span className="w-[32px] h-[32px] min-w-[32px] md:h-12 md:w-12 md:min-w-12 border-2 border-gray-500 rounded-[6px] md:rounded-md flex items-center justify-center overflow-hidden">
        <Image src="/images/map.png" alt="" width={48} height={48} />
      </span>
      <span className="text-m-header md:text-sub-descript-18">{address}</span>
    </button>
  );
};
