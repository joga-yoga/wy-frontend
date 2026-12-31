import illustrated from "../../src/app/(public)/blog/research/symbolika-tatuazy-w-jodze.json";
import assert from "node:assert/strict";

import { AxiosError } from "axios";
import type { NextFetchEvent } from "next/server";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";

import {
  getPublishedArticle,
  getPublishedArticles,
  getReadingLinks,
  publishedIndexSnapshot,
  usesArticleFixtures,
} from "../../src/app/(public)/blog/api";
import { ArticleText, safeArticleHref } from "../../src/app/(public)/blog/article-text";
import { ArticleView } from "../../src/app/(public)/blog/article-view";
import { BlogIndex } from "../../src/app/(public)/blog/blog-index";
import { articleFixtureList, articleFixtures } from "../../src/app/(public)/blog/fixtures";
import { isBlogMirrorHost, mirrorBlogRoute } from "../../src/app/(public)/blog/mirror";
import {
  BLOG_PAGE_SIZE,
  blogIndexPath,
  parseBlogPage,
} from "../../src/app/(public)/blog/pagination";
import {
  createReadingFallback,
  offlineReadingLinks,
  readingList,
  selectReadingLinks,
} from "../../src/app/(public)/blog/reading-list";
import { blogRouteStatus } from "../../src/app/(public)/blog/routing";
import {
  articleJsonLd,
  articleSitemapEntries,
  blogMetadata,
} from "../../src/app/(public)/blog/seo";
import {
  articleCollectionSchema,
  articleDetailSchema,
  articleListSchema,
} from "../../src/app/(public)/blog/types";
import { axiosInstance } from "../../src/lib/axiosInstance";
import { proxy as requestProxy } from "../../src/proxy";

async function proxy(request: NextRequest) {
  const background: Promise<unknown>[] = [];
  const event = {
    waitUntil: (task: Promise<unknown>) => {
      background.push(task);
    },
  } as NextFetchEvent;
  const response = await requestProxy(request, event);
  await Promise.all(background);
  return response;
}

async function main() {
  const html = renderToStaticMarkup(
    <ArticleText
      text={
        "Paragraph **bold** and *emphasis*.\n\n- First\n- Second\n\n1. One\n2. Two\n\n# Inner heading\n\n[Read](/blog/lokalna-praktyka) and [unsafe](javascript:alert(1)).\n\n<script>alert(1)</script>"
      }
    />,
  );
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<em>emphasis<\/em>/);
  assert.match(html, /<ul /);
  assert.match(html, /<ol /);
  assert.match(html, /<h3 /);
  assert.doesNotMatch(html, /<h1|<script|href="javascript:/);
  assert.match(html, /href="\/blog\/lokalna-praktyka"/);
  assert.equal(safeArticleHref("//evil.example"), undefined);
  assert.equal(safeArticleHref("data:text/html,evil"), undefined);
  assert.equal(safeArticleHref("https://example.com/path_(one)"), "https://example.com/path_(one)");
  assert.match(
    renderToStaticMarkup(<ArticleText text="[Parentheses](https://example.com/path_(one))" />),
    /href="https:\/\/example.com\/path_\(one\)"/,
  );
  assert.match(renderToStaticMarkup(<ArticleText text="- Parent\n  - Child\n- Next" />), /Child/);

  const list = articleListSchema.parse(articleFixtureList());
  assert.equal(list.total, 3);
  const listingHtml = renderToStaticMarkup(<BlogIndex items={list.items} />);
  for (const article of list.items) assert.ok(listingHtml.includes(`href="/blog/${article.slug}"`));
  assert.equal(listingHtml.match(/<h1\b/g)?.length, 1);
  assert.match(renderToStaticMarkup(<BlogIndex items={[]} />), /Nie ma jeszcze opublikowanych/);
  assert.throws(() => articleCollectionSchema.parse({ total: 5, items: [] }));
  assert.equal(articleListSchema.parse({ total: 5, items: [] }).total, 5);
  assert.throws(() => articleListSchema.parse({ total: 0, items: list.items }));
  assert.throws(() => articleListSchema.parse({ total: 3, items: [list.items[0], list.items[0]] }));
  assert.equal(parseBlogPage(undefined), 1);
  assert.equal(parseBlogPage("02"), 2);
  for (const invalid of [
    "",
    "0",
    "-1",
    "1.5",
    "2junk",
    "1e2",
    "99999999999999999999",
    ["1", "2"],
  ]) {
    assert.equal(parseBlogPage(invalid), null);
  }
  assert.equal(blogIndexPath(1), "/blog");
  assert.equal(blogIndexPath(2), "/blog?page=2");
  const pagedHtml = renderToStaticMarkup(<BlogIndex items={list.items} page={2} total={25} />);
  assert.match(pagedHtml, /<a\b(?=[^>]*href="\/blog")(?=[^>]*rel="prev")/);
  assert.match(pagedHtml, /<a\b(?=[^>]*href="\/blog\?page=3")(?=[^>]*rel="next")/);
  assert.match(pagedHtml, /aria-current="page"/);
  assert.throws(() => articleDetailSchema.parse({}));
  for (const fixture of articleFixtures) {
    const article = articleDetailSchema.parse(fixture);
    const metadata = blogMetadata({ ...article, canonical_url: "https://old.example/source" });
    assert.equal(metadata.alternates?.canonical, `https://joga.yoga/blog/${article.slug}`);
    assert.equal(metadata.title, `${article.seo_metadata.title} | joga.yoga`);
    assert.equal(metadata.description, article.seo_metadata.description);
    assert.equal(articleJsonLd(article).datePublished, article.published_at ?? undefined);
  }
  assert.equal(articleJsonLd(articleFixtures[0]).author, undefined);
  assert.equal(articleSitemapEntries(list)[0].lastModified, "2026-09-01T12:00:00Z");
  assert.equal(blogMetadata().alternates?.canonical, "https://joga.yoga/blog");
  const pageMetadata = blogMetadata(undefined, 2);
  assert.equal(pageMetadata.alternates?.canonical, "https://joga.yoga/blog?page=2");
  assert.equal(pageMetadata.openGraph?.url, "https://joga.yoga/blog?page=2");
  assert.match(String(pageMetadata.title), /strona 2/);
  assert.deepEqual(pageMetadata.robots, { index: true, follow: true });

  assert.equal(isBlogMirrorHost("wiedza.joga.yoga:3220"), true);
  assert.equal(isBlogMirrorHost("joga.yoga"), false);
  assert.equal(isBlogMirrorHost("wiedza.joga.yoga.evil.example"), false);
  assert.equal(mirrorBlogRoute("/"), "/blog");
  assert.equal(mirrorBlogRoute("/artykuly/unknown.with-dot"), "/blog/unknown.with-dot");
  assert.equal(mirrorBlogRoute("/artykuly/lokalna-praktyka"), "/blog/lokalna-praktyka");
  assert.equal(
    mirrorBlogRoute("/artykuly/sankalpa-praktyka-jogi-i-zycia"),
    "/blog/san-kalpa-praktyka-jogi-i-zycia",
  );
  assert.equal(mirrorBlogRoute("/lokalna-praktyka"), 404);
  assert.equal(mirrorBlogRoute("/blog/lokalna-praktyka"), 404);
  assert.equal(mirrorBlogRoute("/artykuly"), 404);
  for (const path of [
    "/_next/static/file.js",
    "/_next/image",
    "/api/auth",
    "/images/logo.png",
    "/robots.txt",
    "/sitemap.xml",
  ]) {
    assert.equal(mirrorBlogRoute(path), null);
  }
  const ordinaryHtml = renderToStaticMarkup(<ArticleView article={articleFixtures[0]} />);
  assert.equal(ordinaryHtml.match(/<h1\b/g)?.length, 1);
  assert.doesNotMatch(
    ordinaryHtml,
    /article-disclaimer|article-faq|article-sources|Opublikowano|Autor przykładu/,
  );
  assert.match(ordinaryHtml, /<p>Drugi akapit/);
  assert.match(ordinaryHtml, /href="\/blog"/);
  assert.match(ordinaryHtml, /<h2[^>]*>Miejsce na odpoczynek<\/h2>/);
  const faqHtml = renderToStaticMarkup(<ArticleView article={articleFixtures[2]} />);
  assert.match(faqHtml, /article-disclaimer/);
  assert.match(faqHtml, /Przykładowa informacja medyczna/);
  assert.match(faqHtml, /Autor przykładu lokalnego/);
  assert.match(faqHtml, /dateTime="2026-08-30T12:00:00Z"/);
  assert.match(faqHtml, /article-faq/);
  assert.match(faqHtml, /<strong>lokalnej weryfikacji<\/strong>/);
  assert.match(faqHtml, /href="https:\/\/www.who.int\/"/);
  assert.match(faqHtml, /Przykładowa pozycja bibliograficzna bez adresu URL/);
  const sample = articleFixtures[0];
  const researchSample = {
    ...sample,
    slug: illustrated.slug,
    media: illustrated.figures.map((f) => ({ kind: "image" as const, url: f.url, alt: f.title })),
    content: {
      ...sample.content,
      sections: Array.from(new Set(illustrated.figures.map((f) => f.section))).map((title) => ({
        title,
        body: "tekst",
      })),
    },
  };
  const researchHtml = renderToStaticMarkup(<ArticleView article={researchSample} />);
  assert.equal(researchHtml.match(/<figure/g)?.length, illustrated.figures.length);
  assert.equal(researchHtml.match(/<details/g)?.length, 3);
  assert.doesNotMatch(researchHtml, /<details[^>]* open/);
  const external = Array.from(researchHtml.matchAll(/<a [^>]*href="https?:[^>]+>/g), (m) => m[0]);
  assert.ok(external.length >= illustrated.sources.length);
  assert.ok(external.every((a) => a.includes('rel="nofollow noopener noreferrer"')));
  assert.doesNotMatch(
    renderToStaticMarkup(<ArticleView article={{ ...researchSample, media: [] }} />),
    /<figure|<details/,
  );
  const noDisclaimer = {
    ...articleFixtures[2],
    content: { ...articleFixtures[2].content, medical_disclaimer: "   " },
  };
  assert.doesNotMatch(
    renderToStaticMarkup(<ArticleView article={noDisclaimer} />),
    /article-disclaimer/,
  );

  // Exercise the real axios path and the same validation boundary without network access.
  process.env.API_ENDPOINT = "http://local-contract.test";
  process.env.BLOG_USE_LOCAL_FIXTURES = "1";
  Object.assign(process.env, { NODE_ENV: "production" });
  assert.equal(usesArticleFixtures(), false);
  axiosInstance.defaults.adapter = async (config) => ({
    data: articleFixtureList(),
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  });
  assert.equal((await getPublishedArticles()).total, 3);
  const entries = [...readingList, "old", "new", "newer", "scheduled", "hidden"].map((slug) => ({
    slug,
    title: slug + " title",
    categories: [],
    robots: slug === "hidden" ? "FOLLOW, NOINDEX" : null,
    updated_at: "2026-09-01T12:00:00Z",
  }));
  axiosInstance.defaults.adapter = async (config) => ({
    data: { total: entries.length, revision: "f".repeat(64), items: entries },
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  });
  const snapshot = await publishedIndexSnapshot();
  assert.equal(snapshot.revision, "f".repeat(64));
  const dates = [
    { slug: "old", publishedAt: 1 },
    { slug: "scheduled", publishedAt: 6 },
    { slug: "new", publishedAt: 2 },
    { slug: "hidden", publishedAt: 4 },
    { slug: "withdrawn", publishedAt: 5 },
    { slug: readingList[0], publishedAt: 4 },
  ];
  const slugs = (publications: typeof dates) =>
    selectReadingLinks(snapshot.items, publications, 5).map((article) => article.slug);
  assert.deepEqual(slugs([]), readingList);
  assert.deepEqual(slugs(dates), ["new", "old", ...readingList]);
  assert.deepEqual(slugs([...dates, { slug: "newer", publishedAt: 3 }]), [
    "newer",
    "new",
    ...readingList,
  ]);

  const backup = createReadingFallback();
  const live = [{ slug: "fresh", title: "Nowy artykuł" }];
  assert.deepEqual(backup(null, 0), offlineReadingLinks);
  assert.deepEqual(backup({ items: live, checkedAt: 1 }, 1), live);
  assert.deepEqual(backup(null, 599_999), live);
  assert.deepEqual(backup(null, 600_001), offlineReadingLinks);
  assert.deepEqual(backup({ items: [], checkedAt: 700_000 }, 700_000), []);
  assert.deepEqual(backup({ items: live, checkedAt: 1 }, 700_001), []);
  assert.deepEqual(backup(null, 700_002), []);

  let attempts = 0;
  let navigation = { total: 1, items: [{ ...live[0], published_at: "2026-09-01T12:00:00Z" }] };
  axiosInstance.defaults.adapter = async (config) => {
    attempts++;
    assert.equal(config.url, "/public/articles/navigation/links");
    assert.equal(config.params.pinned, readingList.join(","));
    assert.ok(config.timeout && config.timeout <= 2000);
    return { data: navigation, status: 200, statusText: "OK", headers: {}, config };
  };
  assert.deepEqual(await getReadingLinks(readingList), navigation.items);
  navigation = { total: 0, items: [] };
  assert.deepEqual(await getReadingLinks(readingList), []);
  navigation = { total: 1, items: [] };
  await assert.rejects(getReadingLinks(readingList), /unavailable/);
  axiosInstance.defaults.adapter = async () => {
    attempts++;
    throw new AxiosError("timeout", "ECONNABORTED");
  };
  await assert.rejects(getReadingLinks(readingList), /unavailable/);
  assert.equal(attempts, 4);
  let paginationParams: unknown;
  axiosInstance.defaults.adapter = async (config) => {
    paginationParams = config.params;
    return { data: { total: 3, items: [] }, status: 200, statusText: "OK", headers: {}, config };
  };
  assert.deepEqual(await getPublishedArticles({ page: 2 }), { total: 3, items: [] });
  assert.deepEqual(paginationParams, { limit: BLOG_PAGE_SIZE, offset: BLOG_PAGE_SIZE });
  await assert.rejects(getPublishedArticles(), /unavailable/);
  axiosInstance.defaults.adapter = async (config) => ({
    data: {},
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  });
  await assert.rejects(getPublishedArticles(), /unavailable/);
  await assert.rejects(getPublishedArticle("lokalna-praktyka"), /unavailable/);
  Object.assign(process.env, { NODE_ENV: "development" });
  assert.equal(usesArticleFixtures(), true);
  assert.equal((await getPublishedArticles()).total, 3);
  assert.equal(await getPublishedArticle("unknown"), null);
  await assert.rejects(getPublishedArticles({ allowFixtures: false }), /unavailable/);

  process.env.BLOG_USE_LOCAL_FIXTURES = "0";
  axiosInstance.defaults.adapter = async (config) => ({
    data: articleFixtures[0],
    status: 200,
    statusText: "OK",
    headers: {},
    config,
  });
  assert.equal(await blogRouteStatus("/blog/lokalna-praktyka"), null);
  const mirrorRequest = (path: string) =>
    new NextRequest(`http://localhost${path}`, {
      headers: { host: "wiedza.joga.yoga" },
    });
  const mirrorResponse = await proxy(mirrorRequest("/artykuly/lokalna-praktyka?source=mirror"));
  assert.equal(mirrorResponse.status, 308);
  assert.equal(
    mirrorResponse.headers.get("location"),
    "https://joga.yoga/blog/lokalna-praktyka?source=mirror",
  );
  assert.equal(
    (await proxy(mirrorRequest("/_next/static/file.js"))).headers.get("x-middleware-rewrite"),
    null,
  );
  const indexProxyRequests: unknown[] = [];
  axiosInstance.defaults.adapter = async (config) => {
    const isIndex = config.url?.endsWith("/public/articles/index/entries");
    if (isIndex) indexProxyRequests.push(config.params);
    return {
      data: isIndex
        ? { total: config.params.slug ? 1 : 13, revision: "a".repeat(64), items: null }
        : articleFixtures[0],
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
  assert.equal((await proxy(mirrorRequest("/"))).headers.get("location"), "https://joga.yoga/blog");
  assert.deepEqual(indexProxyRequests, []);
  const secondPage = await proxy(new NextRequest("http://localhost/blog?page=2&utm_source=test"));
  assert.equal(secondPage.status, 200);
  assert.equal(secondPage.headers.get("link"), '<https://joga.yoga/blog?page=2>; rel="canonical"');
  for (const query of ["page=0", "page=nope", "page=1&page=2", "page="]) {
    assert.equal((await proxy(new NextRequest(`http://localhost/blog?${query}`))).status, 404);
  }
  const normalized = await proxy(new NextRequest("http://localhost/blog?page=1&utm_source=test"));
  assert.equal(normalized.status, 308);
  assert.equal(normalized.headers.get("location"), "http://localhost/blog?utm_source=test");
  const normalizedMirror = await proxy(mirrorRequest("/?page=02"));
  assert.equal(normalizedMirror.status, 308);
  assert.equal(normalizedMirror.headers.get("location"), "https://joga.yoga/blog?page=2");
  const canonicalAlias = await proxy(
    new NextRequest("http://localhost/blog/historia-jogi-i-jej-filozofia?utm_source=legacy"),
  );
  assert.equal(canonicalAlias.status, 308);
  assert.equal(
    canonicalAlias.headers.get("location"),
    "https://joga.yoga/blog/historia-i-filozofia-jogi-w-indiach?utm_source=legacy",
  );
  assert.deepEqual(indexProxyRequests, [{ compact: true, slug: undefined, category: undefined }]);
  assert.equal(
    (await proxy(new NextRequest("http://localhost/blog/lokalna-praktyka"))).status,
    200,
  );
  assert.equal(await blogRouteStatus("/blog/unknown/path"), 404);
  assert.equal(await blogRouteStatus("/contact"), null);
  axiosInstance.defaults.adapter = async (config) => {
    throw new AxiosError("missing", "ERR_BAD_REQUEST", config, undefined, {
      status: 404,
      statusText: "Not Found",
      data: { detail: "Article not found" },
      headers: {},
      config,
    });
  };
  assert.equal(await getPublishedArticle("unpublished"), null);
  assert.equal(await blogRouteStatus("/blog/unknown.with-dot"), 404);
  assert.equal(await blogRouteStatus("/blog/%"), 404);
  assert.equal(await blogRouteStatus("/blog/unpublished"), 404);
  const missingMirror = await proxy(mirrorRequest("/artykuly/unknown.with-dot"));
  assert.equal(missingMirror.status, 308);
  assert.equal(missingMirror.headers.get("location"), "https://joga.yoga/blog/unknown.with-dot");
  const missingResponse = await proxy(new NextRequest("http://localhost/blog/unpublished"));
  assert.equal(missingResponse.status, 404);
  assert.equal(missingResponse.headers.get("x-middleware-rewrite"), null);
  assert.match(missingResponse.headers.get("content-type") ?? "", /text\/html/);
  assert.match(await missingResponse.text(), /Nie znaleziono artykułu/);
  assert.equal(missingResponse.headers.get("cache-control"), "no-store");
  assert.equal(missingResponse.headers.get("x-robots-tag"), "noindex");
  axiosInstance.defaults.adapter = async () => {
    throw new AxiosError("offline", "ECONNREFUSED");
  };
  assert.equal(await blogRouteStatus("/blog"), 503);
  assert.equal(await blogRouteStatus("/blog/lokalna-praktyka"), 503);
  assert.equal((await proxy(mirrorRequest("/"))).status, 308);
  const failedResponse = await proxy(new NextRequest("http://localhost/blog/lokalna-praktyka"));
  assert.equal(failedResponse.status, 503);
  assert.equal(failedResponse.headers.get("retry-after"), "60");
  console.log("blog article tests: ok");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
