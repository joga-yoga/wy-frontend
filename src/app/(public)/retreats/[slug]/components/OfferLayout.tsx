import type { ReactNode } from "react";

import { formatMultiLineText } from "../helpers";

export function OfferPageContent({ children }: { children: ReactNode }) {
  return (
    <div className="container-wy mx-auto p-4 pb-3 md:p-8 marker:text-gray-600 [&_h2]:text-gray-700 [&_:is(h3,dt,p.font-semibold,p.text-item-title)]:text-gray-600">
      {children}
    </div>
  );
}

export function OfferColumns({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 grid grid-cols-[minmax(0,1fr)] items-start gap-y-6 text-offer-ink md:gap-y-8 md:mt-[44px] lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-x-16">
      {children}
    </div>
  );
}

export function OfferDescription({ text }: { text: string }) {
  return (
    <div className="text-reading text-offer-ink md:text-offer-intro [&>p]:mb-3 [&>p:empty]:hidden [&>p:last-child]:mb-0">
      {formatMultiLineText(text)}
    </div>
  );
}
