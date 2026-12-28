import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "wy.cookie_consent.v1",
      JSON.stringify({ necessary: true, analytics: false, marketing: false, decided: true }),
    );
  });
});

test("home keeps navigation in the footer and new articles after the introduction", async ({
  page,
}) => {
  const response = await page.goto("/");
  const html = await response!.text();
  const firstScreen = html.indexOf('id="partners-title"');
  expect(firstScreen).toBeGreaterThan(0);
  expect(firstScreen).toBeLessThan(html.indexOf("<footer"));
  expect(html).not.toContain("data-page-spinner");
  await expect(page.locator("main img").first()).toHaveAttribute("fetchpriority", "high");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /^https:\/\/joga\.yoga\/?$/,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://joga.yoga/images/social_wydarzenia.png",
  );
  await expect(page.locator("header")).toHaveCount(0);
  const reading = page.getByRole("region", { name: "Polecane artykuły" });
  const newArticle = reading.locator('a[href="/blog/lokalne-faq"]');
  await newArticle.scrollIntoViewIfNeeded();
  await expect(newArticle).toBeInViewport();
  await expect(newArticle).toBeVisible();
  const headings = await page.locator("main h2").allTextContents();
  expect(headings[0]).toContain("Co można stworzyć");
  expect(headings.at(-1)).toContain("Polecane artykuły");
  for (const href of [
    "/blog",
    "/wydarzenia",
    "/wyjazdy",
    "/studia",
    "/instruktorzy",
    "/warszawa/studia",
    "/krakow/studia",
    "/wroclaw/studia",
    "/studia/hatha",
    "/krakow/studia/hatha",
  ]) {
    const selector = 'a[href="' + href + '"]';
    await expect(page.locator(selector)).toHaveCount(1);
    await expect(page.locator("footer").locator(selector)).toBeVisible();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});

test("homepage cookie preferences load on demand and the blog retains its navigation", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ustawienia plików cookie" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Twoje ustawienia prywatności");
  await dialog.getByRole("button", { name: "Zapisz wybrane" }).click();
  await expect(dialog).toHaveCount(0);
  await page.locator("footer").getByRole("link", { name: "Blog", exact: true }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.getByRole("banner")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#partners-title")).toBeVisible();
  await expect(page.locator("header:visible")).toHaveCount(0);
});

test("published list and article HTML, metadata and optional content", async ({
  page,
  request,
}, testInfo) => {
  const response = await request.get("/blog");
  expect(response.status()).toBe(200);
  expect(response.headers().link).toContain('<https://joga.yoga/blog>; rel="canonical"');
  const html = await response.text();
  expect(html).toContain('href="/blog/lokalna-praktyka"');
  expect(html).toContain('href="/blog/lokalny-dlugi-artykul"');
  expect(html).toContain('href="https://joga.yoga/blog"');
  await page.goto("/blog");
  await expect(page.locator("footer").getByText("Miasta i style")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Blog");
  await expect(
    page.locator("footer").getByRole("link", { name: "Blog", exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("blog.png"), fullPage: true });
  await page
    .getByRole("link", { name: "Czytaj artykuł: Spokojna praktyka — przykład lokalny" })
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByText("Informacja medyczna", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Opublikowano", { exact: false })).toHaveCount(0);
  await expect(page.getByText("Autor przykładu lokalnego")).toHaveCount(0);

  const article = await request.get("/blog/lokalny-dlugi-artykul");
  expect(article.status()).toBe(200);
  expect(article.headers().link).toContain(
    '<https://joga.yoga/blog/lokalny-dlugi-artykul>; rel="canonical"',
  );
  const articleHtml = await article.text();
  // All these are native HTML, not merely text serialized into an RSC payload.
  expect(articleHtml).toContain("<strong>wyróżnieniem</strong>");
  expect(articleHtml).toContain("<em>kursywą</em>");
  expect(articleHtml).toContain('<ul class="list-disc');
  expect(articleHtml).toContain("<ol ");
  expect(articleHtml).toMatch(/<h3[^>]*>Dodatkowa uwaga<\/h3>/);
  expect(articleHtml.match(/<link rel="canonical"[^>]*>/g)).toEqual([
    '<link rel="canonical" href="https://joga.yoga/blog/lokalny-dlugi-artykul"/>',
  ]);
  expect(articleHtml).toContain("Przygotowanie do praktyki — przykład lokalny | joga.yoga</title>");
  await page.goto("/blog/lokalny-dlugi-artykul");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Dodatkowa uwaga" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: testInfo.outputPath("long-article.png"), fullPage: true });

  await page.goto("/blog/lokalne-faq");
  await expect(page.getByRole("heading", { name: "Informacja medyczna" })).toBeVisible();
  await expect(page.getByText("Autor przykładu lokalnego", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Czy to treść do publikacji?" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "https://www.who.int/", exact: true }),
  ).toHaveAttribute("href", "https://www.who.int/");
  await expect(page.getByText("Przykładowa pozycja bibliograficzna bez adresu URL.")).toBeVisible();
  await expect(page.getByRole("link", { name: "← Wróć do bloga" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: testInfo.outputPath("faq-article.png"), fullPage: true });
});

test("production HTTP distinguishes missing, malformed and failed upstream responses", async ({
  request,
}) => {
  for (const userAgent of ["Mozilla/5.0", "Googlebot"]) {
    for (const path of [
      "/blog/unknown-or-unpublished",
      "/blog/unknown.with-dot",
      "/blog/unknown/nested",
      "/blog/problem/missing",
    ]) {
      const missing = await request.get(path, { headers: { "User-Agent": userAgent } });
      expect(missing.status()).toBe(404);
      expect(await missing.text()).toContain("Nie znaleziono artykułu");
      expect(missing.headers()["content-type"]).toContain("text/html");
      expect(missing.headers()["cache-control"]).toBe("no-store");
      expect(missing.headers()["x-robots-tag"]).toBe("noindex");
    }
    for (const slug of ["upstream-failure", "malformed"]) {
      const failure = await request.get(`/blog/${slug}`, { headers: { "User-Agent": userAgent } });
      expect(failure.status()).toBe(503);
      expect(await failure.text()).toContain("Nie udało się wczytać bloga");
      expect(failure.headers()["retry-after"]).toBe("60");
    }
  }
  await request.post("http://127.0.0.1:4020/test-control/list-failure");
  try {
    for (const path of ["/blog", "/blog?page=2"]) {
      const unavailable = await request.get(path);
      expect(unavailable.status()).toBe(503);
      expect(unavailable.headers()["retry-after"]).toBe("60");
      expect(unavailable.headers().link).toBeUndefined();
      expect(await unavailable.text()).toContain("Nie udało się wczytać bloga");
    }
    expect((await request.get("/sitemap-articles.xml")).status()).toBe(503);
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
  } finally {
    await request.delete("http://127.0.0.1:4020/test-control/list-failure");
  }
});

test("client navigation to an unpublished article shows a real 404 document", async ({
  page,
  request,
}) => {
  await page.goto("/blog");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Blog");
  await request.post("http://127.0.0.1:4020/test-control/article-missing");
  try {
    const documentResponse = page.waitForResponse(
      (response) =>
        response.url().endsWith("/blog/lokalna-praktyka") &&
        response.request().isNavigationRequest(),
    );
    await page
      .getByRole("link", { name: "Czytaj artykuł: Spokojna praktyka — przykład lokalny" })
      .click();
    expect((await documentResponse).status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nie znaleziono artykułu");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, follow");
    await page.getByRole("link", { name: "Wróć do bloga", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Blog");
  } finally {
    await request.delete("http://127.0.0.1:4020/test-control/article-missing");
  }
});

test("legacy blog links redirect to the canonical host", async ({ request }) => {
  for (const host of ["wiedza.joga.yoga", "www.wiedza.joga.yoga"]) {
    for (const [path, target] of [
      ["/", "/blog"],
      ["/?page=1", "/blog"],
      ["/?page=02", "/blog?page=2"],
      [
        "/?q=joga+cia%C5%82a&page=1&section=praktyka&utm_source=mail",
        "/blog?q=joga+cia%C5%82a&section=praktyka&utm_source=mail",
      ],
      ["/?page=2&utm_source=mail", "/blog?page=2&utm_source=mail"],
      ["/artykuly/lokalna-praktyka", "/blog/lokalna-praktyka"],
      ["/artykuly/sankalpa-praktyka-jogi-i-zycia", "/blog/san-kalpa-praktyka-jogi-i-zycia"],
      ["/artykuly/unknown.with-dot", "/blog/unknown.with-dot"],
    ]) {
      const response = await request.get(path, { headers: { host }, maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(response.headers().location).toBe(`https://joga.yoga${target}`);
    }
  }
});

test("legacy event hosts normalize blog pagination before the general host redirect", async ({
  request,
}) => {
  for (const host of [
    "wyjazdy.yoga",
    "www.wyjazdy.yoga",
    "wydarzenia.yoga",
    "www.wydarzenia.yoga",
  ]) {
    const headers = { host };
    for (const [path, target] of [
      ["/blog", "/blog"],
      ["/blog?page=1&utm_source=mail", "/blog?utm_source=mail"],
      ["/blog?page=02", "/blog?page=2"],
      ["/blog?page=2", "/blog?page=2"],
      ["/blog/lokalna-praktyka", "/blog/lokalna-praktyka"],
      [
        "/blog/sankalpa-praktyka-jogi-i-zycia?utm_source=legacy",
        "/blog/san-kalpa-praktyka-jogi-i-zycia?utm_source=legacy",
      ],
      ["/", "/"],
      ["/retreats/nepal?utm_source=mail", "/wyjazdy/nepal?utm_source=mail"],
      ["/retreats/april-6-retreat-by-karina-krueger", "/wyjazdy/nepal"],
      ["/workshops/faq/organizers", "/wydarzenia/faq/organizers"],
      ["/retreats/partners", "/"],
    ]) {
      const response = await request.get(path, { headers, maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(response.headers().location).toBe("https://joga.yoga" + target);
    }
  }

  for (const [host, path] of [
    ["wyjazdy.yoga", "/blog"],
    ["www.wyjazdy.yoga", "/blog"],
    ["wydarzenia.yoga", "/blog"],
    ["www.wydarzenia.yoga", "/blog"],
    ["wiedza.joga.yoga", "/"],
    ["www.wiedza.joga.yoga", "/"],
  ]) {
    for (const query of ["page=x", "page=1&page=2"]) {
      const response = await request.get(path + "?" + query, {
        headers: { host },
        maxRedirects: 0,
      });
      expect(response.status()).toBe(404);
      expect(response.headers()["x-robots-tag"]).toBe("noindex");
    }
  }
});

test("legacy XML routes go directly to the primary sitemap", async ({ request }) => {
  for (const host of ["joga.yoga", "wyjazdy.yoga", "wydarzenia.yoga"]) {
    for (const section of ["retreats", "workshops", "wyjazdy", "wydarzenia"]) {
      const path = `/${section}/sitemap.xml?utm_source=test`;
      const res = await request.get(path, { headers: { host }, maxRedirects: 0 });
      expect(res.status()).toBe(308);
      expect(new URL(res.headers().location, "https://" + host).href).toBe(
        "https://joga.yoga/sitemap.xml?utm_source=test",
      );
    }
  }
  for (const host of [
    "wiedza.joga.yoga",
    "www.wiedza.joga.yoga",
    "wydarzenia.yoga",
    "wyjazdy.yoga",
  ]) {
    const response = await request.get("/sitemap.xml", { headers: { host }, maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe("https://joga.yoga/sitemap.xml");
  }
  for (const path of ["/sitemap-tag.xml", "/sitemap-index-1.xml"]) {
    const res = await request.get(path, { headers: { host: "wyjazdy.yoga" }, maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(res.headers().location).toBe("https://joga.yoga/sitemap.xml");
  }
  const xml = await request.get("/sitemap.xml", { maxRedirects: 0 });
  expect(xml.status()).toBe(200);
  expect(xml.headers()["content-type"]).toContain("application/xml");
  const root = await xml.text();
  expect(root).toContain("<sitemapindex");
  for (const group of ["static", "articles", "events", "directory"])
    expect(root).toContain("/sitemap-" + group + ".xml");
});

test("unmapped organizer profiles return 404 without a redirect to another 404", async ({
  request,
}) => {
  for (const host of ["joga.yoga", "wyjazdy.yoga", "wydarzenia.yoga"]) {
    for (const root of ["", "/workshops", "/retreats", "/wydarzenia", "/wyjazdy"]) {
      for (const profile of ["partner", "organizer"]) {
        const path = `${root}/${profile}/unmapped?utm_source=test`;
        const res = await request.get(path, { headers: { host }, maxRedirects: 0 });
        expect(res.status(), host + path).toBe(404);
        expect(res.headers().location).toBeUndefined();
      }
    }
  }
});

test("public application and Vercel aliases redirect only blog paths to joga.yoga", async ({
  request,
}) => {
  for (const host of ["app.joga.yoga", "www.app.joga.yoga", "wy-frontend.vercel.app"]) {
    for (const [path, target] of [
      ["/blog?page=01", "/blog"],
      ["/blog/lokalna-praktyka", "/blog/lokalna-praktyka"],
    ]) {
      const response = await request.get(path, { headers: { host }, maxRedirects: 0 });
      expect(response.status()).toBe(308);
      expect(response.headers().location).toBe("https://joga.yoga" + target);
    }
    const contact = await request.get("/contact", { headers: { host }, maxRedirects: 0 });
    expect(contact.status()).toBe(200);
  }
});

test("sitemap uses the HTTP collection and stable backend modification dates", async ({
  request,
}) => {
  const response = await request.get("/sitemap-articles.xml");
  expect(response.status()).toBe(200);
  const xml = await response.text();
  expect(xml).toContain("<loc>https://joga.yoga/blog</loc>");
  expect(xml).toContain("<loc>https://joga.yoga/blog/lokalna-praktyka</loc>");
  expect(xml).toContain("<loc>https://joga.yoga/blog/pagination-22</loc>");
  expect(xml).toContain("<lastmod>2026-09-01T12:00:00Z</lastmod>");
  expect(xml).not.toContain("upstream-failure");
  expect(xml).not.toContain("/blog/problem/");
});

test("sitemap reuses validated styles and rejects incomplete event data", async ({ request }) => {
  const control = "http://127.0.0.1:4020/test-control";
  const reads = async () => (await (await request.get(control + "/style-reads")).json()).styleReads;
  expect((await request.get("/sitemap-directory.xml")).status()).toBe(200);
  const before = await reads();
  expect((await request.get("/sitemap-directory.xml")).status()).toBe(200);
  expect(await reads()).toBe(before);
  await request.post(control + "/workshop-slugs-failure");
  try {
    expect((await request.get("/sitemap-events.xml")).status()).toBe(503);
  } finally {
    await request.delete(control + "/workshop-slugs-failure");
  }
  expect((await request.get("/sitemap-events.xml")).status()).toBe(200);
});

test("paginated HTML stays crawlable, canonical and bounded on both domains", async ({
  page,
  request,
}, testInfo) => {
  await request.post("http://127.0.0.1:4020/test-control/list-reads");
  const second = await request.get("/blog?page=2");
  expect(second.status()).toBe(200);
  expect(second.headers().link).toContain('<https://joga.yoga/blog?page=2>; rel="canonical"');
  const html = await second.text();
  expect(html.match(/<article\b/g)).toHaveLength(12);
  expect(html).not.toContain('href="/blog/lokalna-praktyka"');
  expect(html.match(/<link rel="canonical"[^>]*>/g)).toEqual([
    '<link rel="canonical" href="https://joga.yoga/blog?page=2"/>',
  ]);
  expect(html).toContain("strona 2 | joga.yoga</title>");
  expect(html).toMatch(/<a\b(?=[^>]*href="\/blog")(?=[^>]*rel="prev")/);
  expect(html).toMatch(/<a\b(?=[^>]*href="\/blog\?page=3")(?=[^>]*rel="next")/);
  expect(html).not.toMatch(/<meta name="robots" content="noindex/);
  expect(
    (await (await request.get("http://127.0.0.1:4020/test-control/list-reads")).json()).listReads,
  ).toBeLessThanOrEqual(1);

  await page.goto("/blog");
  await expect(page.locator("main article")).toHaveCount(12);
  await page
    .getByRole("navigation", { name: "Paginacja bloga" })
    .getByRole("link", { name: "Następna", exact: true })
    .click();
  await expect(page).toHaveURL(/\/blog\?page=2$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Blog – strona 2");
  await expect(page.locator('nav[aria-label="Paginacja bloga"] [aria-current="page"]')).toHaveCount(
    1,
  );
  await expect(page.locator('nav[aria-label="Paginacja bloga"] [aria-current="page"]')).toHaveText(
    "2",
  );
  await page.getByRole("link", { name: "Strona 3", exact: true }).click();
  await expect(page.locator("main article")).toHaveCount(1);
  await expect(page.locator('nav[aria-label="Paginacja bloga"] [aria-current="page"]')).toHaveCount(
    1,
  );
  await expect(page.locator('nav[aria-label="Paginacja bloga"] [aria-current="page"]')).toHaveText(
    "3",
  );
  await expect(page.getByRole("link", { name: "Następna", exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: testInfo.outputPath("blog-last-page.png"), fullPage: true });
});

test("rubrics render as indexable pages and scoped search can expand to the full blog", async ({
  page,
  request,
}) => {
  const rubrics = ["joga", "medytacja", "zdrowie", "rozwoj-osobisty", "filozofia", "biznes-joga"];
  const sitemap = await (await request.get("/sitemap-articles.xml")).text();
  const robots = await (await request.get("/robots.txt")).text();
  for (const slug of rubrics) {
    const response = await request.get(`/blog/${slug}`);
    expect(response.status()).toBe(200);
    expect(response.headers().link).toContain(`<https://joga.yoga/blog/${slug}>; rel="canonical"`);
    expect(response.headers()["x-robots-tag"]).toBeUndefined();
    expect(sitemap).toContain(`<loc>https://joga.yoga/blog/${slug}</loc>`);
  }
  expect(robots).not.toContain("Disallow: /blog");
  expect(sitemap).not.toContain("?q=");

  await page.goto("/blog");
  const categoryNav = page.getByRole("navigation", { name: "Rubryki bloga" });
  await expect(categoryNav.getByRole("link")).toHaveCount(rubrics.length);
  const business = categoryNav.getByRole("link", { name: "Biznes joga" });
  await expect(business).toHaveAttribute("href", "/blog/biznes-joga");
  await business.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Biznes joga");
  await expect(business).toHaveAttribute("aria-current", "page");
  await expect(page.locator("main article:visible")).toHaveCount(1);
  await expect(
    page.locator('main article:visible a[href="/blog/lokalne-faq"]').first(),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await categoryNav.getByRole("link", { name: "Medytacja" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Medytacja");
  await expect(categoryNav.getByRole("link", { name: "Medytacja" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const search = page.getByRole("searchbox", { name: "Szukaj w rubryce Medytacja" });
  await search.fill("oddech");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/blog\/medytacja\?q=oddech$/);
  await expect(page.getByRole("heading", { name: "Wyniki dla „oddech”" })).toBeVisible();
  await expect(
    page.locator("main article").getByRole("heading", { name: /Przygotowanie do praktyki/ }),
  ).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Następna", exact: true })).toHaveAttribute(
    "href",
    "/blog/medytacja?q=oddech&page=2",
  );

  const next = await request.get("/blog/medytacja?q=oddech&page=2");
  expect(next.status()).toBe(200);
  expect(next.headers()["x-robots-tag"]).toBe("noindex, follow");
  expect(next.headers().link ?? "").not.toMatch(/;\s*rel="?canonical\b/i);
  const searchHtml = await next.text();
  expect(searchHtml).toContain('name="robots" content="noindex, follow"');
  expect(searchHtml).not.toContain('<link rel="canonical"');
  expect((await request.get("/blog/medytacja?q=oddech&page=99")).status()).toBe(404);

  await page.getByRole("link", { name: "Szukaj w całym blogu" }).click();
  await expect(page).toHaveURL(/\/blog\?q=oddech$/);
  await expect(
    page.locator("main article").getByRole("heading", { name: /Przygotowanie do praktyki/ }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Czytaj artykuł: Spokojna praktyka — przykład lokalny" })
    .click();
  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("oddech");

  await page.goto("/blog/medytacja?q=nieznany-termin-testowy");
  await expect(page.getByText("Nie znaleziono artykułów pasujących do zapytania.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Szukaj w całym blogu" })).toHaveAttribute(
    "href",
    "/blog?q=nieznany-termin-testowy",
  );
  await expect(page.getByRole("link", { name: "Wyczyść wyszukiwanie" })).toHaveAttribute(
    "href",
    "/blog/medytacja",
  );
  const normalized = await request.get("/blog/medytacja?q=%20oddech%20&page=01", {
    maxRedirects: 0,
  });
  expect(normalized.status()).toBe(308);
  expect(normalized.headers().location).toMatch(/\/blog\/medytacja\?q=oddech$/);
});

test("pagination normalizes duplicate first-page URLs and excludes invalid pages", async ({
  request,
}) => {
  const path = "/blog";
  const headers = { host: "joga.yoga" };
  const first = await request.get(`${path}?page=1`, { headers, maxRedirects: 0 });
  expect(first.status()).toBe(308);
  const destination = new URL(first.headers().location, first.url());
  expect(destination.pathname).toBe(path);
  expect(destination.search).toBe("");
  for (const query of ["page=0", "page=-1", "page=1.5", "page=nope", "page=1&page=2"]) {
    expect((await request.get(`${path}?${query}`, { headers })).status()).toBe(404);
  }
  const beyondEnd = await request.get(`${path}?page=99`, { headers });
  expect(beyondEnd.status()).toBe(404);
  expect(beyondEnd.headers()["x-robots-tag"]).toBe("noindex");
  expect(beyondEnd.headers().link).toBeUndefined();
  expect(await beyondEnd.text()).toMatch(/<meta name="robots" content="noindex/);
});

test("blog validates visibility before serving versioned responses", async ({ request }) => {
  const control = "http://127.0.0.1:4020/test-control";
  const path = "/blog/pagination-15";
  await request.post(control + "/counts");
  try {
    const first = await (await request.get(path)).text();
    expect(first).toContain("Artykuł do paginacji 15");
    const second = await request.get(path);
    expect(second.status()).toBe(200);
    const counters = await (await request.get(control + "/counts")).json();
    expect(counters.versionReads).toBe(2);
    expect(counters.bodyReads).toBeLessThanOrEqual(1);
    await request.post(control + "/article-edit");
    expect(await (await request.get(path)).text()).toContain("Zmieniony tytuł");
  } finally {
    await request.delete(control + "/article-edit");
  }
});
