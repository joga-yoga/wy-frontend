import { Metadata } from "next";
import Link from "next/link";
import React, { Suspense } from "react";

import { JsonLd } from "@/components/seo/JsonLd";
import { getEventCatalogue } from "@/lib/api/workshops";
import type { CatalogueResult } from "@/lib/eventCatalogue";
import { buildCollectionJsonLd, buildPageMetadata } from "@/lib/seo";

import CombinedEventsList from "./components/CombinedEventsList";
import Filters from "./components/Filters";

const pageTitle = "joga.yoga – kalendarz wydarzeń jogowych";
const pageDescription =
  "Przeglądaj warsztaty i kursy jogi w Polsce oraz online. Sprawdź najbliższe terminy, ceny, prowadzących i program zajęć.";

export const metadata: Metadata = {
  ...buildPageMetadata({
    project: "workshops",
    title: pageTitle,
    description: pageDescription,
    path: "/wydarzenia",
  }),
};

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const WorkshopsPage = async (props: PageProps) => {
  const searchParams = await props.searchParams;

  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((v) => params.append(key, v));
    } else if (value) {
      params.append(key, value);
    }
  });

  const query = params.toString();
  let catalogue: CatalogueResult | null = null;
  try {
    params.set("skip", "0");
    catalogue = await getEventCatalogue(params);
  } catch (err) {
    console.error("Failed to fetch events on server:", err);
  }

  return (
    <div className="">
      <JsonLd
        data={buildCollectionJsonLd({
          project: "workshops",
          path: "/wydarzenia",
          name: pageTitle,
          description: pageDescription,
        })}
      />
      <Suspense>
        <Filters />
      </Suspense>
      <main className="container-wy mx-auto px-0 md:px-8 pt-0 md:pt-5 pb-[calc(72px+1px+20px)] md:pb-8">
        <header className="mb-5 px-5 pt-4 md:px-0 md:pt-0">
          <h1 className="text-2xl font-semibold text-gray-800 md:text-3xl">
            Warsztaty i kursy jogi
          </h1>
          <p className="mt-1 text-base text-gray-600">
            Sprawdź terminy, miejsca i ceny zajęć stacjonarnych i online.{" "}
            <Link href="/wyjazdy" prefetch={false} className="underline underline-offset-4">
              Zobacz wyjazdy z jogą
            </Link>
          </p>
        </header>
        {!catalogue ? (
          <p role="alert" className="text-center text-red-600 py-10">
            Nie udało się wczytać wydarzeń. Odśwież stronę, aby spróbować ponownie.
          </p>
        ) : (
          <Suspense fallback={<p className="text-center py-10">Ładowanie wydarzeń...</p>}>
            <CombinedEventsList
              key={query}
              query={query}
              initialEvents={catalogue.items}
              initialTotal={catalogue.total}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
};

export default WorkshopsPage;
