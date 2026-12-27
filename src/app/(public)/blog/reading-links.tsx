import { cacheLife, cacheTag } from "next/cache";
import Link from "next/link";

import { publishedIndex } from "./api";
import type { BlogCategory } from "./rubrics";
import { blogPath } from "./seo";

const readingList = [
  "naga-joga-acceptance-freedom",
  "znaczenie-i-praktykowanie-indyjskiego-namaste",
  "tapas-w-praktyce-jogi",
  "symbolika-tatuazy-w-jodze",
];

// Only curated navigation labels, never cached article content or publication decisions.
async function readingLinks() {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  cacheTag("blog", "blog:reading-links");
  const index = await publishedIndex();
  return readingList.flatMap((slug) => {
    const item = index.find((a) => a.slug === slug);
    return item ? [{ slug, title: item.title }] : [];
  });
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
  const items = await readingLinks().catch(() => []);
  const related = items.filter((a) => a.slug !== current);
  if (!related.length) return null;
  return (
    <section
      aria-label="Polecane artykuły"
      className={
        home ? "mx-auto max-w-[1298px] px-5 pt-8 md:px-8" : "my-9 border-t border-gray-200 pt-6"
      }
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-800">
          {current ? "Przeczytaj także" : rubric ? "Z innych tematów" : "Polecane artykuły"}
        </h2>
        {home && (
          <Link href="/blog" prefetch={false} className="font-medium underline underline-offset-4">
            Cały blog
          </Link>
        )}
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
