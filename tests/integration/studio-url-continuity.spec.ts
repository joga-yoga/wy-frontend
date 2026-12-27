import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

const fixturesFile = process.env.STUDIO_URL_FIXTURES;
const fixture = fixturesFile
  ? (JSON.parse(readFileSync(fixturesFile, "utf8")) as {
      api: string;
      token: string;
      suffix: string;
      direct: { id: string; slug: string; longitude: number };
      draft: { id: string; slug: string; longitude: number };
      legacy: { id: string; slug: string };
      managed: { id: string; slug: string };
      editor: { id: string; slug: string };
      manual?: { id: string; slug: string; address: string };
    })
  : undefined;
const site = "https://joga.yoga";

test.beforeEach(async ({ context }) => {
  test.skip(!fixture, "Set STUDIO_URL_FIXTURES to the disposable H-531 identities.");
  expect(new URL(fixture!.api).hostname).toBe("localhost");
  await context.route("**/*", (route) =>
    ["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname)
      ? route.continue()
      : route.abort(),
  );
});

for (const kind of ["direct", "draft"] as const) {
  test(`warm city and sitemap keep the same canonical after a ${kind} claim`, async ({
    page,
    request,
  }) => {
    const { api, token } = fixture!;
    const record = fixture![kind];
    const path = `/studio/${record.slug}`;
    const headers = { Authorization: `Bearer ${token}` };
    async function verify(name: string) {
      expect((await page.goto(path, { waitUntil: "domcontentloaded" }))?.status()).toBe(200);
      await expect(page.getByRole("heading", { name, exact: true }).first()).toBeVisible();
      await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", site + path);
      await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
      await expect(
        page
          .getByText("Praktyka jogi z lokalną grupą.", { exact: true })
          .filter({ visible: true })
          .first(),
      ).toBeVisible();
      await expect(
        page.getByText("Dopłata za matę — 5 zł", { exact: true }).filter({ visible: true }).first(),
      ).toBeVisible();
      await expect(page.getByRole("link", { name: "+48121234567" })).toHaveAttribute(
        "href",
        "tel:+48121234567",
      );
      await expect(page.locator('a[href="/krakow/studia"]').first()).toBeVisible();
      const mapsLink = page.getByRole("link", { name: "Nawiguj w Google Maps" });
      await expect(mapsLink).toBeVisible();
      await expect(page.locator("#location-section .leaflet-container").first()).toBeVisible();
      const structured = (
        await page.locator('script[type="application/ld+json"]').allTextContents()
      ).join(" ");
      expect(structured).toContain(name);
      expect(structured).toContain(site + path);
      expect(structured).toContain("50.062");
      expect(structured).toContain(String(record.longitude));
      const city = await request.get("/krakow/studia");
      expect(city.status()).toBe(200);
      const html = await city.text();
      expect(html).toContain(name);
      expect(html).toContain(`href="${path}"`);
      const xml = await (await request.get("/sitemap-directory.xml")).text();
      expect(xml.split(`<loc>${site}${path}</loc>`)).toHaveLength(2);
    }
    const original = kind === "direct" ? "Joga bez pośpiechu" : "Joga w drugim studiu";
    await verify(original);
    let managedId: string;
    if (kind === "direct") {
      const result = await request.post(`${api}/directory/listings/${record.id}/claim`, {
        headers,
      });
      expect(result.ok(), await result.text()).toBe(true);
      managedId = (await result.json()).studio_id;
      const repeat = await request.post(`${api}/directory/listings/${record.id}/claim`, {
        headers,
      });
      expect((await repeat.json()).studio_id).toBe(managedId);
    } else {
      const draft = await request.post(`${api}/studio-setup/drafts`, {
        data: { kind: "directory", id: record.id },
      });
      const snapshot = await draft.json();
      expect(snapshot.source_slug_locked).toBe(true);
      const operation = {
        headers,
        data: {
          operation_key: crypto.randomUUID(),
          draft_token: snapshot.public_token,
          profile: snapshot.profile,
        },
      };
      const result = await request.post(`${api}/studio-setup/save`, operation);
      expect(result.ok(), await result.text()).toBe(true);
      managedId = (await result.json()).id;
      const repeat = await request.post(`${api}/studio-setup/save`, operation);
      expect((await repeat.json()).id).toBe(managedId);
    }
    const profile = await request.put(`${api}/studios/${managedId}`, {
      headers,
      data: { name: `${original} po przejęciu` },
    });
    expect(profile.ok()).toBe(true);
    expect((await profile.json()).published_slug).toBe(record.slug);
    await verify(`${original} po przejęciu`);
    const publicResponse = await request.get(`${api}/public/studios/${record.slug}`);
    const managed = await publicResponse.json();
    expect(managed.location).toMatchObject({
      city: "Kraków",
      latitude: 50.062,
      longitude: record.longitude,
    });
    expect(managed.social_links).toEqual(
      expect.arrayContaining([expect.objectContaining({ url: "https://example.com/joga" })]),
    );
    const hidden = await request.put(`${api}/studios/${managedId}`, {
      headers,
      data: { is_listed: false, pricing_notes: "" },
    });
    expect(hidden.ok(), await hidden.text()).toBe(true);
    expect((await page.reload({ waitUntil: "domcontentloaded" }))?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
    await expect(page.getByText("Dopłata za matę — 5 zł", { exact: true })).toHaveCount(0);
    expect(await (await request.get("/krakow/studia")).text()).not.toContain(`href="${path}"`);
    expect(await (await request.get("/sitemap-directory.xml")).text()).not.toContain(
      `<loc>${site}${path}</loc>`,
    );
  });
}

test("late attachment returns one real redirect including its schedule", async ({
  request,
  page,
}) => {
  const { api, token, legacy, managed } = fixture!;
  const oldPath = `/studio/${legacy.slug}`;
  expect((await request.get(oldPath)).status()).toBe(200);
  expect(await (await request.get("/krakow/studia")).text()).toContain(`href="${oldPath}"`);
  expect(await (await request.get("/sitemap-directory.xml")).text()).toContain(site + oldPath);
  const response = await request.post(`${api}/studio-setup/save`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      studio_id: managed.id,
      operation_key: crypto.randomUUID(),
      identity: { kind: "directory", id: legacy.id },
      profile: { name: "Joga z widokiem" },
    },
  });
  expect(response.ok(), await response.text()).toBe(true);

  // The previous frontend goes straight to these APIs without probing for an alias.
  const legacyProfile = await request.get(`${api}/public/studios/${legacy.slug}`, {
    maxRedirects: 0,
  });
  expect(legacyProfile.status()).toBe(200);
  expect(await legacyProfile.json()).toMatchObject({ id: managed.id, slug: managed.slug });
  const legacyClasses = await request.get(`${api}/public/studios/${legacy.slug}/class-templates`);
  expect(legacyClasses.status()).toBe(200);

  for (const suffix of ["", "/grafik?week=2027-01-04", "/zajecia"]) {
    const result = await request.get(oldPath + suffix, { maxRedirects: 0 });
    expect(result.status()).toBe(308);
    const location = new URL(result.headers().location, result.url());
    expect(location.pathname + location.search).toBe(`/studio/${managed.slug}${suffix}`);
    expect((await request.get(location.href, { maxRedirects: 0 })).status()).toBe(200);
  }
  expect((await request.get(oldPath + "/zajecia/missing", { maxRedirects: 0 })).status()).toBe(404);
  await page.goto(oldPath);
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    `${site}/studio/${managed.slug}`,
  );
  const city = await (await request.get("/krakow/studia")).text();
  expect(city).not.toContain(`href="${oldPath}"`);
  expect(city).toContain(`href="/studio/${managed.slug}"`);
  const xml = await (await request.get("/sitemap-directory.xml")).text();
  expect(xml).not.toContain(`<loc>${site}${oldPath}</loc>`);
  expect(xml.split(`<loc>${site}/studio/${managed.slug}</loc>`)).toHaveLength(2);
});

test("studio editor and API protect the published slug through hide and republish", async ({
  context,
  page,
  request,
}) => {
  const { api, token, editor } = fixture!;
  const headers = { Authorization: `Bearer ${token}` };
  const path = `/account/partner/studio/${editor.id}/edit`;
  await context.addInitScript(
    (accessToken) => localStorage.setItem("access_token", accessToken),
    token,
  );
  await page.goto(path);
  const slug = page.locator("#slug");
  await expect(slug).toBeEditable();
  const published = `${editor.slug}-edited`;
  await slug.fill(published);
  const save = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" && response.url() === `${api}/studios/${editor.id}`,
  );
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  expect((await (await save).json()).slug).toBe(published);
  await expect(page.getByText("Zmiany zapisane.", { exact: true })).toBeVisible();
  const publication = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" && response.url() === `${api}/studios/${editor.id}`,
  );
  await page.getByRole("button", { name: "Opublikuj studio", exact: true }).click();
  expect((await (await publication).json()).published_slug).toBe(published);
  await expect(slug).toHaveAttribute("readonly", "");
  await expect(page.getByRole("button", { name: "Skopiuj adres URL studia" })).toBeEnabled();
  const studioApi = `${api}/studios/${editor.id}`;
  const hidden = await request.put(studioApi, {
    headers,
    data: { is_listed: false, name: "Zmiana nazwy H531" },
  });
  expect((await hidden.json()).slug).toBe(published);
  await page.reload();
  await expect(slug).toHaveAttribute("readonly", "");
  const denied = await request.put(studioApi, { headers, data: { slug: "hidden-replacement" } });
  expect(denied.status()).toBe(409);
  const republished = await request.put(studioApi, {
    headers,
    data: { slug: published, is_listed: true },
  });
  expect((await republished.json()).published_slug).toBe(published);
});

test("choosing an existing directory match locks its published slug and retains edits", async ({
  context,
  page,
  request,
}) => {
  const { api, token, manual } = fixture!;
  test.skip(!manual, "Needs a separate published directory fixture for the manual form.");
  await context.addInitScript((value) => localStorage.setItem("access_token", value), token);
  await page.goto(`/account/partner/studio/create?step=manual&setup=${crypto.randomUUID()}`);
  await page.locator("#name").fill("Joga z ręcznym wyborem");
  await page.locator('input[name="address"]').fill(manual!.address);
  await page.locator("#description").fill("Opis wpisany przed wybraniem studia.");
  await page
    .getByRole("region", { name: "Czy to Twoje studio?" })
    .getByText(manual!.address)
    .locator("..")
    .getByRole("button", { name: "To moje studio", exact: true })
    .click();
  await expect(page.locator("#slug")).toHaveValue(manual!.slug);
  await expect(page.locator("#slug")).toHaveAttribute("readonly", "");
  await expect(page.locator("#description")).toHaveValue("Opis wpisany przed wybraniem studia.");
  const save = page.waitForResponse(
    (response) =>
      response.url() === `${api}/studio-setup/save` && response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  expect((await save).status()).toBe(200);
  const published = await request.get(`${api}/public/studios/${manual!.slug}`);
  expect(await published.json()).toMatchObject({
    slug: manual!.slug,
    is_listed: true,
    description: "Opis wpisany przed wybraniem studia.",
  });
});
