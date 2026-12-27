import { isAxiosError } from "axios";

import {
  getPublishedArticle,
  publishedArticlePageExists,
  publishedVersion,
  usesArticleFixtures,
} from "./api";
import { BLOG_PAGE_SIZE } from "./pagination";
import { blogRubricForPath } from "./rubrics";

// Resolve missing pages and upstream failures before the public layout sends headers.
export async function blogRouteStatus(
  pathname: string,
  page = 1,
  q = "",
  setRevision?: (version: string) => void,
): Promise<404 | 503 | null> {
  if (pathname !== "/blog" && !pathname.startsWith("/blog/")) return null;
  try {
    const rubric = blogRubricForPath(pathname);
    const list = pathname === "/blog" || Boolean(rubric);
    // Keep search uncached. For ordinary pages require a fresh published revision
    // before allowing access, even if a previous request warmed the content cache.
    if (setRevision && !q && !usesArticleFixtures()) {
      if (!list && !/^\/blog\/[^/]+$/.test(pathname)) return 404;
      let slug: string | undefined;
      try {
        slug = list ? undefined : decodeURIComponent(pathname.slice(6));
      } catch {
        return 404;
      }
      if (slug && (slug.length > 255 || /[/?#\x00]/.test(slug))) return 404;
      try {
        const { total, revision } = await publishedVersion(slug, rubric?.slug);
        if (list ? page > 1 && (page - 1) * BLOG_PAGE_SIZE >= total : total !== 1) return 404;
        setRevision(revision);
        return null;
      } catch (error) {
        // Compatibility with a server rolled back to the original public API.
        if (!isAxiosError(error) || error.response?.status !== 404) throw error;
      }
    }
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
