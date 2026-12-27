// Display-only corrections for reviewed public records. A later edit invalidates them.
// Never substitute a fee, deposit or checkout amount in a booking request.
type RecordSummary = {
  slug?: string | null;
  price: number | null;
  currency: string | null;
  updated_at?: string;
};

const reviewed: Record<
  string,
  {
    revision: string;
    base: number;
    details: string;
    minimum?: number;
    early?: { until: string; amount: number };
    firstVenue?: string;
  }
> = {
  "yoga-nadi-vana-weekend-z-joga-w-osadzie-gora-spokoju": {
    revision: "2026-12-23T18:20:01.475310Z",
    base: 950,
    minimum: 2000,
    details:
      "Łącznie 2 000 lub 2 465 zł za osobę. Warsztaty kosztują 950 zł, a obowiązkowe noclegi i wyżywienie 1 050 lub 1 515 zł, zależnie od pokoju.",
  },
  "kurs-nauczycielski-hatha-raja-vinyasa-yoga-200-h-certyfikat-yoga-alliance-wiosna-2027": {
    revision: "2026-12-22T16:25:50.672867Z",
    base: 15820,
    early: { until: "2027-01-15", amount: 14390 },
    firstVenue: "Bliss House Kraków (Wola Justowska)",
    details:
      "Przy wpłacie zadatku do 15 stycznia 2027 r. kurs kosztuje 14 390 zł. Po tym terminie cena wynosi 15 820 zł.",
  },
};

const polishDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Warsaw" });

export function offerFacts(offer: RecordSummary, now?: Date) {
  const rec = offer.slug ? reviewed[offer.slug] : undefined;
  if (
    !rec ||
    rec.revision !== offer.updated_at ||
    rec.base !== offer.price ||
    offer.currency !== "PLN"
  )
    return { price: offer.price };
  const discounted = rec.early && polishDay.format(now ?? new Date()) <= rec.early.until;
  return {
    price: rec.early && discounted ? rec.early.amount : (rec.minimum ?? rec.base),
    details: rec.details,
    firstVenue: rec.firstVenue,
  };
}

// Workshop timestamps encode the venue clock as UTC digits. For Polish venues,
// match the civil time against the actual Warsaw timezone rules for that day.
// For ambiguous/nonexistent DST times only the day is unambiguous.
const offset = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Warsaw",
  timeZoneName: "longOffset",
});
export function workshopDate(value: string | null, country?: string | null) {
  if (
    !value ||
    !/^(PL|Polska|Poland)$/i.test(country?.trim() ?? "") ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|\+00:00)$/.test(value)
  )
    return value;
  const local = value.slice(0, 19);
  const candidates = ["+01:00", "+02:00"].filter((zone) => {
    const instant = new Date(local + zone);
    return (
      Number.isFinite(instant.getTime()) &&
      offset
        .formatToParts(instant)
        .some((p) => p.type === "timeZoneName" && p.value === "GMT" + zone)
    );
  });
  return candidates.length === 1 ? local + candidates[0] : local.slice(0, 10);
}
