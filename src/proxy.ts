import type { NextFetchEvent } from "next/server";
import { NextRequest, NextResponse } from "next/server";

import { revisionHeader } from "@/app/(public)/blog/api";
import {
  blogArticleAliasTarget,
  isBlogMirrorHost,
  isBlogRedirectHost,
  mirrorBlogRoute,
} from "@/app/(public)/blog/mirror";
import { blogIndexPath, normalizeBlogList } from "@/app/(public)/blog/pagination";
import { blogProblemResponse } from "@/app/(public)/blog/problem-response";
import { blogRouteStatus } from "@/app/(public)/blog/routing";
import { blogRubricForPath } from "@/app/(public)/blog/rubrics";
import { blogUrl } from "@/app/(public)/blog/seo";
import { getDirectorySearch } from "@/lib/api/getDirectorySearch";
import { cachedDirectoryList } from "@/lib/directoryListCache";
import { directoryProblemResponse } from "@/lib/directoryResponse";
import { decideRoute } from "@/lib/directoryRouting";
import {
  directorySearchOffset,
  parseDirectorySearch,
  STUDIA_PATH,
  studioProfilePath,
} from "@/lib/directorySearch";
import { EVENT_CATALOGUE_PATH } from "@/lib/eventCatalogue";
import { catalogueOffset, continuationNumbers } from "@/lib/offerPagination";
import { offerPath, type OfferSection } from "@/lib/offerPath";
import { PROJECT_SEO } from "@/lib/seo";
import { getStyleCopy } from "@/lib/yogaStyleCopy";

/**
 * The directory's routing: real 404s, the `/krakow` → `/krakow/studia` redirect, and the Polish
 * `studia` segment mapped onto the English `[miasto]/studios` folders. The decisions — and why
 * they live here rather than in the pages — are in `lib/directoryRouting.ts`, tested in
 * `lib/directoryRouting.test.ts`. This file only fetches the lists and turns a decision into a
 * response.
 *
 * Named `proxy` in `src/proxy.ts`: Next 16 renamed the `middleware` convention, and the old
 * name builds with a deprecation warning rather than an error, so it is easy to miss.
 *
 */

async function loadDirectoryList<T>(path: string): Promise<T[] | null> {
  const apiUrl = process.env.API_ENDPOINT ?? process.env.NEXT_PUBLIC_API_ENDPOINT;
  if (!apiUrl) return null;
  const response = await fetch(`${apiUrl}${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  return response?.ok ? response.json().catch(() => null) : null;
}

const lists = {
  async cities(slug: string): Promise<{ keys: Set<string>; version?: string } | null> {
    const apiUrl = process.env.API_ENDPOINT ?? process.env.NEXT_PUBLIC_API_ENDPOINT;
    if (!apiUrl) return null;
    const response = await fetch(`${apiUrl}/directory/city-status/${encodeURIComponent(slug)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);
    if (response?.ok) {
      const city: { exists: boolean; version?: string } | null = await response
        .json()
        .catch(() => null);
      return city ? { keys: new Set(city.exists ? [slug] : []), version: city.version } : null;
    }
    if (response?.status !== 404) return null;
    // The previous backend exposes only the index.
    const cities = await loadDirectoryList<{ slug: string }>("/directory/cities");
    return cities && { keys: new Set(cities.map((city) => city.slug)) };
  },
  // A gated style with no text in `yogaStyleCopy.ts` is left out: its page refuses to render.
  stylePages: cachedDirectoryList(async () => {
    const pages = await loadDirectoryList<{ city_slug: string | null; style_slug: string }>(
      "/directory/style-pages",
    );
    return (
      pages
        ?.filter((page) => getStyleCopy(page.style_slug))
        .map((page) => `${page.city_slug ?? ""}/${page.style_slug}`) ?? null
    );
  }),
};

function redirectToCanonicalBlog(
  request: NextRequest,
  pathname: string,
  blogHome: "/" | "/blog" = "/blog",
): NextResponse {
  const target = new URL(pathname, "https://joga.yoga");
  target.search = request.nextUrl.search;
  if (
    (pathname === "/blog" || blogRubricForPath(pathname)) &&
    normalizeBlogList(target.searchParams) === "invalid"
  ) {
    return blogProblemResponse(404, blogHome);
  }
  return NextResponse.redirect(target, 308);
}

async function redirectStudioAlias(request: NextRequest): Promise<NextResponse | null> {
  const [, root, slug, section, classSlug, extra] = request.nextUrl.pathname.split("/");
  if (root !== "studio" || !slug || slug === "dodaj" || extra) return null;
  if (!section) return null; // Profile roots use the combined existence and alias lookup.
  const classes = section === "zajecia" || section === "classes";
  const schedule = section === "grafik" || section === "schedule";
  if ((section && !classes && !schedule) || (classSlug && !classes)) return null;
  const apiUrl = process.env.API_ENDPOINT ?? process.env.NEXT_PUBLIC_API_ENDPOINT;
  if (!apiUrl) return new NextResponse(null, { status: 503 });
  const response = await fetch(`${apiUrl}/public/studio-url-aliases/${slug}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  }).catch(() => null);
  if (response?.status === 404) return null;
  if (!response?.ok) return new NextResponse(null, { status: 503 });
  const alias: { slug: string } | null = await response.json().catch(() => null);
  if (!alias || typeof alias.slug !== "string" || !alias.slug) {
    return new NextResponse(null, { status: 503 });
  }
  const canonical = encodeURIComponent(alias.slug);
  if (classSlug) {
    const destination = await fetch(
      `${apiUrl}/public/studios/${canonical}/class-templates/${classSlug}`,
      { cache: "no-store", signal: AbortSignal.timeout(5000) },
    ).catch(() => null);
    if (destination?.status === 404) return new NextResponse(null, { status: 404 });
    if (!destination?.ok) return new NextResponse(null, { status: 503 });
  }
  const target = request.nextUrl.clone();
  target.pathname = `/studio/${canonical}${schedule ? "/grafik" : classes ? "/zajecia" : ""}${classSlug ? `/${classSlug}` : ""}`;
  return NextResponse.redirect(target, 308);
}

async function studioProfileResponse(request: NextRequest, rawSlug: string): Promise<NextResponse> {
  const apiUrl = process.env.API_ENDPOINT ?? process.env.NEXT_PUBLIC_API_ENDPOINT;
  if (!apiUrl) return directoryProblemResponse(503);

  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug);
  } catch {
    return directoryProblemResponse(404);
  }
  if (slug.includes("/")) return directoryProblemResponse(404);

  try {
    const response = await fetch(apiUrl + "/directory/profile-status/" + encodeURIComponent(slug), {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) return directoryProblemResponse(404);
    if (!response.ok) return directoryProblemResponse(503);
    const status: { slug?: unknown; indexable?: unknown } = await response.json();
    if (typeof status?.slug !== "string" || !status.slug || typeof status.indexable !== "boolean") {
      return directoryProblemResponse(503);
    }

    const profilePath = studioProfilePath(status.slug);
    if (profilePath !== request.nextUrl.pathname) {
      const target = request.nextUrl.clone();
      target.pathname = profilePath;
      return NextResponse.redirect(target, 308);
    }
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-joga-studio-indexable", status.indexable ? "1" : "0");
    return NextResponse.next({
      request: { headers: requestHeaders },
      headers: status.indexable
        ? { Link: canonicalLink(profilePath) }
        : { "X-Robots-Tag": "noindex, nofollow" },
    });
  } catch {
    return directoryProblemResponse(503);
  }
}

function canonicalLink(path: string) {
  return "<" + PROJECT_SEO.baseUrl + path + '>; rel="canonical"';
}

// The layout starts streaming before a page-level notFound can set HTTP 404.
// Bound the new continuation routes only. Regular catalogue loads skip the proxy.
function cataloguePages(path: string) {
  return cachedDirectoryList(async () => {
    const endpoint = process.env.NEXT_PUBLIC_API_ENDPOINT;
    if (!endpoint) return null;
    const response = await fetch(endpoint + path + "?limit=1", {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const { total } = await response.json();
    return Number.isSafeInteger(total) && total >= 0 ? continuationNumbers(total) : null;
  });
}

const retreatPages = cataloguePages("/retreats/public");
const eventPages = cataloguePages(EVENT_CATALOGUE_PATH);

async function studiosIndexResponse(request: NextRequest) {
  const target = request.nextUrl.clone();
  const params = target.searchParams;
  const queryValues = params.getAll("q");
  const pageValues = params.getAll("page");
  const search = parseDirectorySearch({
    q: queryValues.length > 1 ? queryValues : queryValues[0],
    page: pageValues.length > 1 ? pageValues : pageValues[0],
  });
  if (!search) return directoryProblemResponse(404);
  const { q, page } = search;
  const normalize =
    target.pathname !== STUDIA_PATH ||
    (queryValues.length > 0 && (!q || queryValues[0] !== q)) ||
    (pageValues.length > 0 && (page === 1 || pageValues[0] !== String(page)));
  if (normalize) {
    target.pathname = STUDIA_PATH;
    if (q) params.set("q", q);
    else params.delete("q");
    if (page > 1) params.set("page", String(page));
    else params.delete("page");
    return NextResponse.redirect(target, 308);
  }
  if (!q) return NextResponse.next({ headers: { Link: canonicalLink(STUDIA_PATH) } });

  try {
    // Resolve upstream failures and out-of-range searches before the layout streams 200.
    const { cities, studios } = await getDirectorySearch(q, 1, directorySearchOffset(page));
    if (page > 1 && !cities.length && !studios.length) return directoryProblemResponse(404);
  } catch {
    return directoryProblemResponse(503);
  }
  return NextResponse.next({ headers: { "X-Robots-Tag": "noindex, follow" } });
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get("host");
  if (isBlogMirrorHost(host)) {
    const target = mirrorBlogRoute(pathname);
    if (target === 404) return blogProblemResponse(404, "/");
    if (!target) return NextResponse.next();
    return redirectToCanonicalBlog(request, target, "/");
  }
  if (/^\/blog(?:\/|$)/i.test(pathname) && isBlogRedirectHost(host)) {
    const blogPathname = `/blog${pathname.slice("/blog".length)}`;
    const target = blogArticleAliasTarget(blogPathname) ?? blogPathname;
    return redirectToCanonicalBlog(request, target);
  }
  const continuation = /^\/(wyjazdy|wydarzenia)\/strona\/([^/]+)$/.exec(pathname);
  if (continuation) {
    const [, section, page] = continuation;
    const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
    if (catalogueOffset(page) === null) return new NextResponse(null, { status: 404, headers });
    const pages = section === "wyjazdy" ? retreatPages : eventPages;
    const available = await pages((task) => event.waitUntil(task));
    if (!available) return new NextResponse(null, { status: 503, headers });
    if (!available.has(page)) return new NextResponse(null, { status: 404, headers });
    return NextResponse.next({ headers: { Link: canonicalLink(pathname) } });
  }
  // The public layout streams a fallback before the page can call notFound().
  const offer = /^\/(wyjazdy|wydarzenia|kursy|courses)\/([^/]+)\/?$/.exec(pathname);
  if (offer && !["dodaj", "faq"].includes(offer[2])) {
    if (offer[1] === "courses") {
      const url = request.nextUrl.clone();
      url.pathname = "/kursy/" + offer[2];
      return NextResponse.redirect(url, 308);
    }
    const collection =
      offer[1] === "wyjazdy" ? "retreats" : offer[1] === "wydarzenia" ? "workshops" : "courses";
    const endpoint = process.env.NEXT_PUBLIC_API_ENDPOINT;
    const headers = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };
    if (!endpoint) return new NextResponse(null, { status: 503, headers });
    const result = await fetch(`${endpoint}/${collection}/${offer[2]}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (result?.status === 404)
      return new NextResponse("Nie znaleziono wydarzenia.", { status: 404, headers });
    const data = result?.ok ? await result.json().catch(() => null) : null;
    if (typeof data?.is_public !== "boolean")
      return new NextResponse(null, { status: 503, headers });
    if (!data.is_public) return new NextResponse(null, { status: 404, headers });
    const next = NextResponse.next();
    next.headers.set("Cache-Control", "private, no-store");
    if (data.no_index) {
      next.headers.set("X-Robots-Tag", "noindex");
    } else {
      const path = offerPath(offer[1] as OfferSection, data);
      if (!path) return new NextResponse(null, { status: 503, headers });
      next.headers.append("Link", canonicalLink(path));
    }
    return next;
  }
  const rubric = blogRubricForPath(pathname);
  const isBlogListing = pathname === "/blog" || !!rubric;
  let blogPage = 1;
  let blogQuery = "";
  if (isBlogListing) {
    const url = request.nextUrl.clone();
    const result = normalizeBlogList(url.searchParams);
    if (result === "invalid") return blogProblemResponse(404);
    url.pathname = blogIndexPath(1, rubric?.slug);
    if (result === "normalized" || url.pathname !== pathname) {
      return NextResponse.redirect(url, 308);
    }
    blogPage = Number(url.searchParams.get("page") ?? 1);
    blogQuery = url.searchParams.get("q") ?? "";
  }
  const alias = blogArticleAliasTarget(pathname);
  if (alias) return redirectToCanonicalBlog(request, alias);

  if (pathname === STUDIA_PATH || pathname === "/studios") return studiosIndexResponse(request);
  const studioProfile = /^\/studio\/([^/]+)$/.exec(pathname);
  if (studioProfile && studioProfile[1] !== "dodaj") {
    return studioProfileResponse(request, studioProfile[1]);
  }

  const studioAlias = await redirectStudioAlias(request);
  if (studioAlias) return studioAlias;

  if (pathname === "/blog" || pathname.startsWith("/blog/")) {
    const headers = new Headers(request.headers);
    headers.delete(revisionHeader);
    const blogStatus = await blogRouteStatus(pathname, blogPage, blogQuery, (revision) =>
      headers.set(revisionHeader, revision),
    );
    if (blogStatus) return blogProblemResponse(blogStatus);
    const next = NextResponse.next({ request: { headers } });
    next.headers.set("Cache-Control", "private, no-store");
    if (blogQuery) {
      next.headers.set("X-Robots-Tag", "noindex, follow");
      return next;
    }
    const canonical = isBlogListing
      ? new URL(blogIndexPath(blogPage, rubric?.slug), blogUrl()).href
      : blogUrl(decodeURIComponent(pathname.slice("/blog/".length)));
    // Dynamic metadata can stream into the body. Send the same URL with the response headers.
    next.headers.set("Link", `<${canonical}>; rel="canonical"`);
    return next;
  }
  const waitUntil = (task: Promise<unknown>) => event.waitUntil(task);
  let cityVersion: string | undefined;
  const decision = await decideRoute(pathname, {
    cities: async () => {
      const city = await lists.cities(pathname.split("/")[1]);
      cityVersion = city?.version;
      return city?.keys ?? null;
    },
    stylePages: () => lists.stylePages(waitUntil),
  });

  switch (decision.kind) {
    case "unavailable":
      return directoryProblemResponse(503);
    case "notFound":
      return new NextResponse(null, { status: 404 });
    case "redirect": {
      const url = request.nextUrl.clone();
      url.pathname = decision.to;
      return NextResponse.redirect(url, decision.permanent ? 308 : 302);
    }
    case "rewrite": {
      const url = request.nextUrl.clone();
      url.pathname = decision.to;
      const headers = new Headers(request.headers);
      headers.delete("x-joga-catalogue-version");
      if (cityVersion) headers.set("x-joga-catalogue-version", cityVersion);
      return NextResponse.rewrite(url, { request: { headers } });
    }
    default:
      return NextResponse.next();
  }
}

export const config = {
  // Also check dotted article slugs so unknown blog URLs receive real 404s.
  matcher: [
    "/blog/:path*",
    "/studio/:slug",
    "/wyjazdy/strona/:page",
    "/wydarzenia/strona/:page",
    "/wyjazdy/:slug",
    "/wydarzenia/:slug",
    "/kursy/:slug",
    "/courses/:slug",
    // Require a non-empty path. Skip only known pass-through pages and sections;
    // unknown first segments still need the city lookup and real HTTP 404s.
    "/((?!_next|api|.*\\.|(?:contact|policy|terms|delete-account|cennik|system-dla-studiow-jogi|jak-dzialaja-zapisy|instruktorzy)/?$|(?:wydarzenia|wyjazdy|kursy|zajecia|instruktor|pomoc)(?:/|$)).+)",
    // Both legacy hosts still need the proxy even at "/" (redirect to /blog).
    { source: "/:path*", has: [{ type: "host", value: "wiedza.joga.yoga" }] },
    { source: "/:path*", has: [{ type: "host", value: "www.wiedza.joga.yoga" }] },
  ],
};
