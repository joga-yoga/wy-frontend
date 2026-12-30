import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { getRetreats } from "@/lib/api/retreats";
import { getWorkshops } from "@/lib/api/workshops";
import {
  catalogueOffset,
  cataloguePath,
  EVENTS_PER_PAGE,
  type OfferCatalogue,
} from "@/lib/offerPagination";
import { buildPageMetadata } from "@/lib/seo";

type CatalogueParams = Promise<{ number: string }>;

const catalogues = {
  wyjazdy: { project: "retreats", label: "Wyjazdy z jogą", load: getRetreats },
  wydarzenia: { project: "workshops", label: "Warsztaty i kursy jogi", load: getWorkshops },
} as const;

export async function cataloguePage(section: OfferCatalogue, params: CatalogueParams) {
  // Cards format dates relative to the current year. Render at request time
  // so Next includes the card links in HTML instead of a client-only fallback.
  await connection();
  const { number } = await params;
  const offset = catalogueOffset(number);
  if (offset === null) notFound();
  const { project, label, load } = catalogues[section];
  const { items, total } = await load(
    new URLSearchParams({ skip: String(offset), limit: String(EVENTS_PER_PAGE) }),
  );
  if (!items.length) notFound();
  const page = Number(number);
  const title = label + " — strona " + page;
  const metadata = buildPageMetadata({
    project,
    title: title + " | joga.yoga",
    description: title + ". Sprawdź programy, terminy i ceny.",
    path: cataloguePath(section, page),
    canonicalInHeader: true,
  });
  const heading = (
    <header className="mb-5 px-5 pt-4 md:px-0 md:pt-0">
      <h1 className="text-2xl font-semibold text-gray-800 md:text-3xl">{title}</h1>
      <nav
        className="mt-1 flex gap-4 text-gray-600 underline underline-offset-4"
        aria-label="Strony katalogu"
      >
        <Link prefetch={false} href={cataloguePath(section, page - 1)} rel="prev">
          Poprzednia strona
        </Link>
        {page > 2 && (
          <Link prefetch={false} href={cataloguePath(section, 1)}>
            Pierwsza strona
          </Link>
        )}
      </nav>
    </header>
  );
  return { metadata, heading, items, total, offset };
}
