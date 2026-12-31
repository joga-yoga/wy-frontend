import React from "react";

import { EventDetail } from "../types";

interface CancellationPolicySectionProps {
  event: EventDetail;
  id?: string;
}

export function SidebarCancellationPolicy({ event }: { event: EventDetail }) {
  if (!event.cancellation_policy) return null;

  return (
    <>
      <hr className="hidden lg:block" />
      <div className="hidden lg:block">
        <CancellationPolicySection event={event} id="cancellation-policy" />
      </div>
    </>
  );
}

export const CancellationPolicySection: React.FC<CancellationPolicySectionProps> = ({
  event,
  id,
}) => {
  if (!event.cancellation_policy) {
    return null;
  }

  return (
    <div className="p-5 border border-gray-100 rounded-[22px] text-left" id={id}>
      <h2 className="text-item-title text-offer-ink">Zasady rezygnacji</h2>
      <p className="whitespace-pre-line text-reading text-offer-ink md:text-offer-body mt-3">
        {event.cancellation_policy}
      </p>
    </div>
  );
};
