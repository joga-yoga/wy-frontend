import { expect, test } from "@playwright/test";

test.describe("instructor CTA landing", () => {
  test("renders the public landing without a header and with the main footer", async ({ page }) => {
    await page.setViewportSize({ width: 402, height: 900 });
    await page.goto("/instruktor/dodaj");

    await expect(
      page.getByRole("heading", { name: "Gdzie w tym tygodniu można z Tobą poćwiczyć?" }),
    ).toBeVisible();
    await expect(page.getByRole("banner")).toHaveCount(0);
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expect(page.getByRole("link", { name: "Kontakt" })).toBeVisible();
  });

  for (const width of [320, 390, 1440]) {
    test(`shows one illustrative profile with two venues at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/instruktor/dodaj");
      const example = page.getByRole("region", { name: "Przykład profilu" });
      await expect(example.getByText("Zobacz termin")).toBeVisible();
      await expect(example.getByText("Sprawdź zapisy w studiu")).toBeVisible();
      await expect(example.getByRole("link")).toHaveCount(0);
      await expect(
        page.getByRole("textbox", { name: "Imię i nazwisko, nazwa profilu lub link" }),
      ).toHaveAttribute("placeholder", "Np. Anna Kowalska");
      await expect(page.getByRole("link", { name: /Masz zaproszenie/ })).toHaveAttribute(
        "href",
        "/account/login?next=%2Faccount%2Fpartner%2Fmenu%3Finvitations%3D1",
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    });
  }

  test("profile sends each class to the right venue or contact", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/public/occurrences/*/detail**", (route) => {
      const { pathname, searchParams } = new URL(route.request().url());
      const id = pathname.split("/")[3];
      const checkout = new URL(page.url()).pathname === "/book/class/own";
      const own =
        id === "own" && (checkout || searchParams.get("instructor_slug") === "venues-fixture");
      const studio = id === "school" && searchParams.get("studio_id") === "studio-1";
      if (!own && !studio) return route.fulfill({ status: 404 });
      return route.fulfill({
        json: {
          id,
          template_title: own ? "Hatha na Żoliborzu" : "Joga na Pradze",
          status: "scheduled",
          is_modified: false,
          start_time: "2099-01-19T16:00:00Z",
          end_time: "2099-01-19T17:00:00Z",
          calendar_date: "2099-01-19",
          studio: {
            id: own ? "independent" : "studio-1",
            name: own ? "Moja grupa" : "Studio Światło",
            organizer_kind: own ? "solo" : "studio",
            accepts_cash: true,
            accepts_stripe: false,
            accepts_bank_transfer: false,
            passes: [],
            sport_card_acceptances: [],
            room_count: 0,
          },
        },
      });
    });
    await page.goto("/instruktor/venues-fixture");
    await page.getByRole("button", { name: "Tylko niezbędne" }).click();
    const schedule = page.locator("#schedule");
    await schedule.getByRole("button", { name: /Napisz do mnie/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page).toHaveURL("/instruktor/venues-fixture");
    await page.keyboard.press("Escape");
    await schedule.getByRole("button", { name: /Zobacz termin/ }).click();
    await expect(page).toHaveURL("/instruktor/venues-fixture?occurrence=own");
    const details = page.locator('[data-slot="drawer-popup"][data-open]');
    await expect(details).toContainText("Hatha na Żoliborzu");
    await details.getByRole("button", { name: "Zarezerwuj" }).click();
    await expect(page).toHaveURL(/\/account\/login\?next=%2Fbook%2Fclass%2Fown/);
    await page.goto("/instruktor/venues-fixture");
    await schedule.getByRole("button", { name: /Sprawdź zapisy w studiu/ }).click();
    await expect(page).toHaveURL("/studio/popup-fixture?occurrence=school");
    await expect(details).toContainText("Joga na Pradze");
  });

  test("an instructor without a schedule has no invented booking action", async ({ page }) => {
    await page.goto("/instruktor/hero-fixture");
    await expect(page.getByRole("button", { name: /Napisz do:/ })).toBeVisible();
    await expect(page.locator("#schedule")).toHaveCount(0);
  });

  test("validates an empty profile query before generation", async ({ page }) => {
    await page.setViewportSize({ width: 402, height: 900 });
    await page.goto("/instruktor/dodaj");

    await page.getByRole("button", { name: "Przygotuj szkic profilu" }).click();
    await expect(page.locator("#instructor-query-mobile-error")).toHaveText(
      "Wpisz imię i nazwisko, nazwę profilu lub link.",
    );
  });

  test("does not keep or redirect the removed create route", async ({ page }) => {
    const response = await page.goto("/create");

    expect(response?.status()).toBe(404);
    await expect(page).toHaveURL(/\/create$/);
  });

  test("canonicalizes the internal instructor route", async ({ page }) => {
    await page.goto("/instructor/dodaj");

    await expect(page).toHaveURL(/\/instruktor\/dodaj$/);
  });
});
