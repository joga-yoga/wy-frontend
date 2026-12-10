import { Search } from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import { BLOG_QUERY_MAX_LENGTH, blogIndexPath } from "./pagination";
import { type BlogRubric, blogRubrics } from "./rubrics";

export function BlogSearch({ q, rubric }: { q: string; rubric?: BlogRubric }) {
  return (
    <div className="mt-7 space-y-4">
      <form
        action={blogIndexPath(1, rubric?.slug)}
        method="get"
        role="search"
        className="flex items-center gap-2"
      >
        <label htmlFor="blog-search-q" className="sr-only">
          {rubric ? `Szukaj w rubryce ${rubric.name}` : "Szukaj artykułów"}
        </label>
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="blog-search-q"
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Szukaj artykułów"
            maxLength={BLOG_QUERY_MAX_LENGTH}
            className="h-11 rounded-xl bg-background pl-10"
          />
        </div>
        <Button type="submit" className="h-11 rounded-xl px-5">
          Szukaj
        </Button>
      </form>
      <nav aria-label="Rubryki bloga">
        <ul className="flex flex-wrap gap-2">
          {blogRubrics.map(({ slug, name }) => (
            <li key={slug}>
              <Link
                href={blogIndexPath(1, slug)}
                prefetch={false}
                aria-current={slug === rubric?.slug ? "page" : undefined}
                className={cn(
                  buttonVariants({ variant: slug === rubric?.slug ? "default" : "outline" }),
                  "h-9 rounded-full px-3.5",
                )}
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {rubric && (
        <Link
          href={blogIndexPath(1, undefined, q)}
          prefetch={false}
          className="inline-flex min-h-9 items-center text-sm font-semibold underline underline-offset-4"
        >
          {q ? "Szukaj w całym blogu" : "Wszystkie artykuły"}
        </Link>
      )}
    </div>
  );
}
