import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import type { Event as PublicOffer } from "@/app/(public)/retreats/types";
import { getCourses } from "@/lib/api/getCourses";
import { getRetreats } from "@/lib/api/retreats";
import { getWorkshops } from "@/lib/api/workshops";
import { getCurrencySymbol } from "@/lib/currency";
import { formatDateRange, formatDateStartWithTimeCompact } from "@/lib/formatDateRange";
import { offerFacts } from "@/lib/offerFacts";

const areas = [
  { name: "Studia jogi", href: "/studia" },
  { name: "Warszawa", href: "/warszawa/studia" },
  { name: "Kraków", href: "/krakow/studia" },
  { name: "Wrocław", href: "/wroclaw/studia" },
  { name: "Hatha joga", href: "/studia/hatha" },
  { name: "Hatha joga w Krakowie", href: "/krakow/studia/hatha" },
];

function upcoming() {
  return new URLSearchParams({ limit: "4", skip: "0", sortBy: "start_date", sortOrder: "asc" });
}
function rows(result: PromiseSettledResult<{ items: PublicOffer[] }>, section: string) {
  if (result.status !== "fulfilled") return [];
  return result.value.items
    .filter((e) => e.is_public && e.slug && e.start_date)
    .map((e) => ({ offer: e, section }));
}

function Agenda({
  items,
  href,
  label,
}: {
  items: ReturnType<typeof rows>;
  href: string;
  label: string;
}) {
  return (
    <section className="min-w-0">
      <h2>
        <Link
          href={href}
          prefetch={false}
          className="flex items-center justify-between gap-3 border-b border-gray-200 pb-3 text-xl font-semibold text-gray-800 hover:underline md:text-2xl"
        >
          {label}
          <ArrowUpRight className="size-5 shrink-0" aria-hidden="true" />
        </Link>
      </h2>
      <ul className="divide-y divide-gray-100">
        {items.map(({ offer, section }) => {
          const { price } = offerFacts(offer);
          const place =
            offer.is_online && !offer.is_onsite
              ? "Online"
              : offer.location?.city || offer.location?.country;
          return (
            <li key={offer.id}>
              <Link
                prefetch={false}
                href={"/" + section + "/" + offer.slug}
                className="group flex flex-col gap-1 py-3.5"
              >
                <span className="text-sm font-semibold text-gray-600">
                  {section === "wydarzenia"
                    ? formatDateStartWithTimeCompact(offer.start_date)
                    : formatDateRange(offer.start_date, offer.end_date)}
                  {place && " · " + place}
                </span>
                <span className="text-lg font-medium leading-snug text-gray-800 underline-offset-4 group-hover:underline">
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
export async function DiscoverYoga() {
  const [workshops, courses, retreats] = await Promise.allSettled([
    getWorkshops(upcoming()),
    getCourses(upcoming()),
    getRetreats(upcoming()),
  ]);
  const events = [...rows(workshops, "wydarzenia"), ...rows(courses, "kursy")]
    .sort((a, b) => a.offer.start_date.localeCompare(b.offer.start_date))
    .slice(0, 4);
  return (
    <div className="mx-auto max-w-[1298px] px-5 pt-9 md:px-8 lg:pt-14">
      <div className="grid gap-8 md:grid-cols-2 lg:gap-16">
        <Agenda items={events} href="/wydarzenia" label="Warsztaty i kursy jogi" />
        <Agenda items={rows(retreats, "wyjazdy")} href="/wyjazdy" label="Wyjazdy z jogą" />
      </div>
      <nav
        aria-label="Znajdź studio jogi"
        className="mt-4 flex flex-wrap gap-x-6 gap-y-3 border-y border-gray-200 py-5"
      >
        {areas.map((a) => (
          <Link
            className="font-medium text-gray-700 underline underline-offset-4"
            href={a.href}
            prefetch={false}
            key={a.href}
          >
            {a.name}
          </Link>
        ))}
      </nav>
    </div>
  );
}
