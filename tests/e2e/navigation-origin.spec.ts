import { expect, test } from "@playwright/test";

const STORAGE_KEY = "detail-navigation-origin";

test.describe("detail navigation origin", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("renders the logo on cold entry", async ({ page }) => {
    await page.goto("/instruktor/hero-fixture");
    await expect(page.getByTestId("public-header-mobile-navigation")).toHaveAttribute("href", "/");
    const logo = page.getByTestId("public-header-mobile-navigation");
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAccessibleName("Strona główna");
    await expect(page.getByLabel("Wróć")).toHaveCount(0);
  });

  test("records and overwrites the origin when a detail link navigates", async ({ page }) => {
    await page.goto("/instruktor/navigation-fixture");
    await page.evaluate((key) => {
      sessionStorage.setItem(
        key,
        JSON.stringify({ target: "/wydarzenia/old-event", origin: "/wyjazdy" }),
      );
    }, STORAGE_KEY);
    await page.getByRole("button", { name: "Tylko niezbędne" }).click();
    const target = "/wydarzenia/destination-event";
    const detailLink = page.locator('a[href="/wydarzenia/destination-event"]');

    await detailLink.click();
    await page.waitForURL((url) => url.pathname === target);
    await expect(page.getByTestId("public-header-mobile-navigation")).toHaveAttribute(
      "href",
      "/instruktor/navigation-fixture",
    );
    await expect
      .poll(() =>
        page.evaluate((key) => JSON.parse(sessionStorage.getItem(key) ?? "null"), STORAGE_KEY),
      )
      .toEqual({ target, origin: "/instruktor/navigation-fixture" });
  });

  test("uses only an origin whose target exactly matches the current page", async ({ page }) => {
    await page.goto("/delete-account");
    await page.evaluate(
      ({ key }) => {
        sessionStorage.setItem(
          key,
          JSON.stringify({
            target: "/instruktor/hero-fixture",
            origin: "/wydarzenia/source-event",
          }),
        );
      },
      { key: STORAGE_KEY },
    );

    await page.goto("/instruktor/hero-fixture");
    await expect(page.getByTestId("public-header-mobile-navigation")).toHaveAttribute(
      "href",
      "/wydarzenia/source-event",
    );

    await page.reload();
    await expect(page.getByTestId("public-header-mobile-navigation")).toHaveAttribute(
      "href",
      "/wydarzenia/source-event",
    );
  });

  test("renders the logo instead of consuming a stale origin", async ({ page }) => {
    await page.goto("/delete-account");
    await page.evaluate(
      ({ key }) => {
        sessionStorage.setItem(
          key,
          JSON.stringify({ target: "/wydarzenia/event-a", origin: "/wyjazdy" }),
        );
      },
      { key: STORAGE_KEY },
    );

    await page.goto("/instruktor/hero-fixture");
    await expect(page.getByTestId("public-header-mobile-navigation")).toHaveAttribute("href", "/");
    const logo = page.getByTestId("public-header-mobile-navigation");
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAccessibleName("Strona główna");
    await expect(page.getByLabel("Wróć")).toHaveCount(0);
  });
});

test("keeps the desktop logo behavior on detail pages", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/instruktor/hero-fixture");

  await expect(page.locator("header a.hidden.md\\:flex")).toBeVisible();
  await expect(page.getByTestId("public-header-mobile-navigation")).toBeHidden();
});
