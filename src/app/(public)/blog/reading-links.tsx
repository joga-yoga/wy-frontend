import { BookOpen, ChevronRight } from "lucide-react";
import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";
import { connection } from "next/server";

import { getReadingLinks } from "./api";
import { createReadingFallback, readingList, selectReadingLinks } from "./reading-list";
import type { BlogCategory } from "./rubrics";
import { blogPath } from "./seo";

const resolveHomeLinks = createReadingFallback();

async function readingLinks() {
  "use cache";
  cacheTag("blog", "blog:reading-links");
  const items = await getReadingLinks(readingList).catch(() => null);
  if (!items) {
    // Limit repeat calls during an outage without caching fallback content.
    cacheLife({ stale: 30, revalidate: 10, expire: 300 });
    return null;
  }
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  const dates = items.flatMap(({ slug, published_at }) =>
    published_at ? [{ slug, publishedAt: Date.parse(published_at) }] : [],
  );
  const checkedAt = Date.now();
  return { items: selectReadingLinks(items, dates, checkedAt), checkedAt };
}

export async function ReadingLinks({
  current,
  rubric,
  home = false,
}: {
  current?: string;
  rubric?: BlogCategory;
  home?: boolean;
}) {
  if (current && !readingList.includes(current)) return null;
  // Keep the live publication check below the static first screen. Recover
  // outside the cache so an outage never replaces a good result with a fallback.
  if (home) await connection();
  const snapshot = await readingLinks().catch(() => null);
  const items = home ? resolveHomeLinks(snapshot) : (snapshot?.items ?? []);
  const related = items.filter((a) => a.slug !== current && (home || readingList.includes(a.slug)));
  if (!related.length) return null;
  if (home) {
    return (
      <section aria-label="Polecane artykuły" className="min-w-0 md:basis-full lg:flex-1">
        <h2 className="flex items-center gap-2.5 border-b border-gray-200 pb-3 text-[22px] font-medium leading-[30px] tracking-[-0.02em] text-gray-700">
          <BookOpen className="size-5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
          Polecane artykuły
        </h2>
        <ul className="divide-y divide-gray-100">
          {related.map(({ slug, title }) => (
            <li key={slug}>
              <Link
                className="flex min-h-11 items-center justify-between gap-3 py-3.5 text-[17px] font-medium leading-snug text-gray-800 underline-offset-4 hover:underline focus-visible:outline-offset-4"
                href={blogPath(slug)}
                prefetch={false}
              >
                <span className="[overflow-wrap:anywhere]">{title}</span>
                <ChevronRight className="size-4 shrink-0 text-gray-500" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  return (
    <section aria-label="Polecane artykuły" className="my-9 border-t border-gray-200 pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-800">
          {current ? "Przeczytaj także" : rubric ? "Z innych tematów" : "Polecane artykuły"}
        </h2>
      </div>
      <ul className="mt-3 grid gap-x-8 gap-y-3 md:grid-cols-2">
        {related.map((item) => (
          <li key={item.slug}>
            <Link
              className="block text-base text-gray-700 underline decoration-gray-300 underline-offset-4 hover:decoration-current"
              href={blogPath(item.slug)}
              prefetch={false}
            >
              {item.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
