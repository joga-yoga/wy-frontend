import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";

import { ArticleView } from "../article-view";
import { BlogListing, blogListingMetadata, type BlogSearchParams } from "../listing";
import { readPublicArticle } from "../public-reads";
import { ReadingLinks } from "../reading-links";
import { getBlogRubric } from "../rubrics";
import { blogMetadata } from "../seo";

type Props = { params: Promise<{ slug: string }>; searchParams: BlogSearchParams };
const readArticle = cache(readPublicArticle);

export async function generateMetadata({ params, searchParams }: Props) {
  await connection();
  const { slug } = await params;
  const rubric = getBlogRubric(slug);
  if (rubric) return blogListingMetadata(searchParams, rubric);

  const article = await readArticle(slug);
  if (!article) notFound();
  return blogMetadata(article);
}

export default async function BlogSlugPage({ params, searchParams }: Props) {
  await connection();
  const { slug } = await params;
  const rubric = getBlogRubric(slug);
  if (rubric) return <BlogListing searchParams={searchParams} rubric={rubric} />;

  const article = await readArticle(slug);
  if (!article) notFound();
  return (
    <ArticleView
      article={article}
      related={
        <Suspense fallback={null}>
          <ReadingLinks current={article.slug} />
        </Suspense>
      }
    />
  );
}
