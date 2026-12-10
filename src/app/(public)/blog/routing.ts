import { getPublishedArticle, publishedArticlePageExists } from "./api";
import { blogRubricForPath } from "./rubrics";

// Resolve missing pages and upstream failures before the public layout sends headers.
export async function blogRouteStatus(
  pathname: string,
  page = 1,
  q = "",
): Promise<404 | 503 | null> {
  if (pathname !== "/blog" && !pathname.startsWith("/blog/")) return null;
  try {
    const rubric = blogRubricForPath(pathname);
    if (pathname === "/blog" || rubric) {
      return (await publishedArticlePageExists(page, { q, category: rubric?.slug })) ? null : 404;
    }
    if (!/^\/blog\/[^/]+$/.test(pathname)) return 404;
    let slug: string;
    try {
      slug = decodeURIComponent(pathname.slice(6));
    } catch {
      return 404;
    }
    const article = await getPublishedArticle(slug);
    if (!article) return 404;
    return null;
  } catch {
    return 503;
  }
}
