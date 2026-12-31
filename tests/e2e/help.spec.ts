import { expect, test } from "@playwright/test";

const guides = [
  ["/pomoc/studio", "/studio/dodaj"],
  ["/pomoc/instruktor", "/instruktorzy"],
  ["/pomoc/solo", "/account/partner/offer"],
  ["/wydarzenia/faq/organizers", "/wydarzenia/dodaj"],
  ["/wyjazdy/faq/organizers", "/wyjazdy/dodaj"],
  ["/wydarzenia/faq/travelers", "/wydarzenia"],
  ["/wyjazdy/faq/travelers", "/wyjazdy"],
] as const;

test("help centre leads to every guide and back", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() =>
    localStorage.setItem(
      "wy.cookie_consent.v1",
      JSON.stringify({ analytics: false, marketing: false, decided: true }),
    ),
  );
  await page.goto("/pomoc");
  const main = page.getByRole("main");
  for (const [path] of guides) {
    await expect(main.locator(`a[href="${path}"]`)).toHaveCount(1);
  }
  await main.locator('a[href="/pomoc/instruktor"]').click();
  await expect(main.getByRole("heading", { level: 1 })).toContainText("profil instruktora");
  await main.getByRole("link", { name: "Pomoc", exact: true }).click();
  await expect(page).toHaveURL(/\/pomoc$/);
  expect(errors).toEqual([]);
});

const guestFilters: Record<string, RegExp> = {
  "/wydarzenia/faq/travelers": /Forma/,
  "/wyjazdy/faq/travelers": /1001–2000 zł/,
};

for (const [path, filter] of Object.entries(guestFilters)) {
  test(`${path} shows the desktop filter bar above the example`, async ({ page }) => {
    await page.goto(path);
    const images = page.getByRole("main").getByRole("img");
    await expect(images).toHaveCount(2);
    await expect(images.first()).toHaveAccessibleName(/Na komputerze/);
    await expect(images.last()).toHaveAccessibleName(filter);
  });
}

test.describe("static guides on a small phone", () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 740 } });
  for (const [path, start] of guides) {
    test(path, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      const main = page.getByRole("main");
      await expect(main.locator("h1")).toHaveCount(1);
      await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
        "href",
        "https://joga.yoga" + path,
      );
      await expect(main.locator(`a[href="${start}"]`).first()).toBeVisible();
      const items = main.locator("details");
      const schemas = await main.locator('script[type="application/ld+json"]').allTextContents();
      const faq = schemas
        .map((json) => JSON.parse(json))
        .find((item) => item["@type"] === "FAQPage");
      expect(faq.mainEntity.map((q: { name: string }) => q.name)).toEqual(
        await items.locator("summary").allInnerTexts(),
      );
      await items.nth(1).locator("summary").press("Enter");
      await expect(items.nth(1).locator("p")).toBeVisible();
      if (guestFilters[path]) {
        const steps = main.locator("ol > li");
        await expect(steps.first().getByRole("img")).toHaveAccessibleName(/na telefonie/);
        await expect(steps.nth(1).getByRole("img")).toHaveAccessibleName(guestFilters[path]);
        await expect(main.getByRole("img")).toHaveCount(2);
      }
      if (path === "/wyjazdy/faq/organizers") {
        const steps = main.locator("ol > li");
        await expect(steps.first().getByRole("img")).toHaveAccessibleName(/Utwórz stronę z linku/);
        await expect(steps.last()).toContainText(
          "Sprawdź termin, nocleg i cenę za osobę. Opublikuj stronę.",
        );
        await expect(items.first().getByRole("img")).toHaveAccessibleName(
          /Stwórz stronę wyjazdu od zera/,
        );
        await expect(main.getByRole("img")).toHaveCount(2);
      }
      if (path === "/wydarzenia/faq/organizers") {
        await expect(main.locator("h1")).toHaveText("Jak dodać wydarzenie lub kurs jogi?");
        const secondStep = main.locator("ol > li").nth(1);
        await expect(secondStep.getByRole("img")).toHaveAccessibleName(/Utwórz stronę wydarzenia/);
        await expect(items.first().getByRole("img")).toHaveAccessibleName(/Wydarzenie.*Kurs/);
        await expect(main.getByRole("img")).toHaveCount(2);
      }
      if (path === "/pomoc/solo") {
        const steps = main.getByRole("list").first().getByRole("listitem");
        await expect(steps).toHaveCount(4);
        await expect(steps.nth(0).getByRole("img")).toHaveAccessibleName(/Wybieram Solo/);
        await expect(steps.nth(2).getByRole("img")).toHaveAccessibleName(/Szablony zajęć/);
      }
      if (path === "/pomoc/instruktor") {
        const steps = main.getByRole("list").first().getByRole("listitem");
        await expect(steps).toHaveCount(4);
        await expect(steps.nth(1).getByRole("img")).toHaveAccessibleName(/Zarządzaj profilem/);
        await expect(steps.nth(2).getByRole("img")).toHaveAccessibleName(/Wyślij link/);
      }
      for (const img of await main.getByRole("img").all()) {
        await img.scrollIntoViewIfNeeded();
        await expect
          .poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
          .toBeGreaterThan(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        320,
      );
    });
  }
});
