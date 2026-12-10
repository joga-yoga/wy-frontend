import type { NextFetchEvent } from "next/server";
import { NextRequest, NextResponse } from "next/server";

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
import { cachedDirectoryList } from "@/lib/directoryListCache";
import { decideRoute } from "@/lib/directoryRouting";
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
 * Note this does **not** fix the app-wide soft-404 on `/studio/{slug}`, `/instruktor/{slug}`
 * and the other detail routes, which return 200 for a missing resource and did so before the
 * directory existed. That is a real problem and a separate one.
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

  const studioAlias = await redirectStudioAlias(request);
  if (studioAlias) return studioAlias;

  const blogStatus = await blogRouteStatus(pathname, blogPage, blogQuery);
  if (blogStatus) return blogProblemResponse(blogStatus);
  if (pathname === "/blog" || pathname.startsWith("/blog/")) {
    if (blogQuery) return NextResponse.next({ headers: { "X-Robots-Tag": "noindex, follow" } });
    const canonical = isBlogListing
      ? new URL(blogIndexPath(blogPage, rubric?.slug), blogUrl()).href
      : blogUrl(decodeURIComponent(pathname.slice("/blog/".length)));
    // Dynamic metadata can stream into the body. Send the same URL with the response headers.
    return NextResponse.next({ headers: { Link: `<${canonical}>; rel="canonical"` } });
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
    case "notFound":
      return new NextResponse(null, { status: 404 });
    case "redirect": {
      const url = request.nextUrl.clone();
      url.pathname = decision.to;
      return NextResponse.redirect(url, 302);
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
    "/((?!_next|api|.*\\.).*)",
    { source: "/:path*", has: [{ type: "host", value: "wiedza.joga.yoga" }] },
    { source: "/:path*", has: [{ type: "host", value: "www.wiedza.joga.yoga" }] },
  ],
};
