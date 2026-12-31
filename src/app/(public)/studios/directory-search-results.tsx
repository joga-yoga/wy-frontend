import Link from "next/link";

import { AddStudioLink } from "@/components/directory/AddStudioLink";
import { buttonVariants } from "@/components/ui/button";
import {
  cityMatchPath,
  directorySearchPath,
  type DirectorySearchResults,
  studioProfilePath,
} from "@/lib/directorySearch";

import { DirectoryDocument } from "./directory-document";
import { DirectorySearch } from "./directory-search";

export function StudioSearchPage({
  q,
  page,
  results,
}: {
  q: string;
  page: number;
  results: DirectorySearchResults | null;
}) {
  const groups = results
    ? [
        {
          title: "Miasta",
          items: results.cities.map(({ slug, name }) => ({
            href: cityMatchPath(slug),
            name,
            city: null,
          })),
        },
        {
          title: "Studia",
          items: results.studios.map(({ slug, name, city }) => ({
            href: studioProfilePath(slug),
            name,
            city,
          })),
        },
      ]
    : [];
  return (
    <DirectoryDocument className="flex flex-col gap-6 p-4 pb-10">
      <header className="space-y-3">
        <h1 className="wrap-anywhere text-page-title text-gray-900 md:text-h-middle">
          Wyniki dla „{q}”
        </h1>
        <DirectorySearch key={q} initialQuery={q} />
      </header>
      <AddStudioLink />
      {!results && <p role="alert">Nie udało się wczytać wyników. Spróbuj ponownie za chwilę.</p>}
      {results && !groups.some(({ items }) => items.length) && (
        <p>Nie znaleziono pasujących miast ani studiów.</p>
      )}
      {groups.map(
        ({ title, items }) =>
          items.length > 0 && (
            <section key={title}>
              <h2 className="text-filter-subtitle mb-2 uppercase tracking-wide text-gray-500">
                {title}
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {items.map(({ href, name, city }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      prefetch={false}
                      className="flex min-h-12 flex-col justify-center rounded-xl border border-gray-200 bg-white px-3 py-2 hover:bg-gray-50"
                    >
                      <span className="font-medium break-words">{name}</span>
                      {city && <span className="text-sm text-muted-foreground">{city}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}
      {results && (page > 1 || results.has_more) && (
        <nav
          className="flex items-center justify-between gap-2"
          aria-label="Paginacja wyszukiwania"
        >
          {page > 1 && (
            <Link
              href={directorySearchPath(q, page - 1)}
              className={buttonVariants({ variant: "outline" })}
              prefetch={false}
            >
              Poprzednia
            </Link>
          )}
          <span className="text-sm text-muted-foreground">Strona {page}</span>
          {results.has_more && (
            <Link
              href={directorySearchPath(q, page + 1)}
              className={buttonVariants({ variant: "outline" })}
              prefetch={false}
            >
              Następna
            </Link>
          )}
        </nav>
      )}
    </DirectoryDocument>
  );
}
