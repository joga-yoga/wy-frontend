import { CalendarDays, type LucideIcon, Mountain } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";

import type { Event as PublicOffer } from "@/app/(public)/retreats/types";
import { getCourses } from "@/lib/api/getCourses";
import { getRetreats } from "@/lib/api/retreats";
import { getWorkshops } from "@/lib/api/workshops";
import { getCurrencySymbol } from "@/lib/currency";
import { formatDateRange, formatDateStartWithTimeCompact } from "@/lib/formatDateRange";
import { offerFacts } from "@/lib/offerFacts";

import type { PartnerExample } from "./partners-data";

// Offers store venue calendar dates. Keep the day as published in every runtime zone.
const days = new Intl.DateTimeFormat("pl-PL", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function agendaDates(offer: PublicOffer) {
  const start = Date.parse(offer.start_date.slice(0, 10));
  const end = Date.parse((offer.end_date || offer.start_date).slice(0, 10));
  return Number.isFinite(start) && Number.isFinite(end) && end >= start
    ? days.formatRange(start, end)
    : formatDateRange(offer.start_date, offer.end_date);
}

function upcoming() {
  return new URLSearchParams({ limit: "4", skip: "0", sortBy: "start_date", sortOrder: "asc" });
}

function rows(result: PromiseSettledResult<{ items: PublicOffer[] }>, section: string) {
  if (result.status !== "fulfilled") return [];
  return result.value.items
    .filter((e) => e.is_public && e.slug && e.start_date)
    .map((e) => ({ offer: e, section, href: "/" + section + "/" + e.slug }));
}

function Agenda({
  items,
  icon: Icon,
  label,
}: {
  items: ReturnType<typeof rows>;
  icon: LucideIcon;
  label: string;
}) {
  if (!items.length) return null;
  return (
    <section className="min-w-0 md:flex-1">
      <h2 className="flex items-center gap-2.5 border-b border-gray-200 pb-3 text-[22px] font-medium leading-[30px] tracking-[-0.02em] text-gray-700">
        <Icon className="size-5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
        {label}
      </h2>
      <ul className="divide-y divide-gray-100">
        {items.map(({ offer, section, href }) => {
          const { price } = offerFacts(offer);
          const place =
            offer.is_online && !offer.is_onsite
              ? "Online"
              : offer.location?.city || offer.location?.country;
          return (
            <li key={href}>
              <Link
                prefetch={false}
                href={href}
                className="group flex flex-col gap-1 py-3.5 [overflow-wrap:anywhere] focus-visible:outline-offset-4"
              >
                <span className="text-sm font-medium text-gray-600">
                  {section === "wydarzenia"
                    ? formatDateStartWithTimeCompact(offer.start_date)
                    : agendaDates(offer)}
                  {place && " · " + place}
                </span>
                <span className="text-[17px] font-medium leading-snug text-gray-800 underline-offset-4 group-hover:underline">
                  {offer.title}
                </span>
                {price != null && price >= 0 && (
                  <span className="text-sm text-gray-600">
                    {price === 0
                      ? "Bezpłatnie"
                      : "od " +
                        price.toLocaleString("pl-PL") +
                        " " +
                        getCurrencySymbol(offer.currency)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export async function DiscoverYoga({ examples }: { examples: Promise<PartnerExample[]> }) {
  await connection();
  const [workshops, courses, retreats] = await Promise.allSettled([
    getWorkshops(upcoming()),
    getCourses(upcoming()),
    getRetreats(upcoming()),
  ]);
  const events = [...rows(workshops, "wydarzenia"), ...rows(courses, "kursy")]
    .sort((a, b) => a.offer.start_date.localeCompare(b.offer.start_date))
    .slice(0, 4);
  const featuredRetreatHref = (await examples).find((e) => e.kind === "retreat")?.href;
  const trips = rows(retreats, "wyjazdy").filter((trip) => trip.href !== featuredRetreatHref);
  return (
    <>
      <Agenda items={events} icon={CalendarDays} label="Warsztaty i kursy jogi" />
      <Agenda items={trips} icon={Mountain} label="Wyjazdy z jogą" />
    </>
  );
}
