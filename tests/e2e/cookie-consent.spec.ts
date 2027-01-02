import { expect, type Page, test } from "@playwright/test";

import { COOKIE_CONSENT_STORAGE_KEY } from "../../src/lib/cookieConsent";

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  serviceWorkers: "block",
});

test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await page.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
  );
});

async function expectSettings(page: Page, enabled: boolean) {
  const necessary = page.getByRole("switch", { name: "Niezbędne", exact: true });
  await expect(necessary).toBeChecked();
  await expect(necessary).toBeDisabled();
  for (const name of ["Analityczne", "Marketingowe"]) {
    const toggle = page.getByRole("switch", { name, exact: true });
    await expect(toggle).toBeEnabled();
    await expect(toggle).toBeChecked({ checked: enabled });
  }
}

test("studio search works above the undecided banner and refusal disables optional cookies", async ({
  page,
}) => {
  await page.route("**/studio-setup/search**", (route) =>
    route.fulfill({
      json: [{ kind: "directory", id: "fixture", name: "Studio Testowe", action: "claim" }],
    }),
  );
  await page.goto("/studio/dodaj");
  const banner = page.locator("[data-toast-anchor]").filter({ hasText: "Pliki cookie" });
  await expect(banner.getByRole("link", { name: "Polityka prywatności" })).toHaveAttribute(
    "href",
    "/policy",
  );
  await page.evaluate(() => document.fonts.ready);
  const search = page.getByRole("textbox", { name: "Nazwa studia lub adres" });
  await expect(search).toBeInViewport({ ratio: 1 });
  const field = (await search.boundingBox())!;
  expect(field.y + field.height).toBeLessThanOrEqual((await banner.boundingBox())!.y);
  await page.touchscreen.tap(field.x + field.width / 2, field.y + field.height / 2);
  await expect(search).toBeFocused();
  await page.keyboard.type("Studio");
  await expect(page.getByText("Studio Testowe", { exact: true })).toBeVisible();
  await expect(banner).toBeVisible();
  const claim = page.getByRole("link", { name: "To moje studio", exact: true });
  await expect(claim).toHaveAttribute("href", "/studia/przejmij/fixture");
  const button = (await claim.boundingBox())!;
  expect(button.y + button.height).toBeLessThanOrEqual((await banner.boundingBox())!.y);
  await banner.getByRole("button", { name: "Zarządzaj preferencjami" }).click();
  await expectSettings(page, true);
  await page.keyboard.press("Escape");
  await banner.getByRole("button", { name: "Tylko niezbędne" }).click();
  await page.getByRole("button", { name: "Ustawienia plików cookie" }).click();
  await expectSettings(page, false);
});

test("withdrawal persists in the same tab and after reload", async ({ page }) => {
  await page.goto("/studio/dodaj");
  const settings = page.getByRole("button", { name: "Ustawienia plików cookie" });
  const decision = () =>
    page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? "null"),
      COOKIE_CONSENT_STORAGE_KEY,
    );
  await page.getByRole("button", { name: "Zaakceptuj wszystko" }).click();
  expect(await decision()).toMatchObject({ analytics: true, marketing: true });
  await settings.click();
  await expectSettings(page, true);
  await page.getByRole("switch", { name: "Analityczne" }).click();
  await page.getByRole("switch", { name: "Marketingowe" }).click();
  await page.getByRole("button", { name: "Zapisz wybrane" }).click();
  expect(await decision()).toMatchObject({ analytics: false, marketing: false });
  await page.reload();
  await settings.click();
  await expectSettings(page, false);
});
