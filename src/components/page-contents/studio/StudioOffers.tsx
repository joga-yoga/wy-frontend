import { ProfileEventSection } from "@/components/common/ProfileEventSection";
import { getCurrencySymbol } from "@/lib/currency";
import { formatDateRange } from "@/lib/formatDateRange";
import type { StudioOfferCard } from "@/types/studio";

import { formatTime } from "../instructor/components/helpers";

const sections = [
  { kind: "retreat", title: "Wyjazdy", path: "/wyjazdy" },
  { kind: "workshop", title: "Wydarzenia", path: "/wydarzenia" },
  { kind: "course", title: "Kursy", path: "/kursy" },
] as const;

const amount = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 2 });

function priceLabel({ price, currency }: StudioOfferCard) {
  if (price == null) return "";
  if (price === 0) return "Bezpłatne";
  return amount.format(price) + " " + getCurrencySymbol(currency);
}

export function StudioOffers({ events }: { events?: StudioOfferCard[] }) {
  if (!events?.length) return null;
  return sections.map(({ kind, title, path }) => {
    const items = events.filter((event) => event.kind === kind);
    if (!items.length) return null;
    return (
      <ProfileEventSection
        studio
        key={kind}
        id={"studio-" + kind + "-title"}
        title={title}
        items={items.map((event) => ({
          id: event.id,
          href: path + "/" + event.slug,
          // Preserve venue calendar dates across the server and visitor time zones.
          dateLabel: formatDateRange(event.start_date?.slice(0, 10), event.end_date?.slice(0, 10)),
          timeLabel: kind === "workshop" && event.start_date ? formatTime(event.start_date) : null,
          title: event.title,
          excerpt: event.city ?? "",
          priceLabel: priceLabel(event),
          imageId: event.image_id,
        }))}
      />
    );
  });
}
