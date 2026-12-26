import { expect, test } from "@playwright/test";

import { buildCookieConsent, COOKIE_CONSENT_STORAGE_KEY } from "../../src/lib/cookieConsent";

test.use({ viewport: { width: 390, height: 844 } });
test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    ([key, value]) => localStorage.setItem(key, value),
    [
      COOKIE_CONSENT_STORAGE_KEY,
      JSON.stringify(buildCookieConsent({ analytics: false, marketing: false })),
    ],
  );
});

test("week view keeps all seven dates, source and selected day", async ({ page }) => {
  const reads: string[] = [];
  await page.addInitScript(() =>
    localStorage.setItem(
      "access_token",
      "e30." + btoa(JSON.stringify({ sub: "owner", email: "owner@example.com" })) + ".fixture",
    ),
  );
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) return route.abort();
    if (!["8000", "8010"].includes(url.port)) return route.continue();
    const partner = { id: "partner", phone_verified: true };
    let json: unknown = [];
    switch (url.pathname) {
      case "/me":
        json = { id: "owner", email: "owner@example.com", partner };
        break;
      case "/partner/me":
        json = partner;
        break;
      case "/partner/capabilities":
        json = {
          business_mode: "studio",
          managed_studios: [
            { id: "studio", name: "Studio Lato" },
            { id: "two", name: "Studio Las" },
          ],
          teaching_studios: [],
          has_events: false,
          has_instructor_profile: false,
          landing_tab: "grafik",
        };
        break;
      case "/partner/reconciliation":
        json = { sessions: [], total: 0, cancellation_review_count: 0 };
        break;
      case "/class-grafik/week": {
        reads.push(url.searchParams.get("studio_id")!);
        const date = url.searchParams.get("week_start");
        json = {
          days: [
            {
              occurrences: [
                {
                  id: "session",
                  studio_id: "studio",
                  template_title: "Hatha",
                  calendar_date: date,
                  start_time: date + "T12:00:00Z",
                  end_time: date + "T13:00:00Z",
                  status: "scheduled",
                  organizer_kind: "studio",
                  capacity: 10,
                  fill_count: 1,
                  attended_count: 0,
                  unresolved_count: 0,
                },
              ],
            },
          ],
        };
      }
    }
    return route.fulfill({ json });
  });
  await page.goto("/account/partner/schedule?studio_id=studio");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  await button("Następny dzień").click();
  const day = button("Następny dzień").locator("../..").locator("span").first();
  const label = await day.innerText();
  await expect.poll(() => reads.length).toBeGreaterThan(0);
  await button("Tydzień").click();
  const dates = page.locator('section[aria-labelledby^="day-"] time');
  await expect(dates).toHaveCount(7);
  await expect(page.getByText("Brak zajęć", { exact: true })).toHaveCount(6);
  await expect(page.getByText("Hatha", { exact: true })).toBeVisible();
  const monday = await dates.first().getAttribute("datetime");
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    const emptyDays = page
      .locator('section[aria-labelledby^="day-"]')
      .filter({ hasText: "Brak zajęć" });
    const aligned = await emptyDays.evaluateAll((sections) =>
      sections.every((section) => {
        const date = section.querySelector("time")!.getBoundingClientRect();
        const note = section.querySelector("p")!.getBoundingClientRect();
        return (
          note.left > date.right &&
          note.top < date.bottom &&
          note.bottom > date.top &&
          note.right <= window.innerWidth
        );
      }),
    );
    expect(aligned, "Empty day labels aligned at " + width + "px").toBe(true);
    if (width === 390)
      await page.screenshot({ path: test.info().outputPath("week.png"), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 660 });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const add = page.getByRole("link", { name: "Dodaj zajęcia", exact: true });
  const sunday = page.getByText("Brak zajęć", { exact: true }).last();
  await expect(sunday).toBeInViewport();
  await expect
    .poll(() => sunday.evaluate((el) => el.getBoundingClientRect().bottom))
    .toBeLessThan((await add.boundingBox())!.y);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Dzień").click();
  await expect(day).toHaveText(label);
  await button("Tydzień").click();
  await button("Następny tydzień").click();
  await expect(dates.first()).not.toHaveAttribute("datetime", monday!);
  await expect(dates).toHaveCount(7);
  expect([...new Set(reads)]).toEqual(["studio"]);
  await expect(page).toHaveURL(/studio_id=studio/);
});

for (const [spots, label] of [
  [10, null],
  [4, null],
  [3, "Zostały 3 miejsca"],
  [2, "Zostały 2 miejsca"],
  [1, "Ostatnie miejsce"],
  [0, "Brak wolnych miejsc"],
] as const) {
  test("public session with " + spots + " spots left", async ({ page }) => {
    await page.route("**/public/studios/popup-fixture/class-templates", (r) =>
      r.fulfill({ json: { total: 0, items: [] } }),
    );
    await page.route("**/public/occurrences/*/detail?**", (route) =>
      route.fulfill({
        json: {
          id: "saved",
          template_title: "Hatha",
          status: "scheduled",
          start_time: "2099-11-01T12:00:00Z",
          end_time: "2099-11-01T13:00:00Z",
          calendar_date: "2099-11-01",
          studio: {
            id: "studio",
            name: "Studio Lato",
            room_count: 0,
            passes: [],
            sport_card_acceptances: [],
          },
          capacity: 10,
          spots_remaining: spots,
          free_cancellation_deadline:
            spots === 2 ? "2099-10-31T12:00:00Z" : spots === 3 ? "2020-01-01T10:00:00Z" : null,
        },
      }),
    );
    await page.goto("/studio/popup-fixture?from=test&occurrence=saved");
    const popup = page.locator('[data-slot="drawer-popup"]');
    await expect(popup).toContainText("Hatha");
    await expect(popup.getByText("Wolne miejsca", { exact: true })).toHaveCount(label ? 1 : 0);
    if (label) await expect(popup.getByText(label, { exact: true })).toBeVisible();

    const note = popup.getByText(/Bezpłatne odwołanie|Termin bezpłatnego odwołania/);
    if (!spots) {
      await expect(note).toHaveCount(0);
      await expect(popup.getByRole("button", { name: "Brak miejsc" })).toBeDisabled();
      return;
    }
    await expect(note).toHaveCount(1);
    await expect(note).toHaveText(
      spots === 2
        ? /^Bezpłatne odwołanie do /
        : spots === 3
          ? "Termin bezpłatnego odwołania już minął"
          : "Bezpłatne odwołanie w dowolnym momencie",
    );
    const book = popup.getByRole("button", { name: "Zarezerwuj" });
    await expect(book).toBeVisible();
    await expect
      .poll(async () => (await note.boundingBox())!.y)
      .toBeGreaterThan((await book.boundingBox())!.y);
    if (spots === 1)
      await page.screenshot({
        path: test.info().outputPath("last-place.png"),
        animations: "disabled",
      });
  });
}
