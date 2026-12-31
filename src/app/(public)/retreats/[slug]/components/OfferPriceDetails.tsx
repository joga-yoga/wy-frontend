import { getCurrencySymbol } from "@/lib/currency";

import type { EventDetail } from "../types";
import { OfferCurrencyIcon } from "./OfferSummary";

function PriceList({ title, items }: { title: string; items?: string[] | null }) {
  if (!items?.length) return null;
  return (
    <div>
      <h3 className="text-item-title">{title}</h3>
      <ul className="list-disc pl-5 text-reading md:text-offer-body space-y-2 mt-2">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function OfferPriceDetails({
  event,
  courseIncludes,
}: {
  event: EventDetail;
  courseIncludes?: string[] | null;
}) {
  const included = event.price_includes?.filter((item) => !courseIncludes?.includes(item));
  const hasExtras = !!event.price_excludes?.length || !!event.paid_attractions?.length;
  if (!included?.length && !hasExtras) return null;
  return (
    <>
      <hr className="mt-6 md:mt-8" />
      <div className="mt-6 md:mt-8">
        <h2 className="mb-4 flex items-center gap-2 text-section-title">
          <OfferCurrencyIcon currency={getCurrencySymbol(event.currency)} />
          Szczegóły oferty
        </h2>
        <div
          className={
            included?.length && hasExtras
              ? "grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8"
              : undefined
          }
        >
          <PriceList title="W cenie" items={included} />
          {hasExtras && (
            <div className="space-y-4">
              <PriceList title="We własnym zakresie" items={event.price_excludes} />
              <PriceList title="Opcjonalnie za dopłatą" items={event.paid_attractions} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
