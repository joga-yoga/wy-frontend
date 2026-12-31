import Link from "next/link";

import { ArticleText } from "./article-text";
import { BlogPagination } from "./blog-pagination";
import { BlogSearch } from "./blog-search";
import { BLOG_PAGE_SIZE, blogIndexPath } from "./pagination";
import type { BlogRubric } from "./rubrics";
import { blogPath } from "./seo";
import type { ArticleSummary } from "./types";

export function BlogIndex({
  items,
  page = 1,
  total = items.length,
  q = "",
  rubric,
  recommended,
}: {
  items: ArticleSummary[];
  page?: number;
  total?: number;
  q?: string;
  rubric?: BlogRubric;
  recommended?: React.ReactNode;
}) {
  const title = rubric?.name ?? "Blog";
  return (
    <main className="container-wy mx-auto px-5 md:px-8 py-10 md:py-16 wrap-anywhere">
      <header className="mb-10 max-w-2xl">
        <h1 className="text-page-title md:text-4xl text-gray-900">
          {page === 1 ? title : `${title} – strona ${page}`}
        </h1>
        <p className="mt-4 text-lg text-gray-600">
          {rubric?.description ?? "Artykuły o jodze, codziennej praktyce i odpoczynku."}
        </p>
        <BlogSearch key={blogIndexPath(1, rubric?.slug, q)} q={q} rubric={rubric} />
      </header>
      {q && (
        <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <h2 className="text-section-title text-gray-900">Wyniki dla „{q}”</h2>
          <Link
            href={blogIndexPath(1, rubric?.slug)}
            prefetch={false}
            className="text-sm underline underline-offset-4"
          >
            Wyczyść wyszukiwanie
          </Link>
        </div>
      )}
      {items.length ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((article) => (
            <article
              key={article.slug}
              className="flex min-w-0 flex-col rounded-2xl border border-gray-200 p-[min(6vw,24px)] md:p-7"
            >
              <h2 className="text-section-title text-gray-900">
                <Link
                  href={blogPath(article.slug)}
                  prefetch={false}
                  className="hover:underline underline-offset-4"
                >
                  {article.title}
                </Link>
              </h2>
              <div className="mt-4 mb-6 text-reading text-gray-700">
                <ArticleText text={article.lead || article.description} />
              </div>
              <Link
                href={blogPath(article.slug)}
                prefetch={false}
                className="mt-auto text-reading font-semibold underline underline-offset-4"
                aria-label={`Czytaj artykuł: ${article.title}`}
              >
                Czytaj artykuł <span aria-hidden="true">→</span>
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <p className="text-gray-600">
          {q
            ? "Nie znaleziono artykułów pasujących do zapytania."
            : "Nie ma jeszcze opublikowanych artykułów."}
        </p>
      )}
      {recommended}
      <BlogPagination
        page={page}
        totalPages={Math.ceil(total / BLOG_PAGE_SIZE)}
        category={rubric?.slug}
        q={q}
      />
    </main>
  );
}
