import { expect, type Locator, type Page, test } from "@playwright/test";

const mobileWidths = [320, 360, 390, 430];

async function expectText(locator: Locator, size = 16, line = 24) {
  await expect(locator).toBeVisible();
  await expect(locator).toHaveCSS("font-size", `${size}px`);
  await expect(locator).toHaveCSS("line-height", `${line}px`);
  const fits = await locator.evaluate((element) => {
    // Hind Siliguri glyphs extend beyond the line box. Check line centres for hidden rows.
    const box = element.getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(element);
    return (
      element.scrollWidth <= element.clientWidth + 1 &&
      Array.from(text.getClientRects()).every((rect) => {
        const middle = rect.top + rect.height / 2;
        return middle >= box.top && middle <= box.bottom;
      })
    );
  });
  expect(fits, `Clipped text in ${locator}`).toBe(true);
}

async function expectPageFits(page: Page) {
  const size = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(size.content).toBeLessThanOrEqual(size.viewport + 1);
}

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "wy.cookie_consent.v1",
      JSON.stringify({ analytics: false, marketing: false }),
    );
  });
});

test("instructor introductions fit below the portrait and keep long names visible", async ({
  page,
}) => {
  await page.goto("/instruktor/reading-example");
  const name = page.getByTestId("instructor-hero-name");
  const bio = page.getByTestId("instructor-hero-short-bio");
  await expect(bio).toBeVisible();
  await expect(bio).toContainText("po długiej przerwie");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [...mobileWidths, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const card = (await page.getByTestId("instructor-hero-card").boundingBox())!;
    const portrait = (await page.getByTestId("instructor-hero-avatar").boundingBox())!;
    const intro = (await bio.boundingBox())!;
    expect(intro.y + intro.height).toBeLessThanOrEqual(card.y + card.height);
    if (width < 768) {
      await expectText(name, 24, 30);
      await expectText(bio);
      expect(intro.y).toBeGreaterThanOrEqual(portrait.y + portrait.height);
      expect(intro.width).toBeGreaterThan(card.width * 0.8);
    }
    await expectPageFits(page);
  }
  await page.goto("/instruktorzy");
  for (const width of mobileWidths) {
    await page.setViewportSize({ width, height: 844 });
    await expectText(page.getByText(/^Prowadzę zajęcia jogi dla początkujących/));
    await expectPageFits(page);
  }
});

test("course cards leave space for the title and description", async ({ page }) => {
  await page.goto("/wydarzenia");
  const card = page.locator('a[href="/kursy/reading-example"]');
  for (const width of mobileWidths) {
    await page.setViewportSize({ width, height: 844 });
    await expectText(card.getByRole("heading"), 22, 30);
    await expectText(card.getByText(/^Poznaj podstawy/));
    await expect(card.getByText("6h", { exact: true })).toHaveCSS("font-size", "14px");
    await expectPageFits(page);
  }
});

test("course modules distinguish headings, reading text and hours", async ({ page }) => {
  await page.goto("/kursy/reading-example");
  for (const width of mobileWidths) {
    await page.setViewportSize({ width, height: 844 });
    await expectText(page.getByRole("heading", { name: "Program kursu" }), 22, 30);
    await expectText(page.getByRole("heading", { name: "Oddech i ruch" }), 18, 24);
    await expectText(page.getByText(/^Nauczysz się łączyć/));
    await expectText(page.getByText("Poranna praktyka na świeżym powietrzu"));
    await expectText(
      page.getByText(/^Prowadzę zajęcia jogi dla początkujących/).filter({ visible: true }),
    );
    await expect(page.getByText("6h", { exact: true })).toHaveCSS("font-size", "14px");
    await expectPageFits(page);
  }
});

for (const section of ["wyjazdy", "wydarzenia", "zajecia"]) {
  test(`${section} use the same scale for highlights, price details and cancellation`, async ({
    page,
  }) => {
    await page.goto(`/${section}/reading-example`);
    await expect(page.locator('meta[name="viewport"]')).not.toHaveAttribute(
      "content",
      /maximum-scale=1(?:,|$)|user-scalable=no/,
    );
    for (const width of mobileWidths) {
      await page.setViewportSize({ width, height: 844 });
      await expectText(page.getByRole("heading", { level: 1 }), 24, 30);
      await expectText(page.getByRole("heading", { name: "Najważniejsze atrakcje" }), 22, 30);
      await expectText(page.getByRole("heading", { name: "W cenie", exact: true }), 18, 24);
      await expectText(page.getByText(/^Poznaj podstawy/));
      for (const item of [
        "Wspólny spacer",
        "Udział we wszystkich",
        "Dojazd, nocleg",
        "Indywidualna konsultacja",
      ]) {
        await expectText(page.getByRole("listitem").filter({ hasText: item }));
      }
      const policyId =
        section === "wydarzenia" ? "cancellation-policy" : "cancellation-policy-mobile";
      await expectText(page.locator("#" + policyId + " p"));
      await expectPageFits(page);
    }
  });
}

test("workshop payment and cancellation use the same reading layout", async ({ page }) => {
  await page.goto("/wydarzenia/payment-example");
  const info = page.getByRole("region", { name: "Warto wiedzieć" });
  const policy = page.getByRole("region", { name: "Zasady rezygnacji" });
  const terms = info.getByText(/Zadatek wynosi/);
  for (const width of mobileWidths) {
    await page.setViewportSize({ width, height: 844 });
    await expectText(info.getByRole("heading"), 22, 30);
    await expectText(policy.getByRole("heading"), 22, 30);
    await expectText(terms);
    await expectText(policy.locator("p"));
    await expectPageFits(page);
  }
  await page.setViewportSize({ width: 320, height: 844 });
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await expectText(terms, 32, 48);
  await expectText(policy.locator("p"), 32, 48);
  await expectPageFits(page);
});

test("payment details wrap at narrow widths and enlarged text sizes", async ({ page }) => {
  await page.goto("/wyjazdy/payment-example");
  const section = page.getByRole("region", { name: "Płatność", exact: true });
  const link = page.getByRole("link", { name: "Zadatek", exact: true });
  for (const width of mobileWidths) {
    await page.setViewportSize({ width, height: 844 });
    await expectText(link);
    await expectText(section.getByRole("heading"), 22, 30);
    await expectText(section.getByText("Pozostałą kwotę wpłać do 15 lutego."));
    await expectPageFits(page);
  }
  await page.setViewportSize({ width: 320, height: 844 });
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await expectText(section.getByText("Pozostałą kwotę wpłać do 15 lutego."), 32, 48);
  await expectPageFits(page);
});

test("the two footer layouts share the same link spacing without overlapping targets", async ({
  page,
}) => {
  const steps: number[] = [];
  for (const path of ["/", "/wyjazdy/reading-example"]) {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByText("Katalog", { exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const study = footer.getByRole("link", { name: "Studia jogi", exact: true });
    const teach = footer.getByRole("link", { name: "Instruktorzy jogi", exact: true });
    const a = (await study.boundingBox())!;
    const b = (await teach.boundingBox())!;
    steps.push(b.y - a.y);
    await expect(study).toHaveCSS("font-size", "16px");
    for (const width of mobileWidths) {
      await page.setViewportSize({ width, height: 844 });
      const overlaps = await footer.locator("ul").evaluateAll((lists) =>
        lists.some((list) => {
          const links = Array.from(list.querySelectorAll("a"), (a) => a.getBoundingClientRect());
          return links.some((link, i) => i > 0 && links[i - 1].bottom > link.top + 0.5);
        }),
      );
      expect(overlaps).toBe(false);
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
  expect(steps[0]).toBe(steps[1]);
  expect(steps[0]).toBeCloseTo(31);
});

test("increasing the root font to 200% reflows descriptions without losing content", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  for (const [path, text] of [
    ["/instruktor/reading-example", /^Prowadzę zajęcia jogi dla początkujących/],
    ["/kursy/reading-example", /^Nauczysz się łączyć/],
    ["/wyjazdy/reading-example", /^Indywidualna konsultacja/],
  ] as const) {
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% !important }" });
    await expectText(page.getByText(text), 32, 48);
    await expectPageFits(page);
  }
});

test("a longer instructor profile can still be opened after increasing text size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/instruktor/reading-example");
  const about = page.getByRole("region", { name: "O mnie", exact: true });
  const bio = about.locator("p").first();
  const more = about.getByRole("button", { name: "Czytaj dalej" });
  await expect(bio).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expectText(bio);
  await expect(more).toBeHidden();
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  await more.tap({ timeout: 5000 });
  await expect(more).toBeHidden();
  await expectText(bio, 32, 48);
  await expectPageFits(page);
});

test("calculator cost details remain readable on narrow screens", async ({ page }) => {
  await page.goto("/cennik");
  const plan = page.getByTestId("result-flex");
  for (const width of mobileWidths) {
    await page.setViewportSize({ width, height: 844 });
    await expectText(plan.getByText("Prowizja od nowych klientów z joga.yoga"));
    await expectText(plan.getByText("Dodatkowe zapisy"));
    await expectPageFits(page);
  }
});

test("studio and catalogue actions stay on the screen with large text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  for (const [path, name] of [
    ["/studio/popup-fixture", "Zobacz cały grafik"],
    ["/wydarzenia", "Szukaj wydarzeń"],
    ["/wyjazdy", "Filtry wyjazdów"],
  ] as const) {
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% !important }" });
    const action = page.getByRole(path.startsWith("/studio") ? "link" : "button", {
      name,
      exact: true,
    });
    await expect(action).toBeVisible();
    const bounds = (await action.boundingBox())!;
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
    await expectPageFits(page);
  }
});

test("the informational course summary stays legible at 200% without an action bar", async ({
  page,
}) => {
  await page.goto("/kursy/directory-example");
  await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  const summary = page.getByRole("region", { name: "Najważniejsze informacje" });
  await expectText(summary.getByText(/Ogłoszenie ma charakter informacyjny/), 32, 48);
  await expect(page.locator("[data-toast-anchor]")).toHaveCount(0);
  expect(await summary.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await expectPageFits(page);
});

test("offer introductions and reading text share a scale across all three pages", async ({
  page,
}) => {
  for (const section of ["kursy", "wyjazdy", "wydarzenia"]) {
    await page.goto("/" + section + "/directory-example");
    const intro = page.getByText(/^Poznaj podstawy/);
    const notes = page.getByText(/^Zabierz wygodny/);
    for (const width of [390, 1024, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      const desktop = width >= 1024;
      await expectText(intro, desktop ? 20 : 16, desktop ? 30 : 24);
      await expectText(notes, desktop ? 18 : 16, desktop ? 27 : 24);
      await expect(intro).toHaveCSS("color", "rgb(34, 34, 34)");
      await expect(notes).toHaveCSS("color", "rgb(34, 34, 34)");
      if (desktop)
        await expect(page.getByRole("region", { name: "Najważniejsze informacje" })).toHaveCSS(
          "width",
          "400px",
        );
      await expectPageFits(page);
    }
  }
});
