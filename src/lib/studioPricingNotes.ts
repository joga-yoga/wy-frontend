import { getCurrencySymbol } from "@/lib/currency";
import type { DirectoryOffer } from "@/types/studio";

export function studioPricingNotes(
  notes: string | null | undefined,
  offers: DirectoryOffer[] | undefined,
  currency: string | null | undefined,
): string {
  if (notes !== undefined) return notes ?? "";
  return (offers ?? [])
    .map((offer) => {
      const price =
        offer.price_text?.trim() ||
        (offer.amount == null
          ? ""
          : `${offer.amount} ${getCurrencySymbol(offer.currency ?? currency)}`);
      return [...new Set([offer.name, price, offer.category].filter(Boolean))].join(" — ");
    })
    .filter(Boolean)
    .join("\n");
}
