import { expect, test } from "@playwright/test";

test.describe("studio CTA landing", () => {
  test("uses the static dodaj route and renders real studio cards", async ({ page }) => {
    const response = await page.goto("/studio/dodaj");
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: "Czy Twoje studio jest już w katalogu?" }),
    ).toBeVisible();
    const examples = page.getByRole("region", { name: "Studia jogi w katalogu" });
    await expect(examples.getByRole("link")).toHaveCount(3);
    await expect(examples.getByRole("heading", { name: "Studio Światło" })).toBeVisible();
  });

  for (const width of [320, 375, 402, 1440]) {
    test(`has no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 850 });
      await page.goto("/studio/dodaj");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      );
      expect(overflow).toBe(false);
    });
  }

  test("discovers both stores and selects a draft with the keyboard", async ({ page }) => {
    await page.route("**/studio-setup/search**", (route) =>
      route.fulfill({
        json: [
          {
            kind: "studio",
            id: "studio-1",
            name: "Studio Światło",
            city: "Warszawa",
            address: "Długa 1",
            action: "edit",
          },
          {
            kind: "directory",
            id: "branch-north",
            name: "Studio Światło",
            city: "Gdańsk",
            address: "Leśna 1",
            action: "claim",
          },
          {
            kind: "studio",
            id: "studio-3",
            name: "Dom Jogi",
            city: "Gdańsk",
            address: "Leśna 3",
            action: "managed",
          },
        ],
      }),
    );
    const selected: unknown[] = [];
    await page.route("**/studio-setup/drafts", (route) => {
      selected.push(route.request().postDataJSON());
      return route.fulfill({ json: { public_token: "selected-directory" } });
    });
    await page.setViewportSize({ width: 402, height: 850 });
    await page.goto("/studio/dodaj");
    const discovery = page
      .getByRole("region", { name: "Czy Twoje studio jest już w katalogu?" })
      .filter({ visible: true });
    await discovery.getByRole("textbox", { name: "Nazwa studia" }).fill("Studio");
    await expect(discovery.getByText("Warszawa · Długa 1")).toBeVisible();
    await expect(discovery.getByText("Gdańsk · Leśna 1")).toBeVisible();
    await expect(discovery.getByRole("link", { name: "skontaktuj się z nami" })).toHaveAttribute(
      "href",
      "/contact",
    );
    await expect(discovery.getByRole("link", { name: "Edytuj dane studia" })).toHaveAttribute(
      "href",
      "/account/partner/studio/studio-1/edit",
    );
    await expect(discovery.getByRole("link", { name: "Wpisz dane ręcznie" })).toHaveCount(0);
    await expect(discovery.getByRole("link", { name: "Korzystam z Fitssey" })).toBeVisible();
    await discovery.getByRole("link", { name: "To moje studio" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/studia\/przejmij\/branch-north$/);
    expect(selected).toEqual([]);
    const cookies = page.getByRole("button", { name: "Tylko niezbędne" });
    if (await cookies.isVisible()) await cookies.click();
    await page.getByRole("button", { name: "Sprawdź i uzupełnij profil" }).click();
    await expect.poll(() => selected).toEqual([{ kind: "directory", id: "branch-north" }]);
    await expect(page).toHaveURL(/draft(?:=|%3D)selected-directory/);
  });

  test("loaded desktop results keep the full discovery card and import accessible", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.route("**/studio-setup/search**", (route) =>
      route.fulfill({
        json: Array.from({ length: 10 }, (_, index) => ({
          kind: "directory",
          id: `source-${index}`,
          name: `Studio ${index}`,
          city: "Warszawa",
          address: "Długa 1",
          action: "claim",
        })),
      }),
    );
    await page.goto("/studio/dodaj");
    const cookies = page.getByRole("button", { name: "Tylko niezbędne", exact: true });
    if (await cookies.isVisible()) await cookies.click();
    const discovery = page
      .getByRole("region", { name: "Czy Twoje studio jest już w katalogu?" })
      .filter({ visible: true });
    await discovery.getByRole("textbox", { name: "Nazwa studia" }).fill("Studio");
    await expect(discovery.getByRole("link", { name: "To moje studio" })).toHaveCount(10);
    const bounds = await discovery.evaluate((element) => ({
      cardBottom: element.getBoundingClientRect().bottom,
      heroBottom: element.closest("main > section")!.getBoundingClientRect().bottom,
    }));
    expect(bounds.cardBottom).toBeLessThanOrEqual(bounds.heroBottom);
    await expect(discovery.getByRole("link", { name: "Wpisz dane ręcznie" })).toHaveCount(0);
    await discovery.getByRole("link", { name: "Korzystam z Fitssey" }).click({ trial: true });
  });

  test("retries the same address and only allows manual creation on a successful empty result", async ({
    page,
  }) => {
    const queries: string[] = [];
    await page.route("**/studio-setup/search**", (route) => {
      queries.push(new URL(route.request().url()).searchParams.get("q")!);
      return queries.length === 1
        ? route.fulfill({ status: 503, json: {} })
        : route.fulfill({ json: [] });
    });
    await page.goto("/studio/dodaj?from=offer");
    const cookies = page.getByRole("button", { name: "Tylko niezbędne" });
    if (await cookies.isVisible()) await cookies.click();
    const input = page.getByRole("textbox", { name: "Nazwa studia" });
    const manual = page.getByRole("link", { name: "Wpisz dane ręcznie" });
    await input.fill("  ab ");
    await page.waitForTimeout(350);
    expect(queries).toEqual([]);
    await expect(manual).toHaveCount(0);
    await input.fill(" Leśna 1 ");
    await expect(
      page.getByText("Nie udało się sprawdzić katalogu. Spróbuj ponownie."),
    ).toBeVisible();
    await expect(manual).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Korzystam z Fitssey" })).toHaveAttribute(
      "href",
      "/account/partner/studio/import/fitssey?name=Le%C5%9Bna+1&from=offer",
    );
    await page.getByRole("button", { name: "Spróbuj ponownie", exact: true }).click();
    await expect(manual).toHaveAttribute(
      "href",
      "/account/partner/studio/create?step=manual&name=Le%C5%9Bna+1&from=offer",
    );
    expect(queries).toEqual(["Leśna 1", "Leśna 1"]);
    await input.fill("ab");
    await expect(manual).toHaveCount(0);
  });

  test("legacy preview still has no live schedule links", async ({ page }) => {
    await page.goto("/studio/dodaj/preview/studio-preview-fixture");
    await expect(page.getByRole("heading", { name: "Studio Światło" })).toBeVisible();
    await expect(page.getByRole("link", { name: /grafik/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Załóż konto i zarządzaj studiem" })).toBeVisible();
  });
});
