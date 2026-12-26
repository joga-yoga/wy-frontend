import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

const fixturePath = process.env.PRICING_NOTES_FIXTURES;
const fixture = fixturePath
  ? (JSON.parse(readFileSync(fixturePath, "utf8")) as {
      api: string;
      desktopToken: string;
      mobileToken: string;
      mojaAlmaSlug: string;
      mdk: { id: string; slug: string };
      elflex: { slug: string; studioId: string };
    })
  : undefined;

test.beforeEach(() => {
  test.skip(!fixture, "Set PRICING_NOTES_FIXTURES to the disposable local identities.");
  expect(new URL(fixture!.api).hostname).toBe("localhost");
});

test("desktop edits, reorders and saves notes with a manually created studio", async ({
  context,
  page,
}) => {
  await context.route("**/*", (route) =>
    ["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname)
      ? route.continue()
      : route.abort(),
  );
  await context.addInitScript(
    (token) => localStorage.setItem("access_token", token),
    fixture!.desktopToken,
  );
  await page.goto("/account/partner/studio/create?step=manual&setup=h526-desktop");
  const name = page.getByRole("textbox", { name: "Nazwa studia", exact: true });
  await expect(name).toBeVisible();
  const cookies = page.getByRole("button", { name: "Tylko niezbędne" });
  if (await cookies.isVisible()) await cookies.click();
  await name.fill(`Studio notatek ${Date.now()}`);
  const editor = page.locator('[data-setup-field="pricing_notes"]');
  await editor.getByRole("button", { name: "Uwagi do ceny", exact: true }).click();
  const input = editor.getByPlaceholder("np. Pierwsze zajęcia gratis");
  await input.press("Enter");
  await expect(editor.getByRole("listitem")).toHaveCount(0);
  await input.fill("Pierwsze zajęcia gratis");
  await input.press("Enter");
  await input.fill("Zapisy w recepcji");
  await input.press("Enter");
  await input.fill("Usuń tę uwagę");
  await input.press("Enter");
  await input.press("Tab");
  await expect(editor.getByRole("button", { name: "Dodaj uwagę" })).toBeFocused();
  await editor.getByRole("button", { name: "Zapisy w recepcji" }).click();
  await editor.getByRole("textbox", { name: "Edytuj uwagę 2" }).fill("Rezerwacje w recepcji");
  await editor.getByRole("textbox", { name: "Edytuj uwagę 2" }).press("Enter");
  await editor.getByRole("button", { name: "Usuń uwagę 3" }).click();
  const rows = editor.getByRole("listitem");
  const handle = editor.getByRole("button", { name: /^Przenieś uwagę 1/ });
  await handle.scrollIntoViewIfNeeded();
  const from = (await handle.boundingBox())!;
  const to = (await rows.nth(1).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(rows).toHaveText(["Rezerwacje w recepcji", "Pierwsze zajęcia gratis"]);
  await editor.getByRole("button", { name: "Zwiń uwagi do ceny" }).click();
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/[0-9a-f-]+\/edit$/);
  const id = page.url().split("/").at(-2);
  const stored = await context.request.get(`${fixture!.api}/studios/${id}`, {
    headers: { Authorization: `Bearer ${fixture!.desktopToken}` },
  });
  expect((await stored.json()).pricing_notes).toBe(
    "Rezerwacje w recepcji\nPierwsze zajęcia gratis",
  );
});

test("mobile claim keeps the order through mock SMS and supports deliberate clearing", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    await context.route("**/*", (route) =>
      ["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname)
        ? route.continue()
        : route.abort(),
    );
    await context.addInitScript(
      (token) => localStorage.setItem("access_token", token),
      fixture!.mobileToken,
    );
    const page = await context.newPage();
    await page.goto(`/studio/${fixture!.mdk.slug}`);
    const pricing = page.locator("#pricing-section");
    await expect(pricing.getByRole("heading", { name: "Uwagi do ceny" })).toBeVisible();
    await expect(pricing.getByRole("listitem")).toHaveText([
      "Składka — 50 zł",
      "Dopłata za basen — 10 zł",
    ]);
    await page.goto(`/studios/przejmij/${fixture!.mdk.id}`);
    const cookies = page.getByRole("button", { name: "Tylko niezbędne" });
    if (await cookies.isVisible()) await cookies.click();
    await page.getByRole("button", { name: "Sprawdź i uzupełnij profil", exact: true }).click();
    const editor = page.locator('[data-setup-field="pricing_notes"]');
    const rows = editor.getByRole("listitem");
    await expect(rows).toHaveText(["Składka — 50 zł", "Dopłata za basen — 10 zł"]);
    await editor.getByRole("button", { name: "Dopłata za basen — 10 zł" }).tap();
    const inline = editor.getByRole("textbox", { name: "Edytuj uwagę 2" });
    await inline.fill("Dopłata za basen — 10 zł na miejscu");
    await inline.press("Enter");
    const handle = editor.getByRole("button", { name: /^Przenieś uwagę 2/ });
    await handle.scrollIntoViewIfNeeded();
    const dragFrom = (await handle.boundingBox())!;
    const dragTo = (await rows.first().boundingBox())!;
    const cdp = await context.newCDPSession(page);
    const x = dragFrom.x + dragFrom.width / 2;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y: dragFrom.y + 16 }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: dragTo.y + 16 }],
    });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const expected = ["Dopłata za basen — 10 zł na miejscu", "Składka — 50 zł"];
    await expect(rows).toHaveText(expected);
    await page.getByRole("button", { name: "Zapisz", exact: true }).click();
    const phone = page.getByRole("dialog", { name: "Zweryfikuj numer telefonu" });
    await phone.getByLabel("Numer telefonu *").fill("501234568");
    await phone.getByRole("button", { name: "Wyślij kod SMS" }).click();
    await phone.getByLabel("Kod weryfikacyjny *").fill("111111");
    await phone.getByRole("button", { name: "Potwierdź kod" }).click();
    await expect(page).toHaveURL(/\/studio\/[0-9a-f-]+\/edit$/);
    const editorUrl = page.url();
    await page.goto(`/studio/${fixture!.mdk.slug}`);
    await expect(pricing.getByRole("listitem")).toHaveText(expected);
    await page.goto(editorUrl);
    await editor.getByRole("button", { name: "Usuń uwagę 1" }).click();
    await editor.getByRole("button", { name: "Usuń uwagę 1" }).click();
    const gotSave = page.waitForResponse(
      (response) =>
        response.request().method() === "PUT" &&
        response.url().includes("/studios/") &&
        response.ok(),
    );
    await page.getByRole("button", { name: "Zapisz", exact: true }).click();
    expect((await (await gotSave).json()).pricing_notes).toBe("");
    await page.reload();
    await expect(editor.getByRole("listitem")).toHaveCount(0);
    await page.goto(`/studio/${fixture!.mdk.slug}`);
    await expect(pricing).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test("public catalogue expands notes and a backfilled studio shows its saved terms", async ({
  page,
}) => {
  await page.route("**/*", (route) =>
    ["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname)
      ? route.continue()
      : route.abort(),
  );
  await page.goto(`/studio/${fixture!.mojaAlmaSlug}`);
  const pricing = page.locator("#pricing-section");
  await expect(pricing.getByRole("button", { name: /Bez karnetu i karty sportowej/ })).toHaveCount(
    1,
  );
  await expect(
    pricing.getByText("Wejście online — 40 zł — Tylko online", { exact: true }),
  ).toBeVisible();
  await expect(pricing.getByText("Wejście jednorazowe — 40 zł", { exact: true })).toHaveCount(0);
  await expect(pricing.getByRole("listitem")).toHaveCount(6);
  const cookies = page.getByRole("button", { name: "Tylko niezbędne" });
  if (await cookies.isVisible()) await cookies.click();
  await pricing.getByRole("button", { name: "Pokaż wszystkie uwagi" }).click();
  await expect(pricing.getByRole("listitem")).toHaveCount(8);
  await page.goto(`/studio/${fixture!.elflex.slug}`);
  await expect(
    pricing.getByText("Karnet poranny — 100 zł — Wyłącznie w dni robocze"),
  ).toBeVisible();
});
