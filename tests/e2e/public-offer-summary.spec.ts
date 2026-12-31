import { expect, test } from "@playwright/test";

const ask = "Zapytaj o miejsce";
const info = "Najważniejsze informacje";
const studio = "Studio Światło";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "wy.cookie_consent.v1",
      JSON.stringify({ analytics: false, marketing: false }),
    );
  });
});

for (const section of ["kursy", "wyjazdy", "wydarzenia"]) {
  test(section + " keep the partner summary for an informational listing", async ({ page }) => {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      let style;
      for (const variant of ["organizer", "directory"]) {
        await page.goto("/" + section + "/" + variant + "-example");
        const summary = page.getByRole("region", { name: info });
        await expect(summary).toBeVisible();
        await expect(summary.getByRole("link", { name: /Parkowa 8.*Warszawa/ })).toHaveAttribute(
          "href",
          "#map",
        );
        for (const address of [
          summary.getByRole("link", { name: /Parkowa 8/ }),
          page.locator("#map"),
        ]) {
          const code = address.getByText("01-044", { exact: true });
          await expect(code).toHaveCSS("white-space", "nowrap");
          expect(await code.evaluate((element) => element.getClientRects().length)).toBe(1);
        }
        await expect(summary).toContainText(
          section === "wydarzenia" ? "20 lutego 2027 10:00 – 12:00" : "20 lutego – 6 marca 2027",
        );
        await expect(summary).toContainText(/120(\.00)? zł/);
        const deposit = summary.getByText(/^Zadatek /);
        const hasDetails = section === "kursy";
        await expect(summary.getByRole("link", { name: "Zadatek" })).toHaveCount(
          hasDetails ? 1 : 0,
        );
        await expect(page.locator("#payment")).toHaveCount(hasDetails ? 1 : 0);
        if (section === "wydarzenia") {
          await expect(deposit).toHaveCount(0);
        } else {
          await expect(deposit).toHaveText(section === "kursy" ? "Zadatek 40 zł" : "Zadatek 30 zł");
          const price = deposit.locator("..").getByText(/^120 zł/);
          const amount = (await price.boundingBox())!;
          const advance = (await deposit.boundingBox())!;
          expect(advance.x).toBeCloseTo(amount.x, 0);
          expect(advance.y).toBeGreaterThanOrEqual(amount.y + amount.height - 1);
        }
        if (section === "wydarzenia") {
          const title = "Cele i intencje";
          await expect(page.getByRole("heading", { name: title })).toHaveCount(1);
          await expect(summary.getByRole("heading", { name: title })).toBeVisible();
          const goals = summary.getByRole("list").filter({ hasText: "Rozluźnisz barki" });
          await expect(goals).toHaveCSS("list-style-type", "disc");
          await expect(goals.getByRole("listitem")).toHaveText([
            "Rozluźnisz barki",
            "Poznasz ćwiczenia oddechowe",
          ]);
          await expect(page.getByText("Rozluźnisz barki", { exact: true })).toHaveCount(1);
        }
        const metrics = await summary.evaluate((element) => {
          const css = getComputedStyle(element);
          return [css.borderRadius, css.boxShadow, css.padding, css.gap];
        });
        expect(metrics[1]).not.toBe("none");
        if (variant === "organizer") {
          style = metrics;
          await expect(summary.getByRole("link", { name: studio })).toBeVisible();
          await expect(page.getByRole("button", { name: ask })).toBeVisible();
        } else {
          expect(metrics).toEqual(style);
          await expect(summary.getByRole("link", { name: "Studio Brzoza" })).toHaveAttribute(
            "href",
            "/studio/brzoza-north",
          );
          await expect(summary).toContainText("Ogłoszenie ma charakter informacyjny");
          await expect(page.getByRole("button", { name: ask })).toHaveCount(0);
          await expect(page.locator("[data-toast-anchor]")).toHaveCount(0);
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        ).toBeLessThanOrEqual(1);
      }
    }
  });

  test(section + " presents the deposit in the correct place on both layouts", async ({ page }) => {
    for (const width of [390, 1366]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/" + section + "/payment-example");
      const summary = page.getByRole("region", { name: info });
      const link = summary.getByRole("link", { name: "Zadatek", exact: true });
      const payment = page.getByRole("region", {
        name: section === "wydarzenia" ? "Warto wiedzieć" : "Płatność",
        exact: true,
      });
      if (section === "wydarzenia") {
        await expect(link).toHaveCount(0);
        await expect(summary).not.toContainText(/zadatek|30 zł/i);
        await page.locator("footer").scrollIntoViewIfNeeded();
        await expect(page.getByRole("heading", { name: "Płatność", exact: true })).toHaveCount(0);
        await expect(page.locator("#payment, #cancellation-policy-mobile")).toHaveCount(0);
        await expect(payment).not.toContainText(/Cena całkowita|120 zł/);
        await expect(payment).toContainText("Zabierz wygodny strój i matę.");
        await expect(payment).toContainText("Zadatek wynosi 30 zł.");
        const policy = page.getByRole("region", { name: "Zasady rezygnacji" });
        await expect(page.locator("aside #cancellation-policy")).toHaveCount(0);
        await expect(policy).toHaveCSS("border-radius", "0px");
        await expect(policy).toHaveCSS("border-top-width", "0px");
        const infoBox = (await payment.boundingBox())!;
        const policyBox = (await policy.boundingBox())!;
        expect(policyBox.x).toBeCloseTo(infoBox.x, 0);
        expect(policyBox.width).toBeCloseTo(infoBox.width, 0);
        expect(policyBox.y).toBeGreaterThan(infoBox.y + infoBox.height);
        const fixed = page.locator("[data-toast-anchor]");
        await expect(fixed).toBeInViewport();
        await expect(fixed).not.toContainText(/zadatek|30 zł/i);
      } else {
        await expect(link).toHaveAttribute("href", "#payment");
        await expect(link).toHaveCSS("text-decoration-line", "underline");
        await link.click();
        await expect(page).toHaveURL(/#payment$/);
        await expect(payment.getByRole("heading")).toBeInViewport({ ratio: 1 });
        await expect(payment.locator("dd")).toHaveText(["120 zł", "30 zł", "90 zł"]);
      }
      await expect(payment).toContainText("gotówką na miejscu lub przelewem");
      await expect(payment).toContainText("Pozostałą kwotę wpłać do 15 lutego.");
      await expect(page.locator("[data-toast-anchor] a")).toHaveCount(0);
    }
  });

  test(section + " makes the terms below the date reachable on both layouts", async ({ page }) => {
    for (const width of [390, 1366]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/" + section + "/directory-example");
      const summary = page.getByRole("region", { name: info });
      const date = summary.getByText(
        section === "wydarzenia" ? "20 lutego 2027" : "20 lutego – 6 marca 2027",
        { exact: true },
      );
      await expect(date).toHaveCSS("font-size", width === 390 ? "22px" : "24px");
      if (section === "wydarzenia") {
        const time = summary.getByText("10:00 – 12:00", { exact: true });
        await expect(time).toBeVisible();
        const d = await date.boundingBox();
        expect((await time.boundingBox())!.y).toBeGreaterThanOrEqual(d!.y + d!.height - 1);
      }
      await summary.getByRole("button", { name: "Zasady rezygnacji" }).click();
      await expect(page.getByRole("heading", { name: "Zasady rezygnacji" })).toBeInViewport();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
  });

  test(
    section + " keep inquiries disabled with a saved draft, on incomplete data and when scrolling",
    async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 720 });
      const inquiries: string[] = [];
      page.on("request", (req) => {
        if (req.method() === "POST" && req.url().includes("/inquiries")) inquiries.push(req.url());
      });
      await page.addInitScript(() => {
        sessionStorage.setItem(
          "event-question:01b9b8b2-45a1-418f-99b7-bbd5da21278a",
          "Przykładowe pytanie",
        );
      });
      for (const variant of ["directory", "reading", "contact"]) {
        await page.goto("/" + section + "/" + variant + "-example");
        const summary = page.getByRole("region", { name: info });
        await expect(summary).toBeVisible();
        await expect(summary).toContainText(
          variant === "directory"
            ? "charakter informacyjny"
            : "Rezerwacja przez joga.yoga jest niedostępna.",
        );
        await page.locator("footer").scrollIntoViewIfNeeded();
        await expect(
          page.getByRole("button", { name: /^(Zapytaj o miejsce|Kontakt)$/u, includeHidden: true }),
        ).toHaveCount(0);
        await expect(page.locator("[data-toast-anchor]")).toHaveCount(0);
        await expect(page.getByRole("dialog")).toHaveCount(0);
      }
      expect(inquiries).toEqual([]);
    },
  );
}

test("the course instructor and cancellation terms move to the sidebar on desktop", async ({
  page,
}) => {
  await page.goto("/kursy/organizer-example");
  const heading = page.getByRole("heading", { name: "Prowadzący", exact: true });
  const profile = page.getByRole("link", { name: /Małgorzata Świątkowska-Kowalczyk/ });
  const summary = page.getByRole("region", { name: info });
  const schedule = page.getByRole("heading", { name: "Harmonogram", exact: true });
  const policy = page.getByRole("heading", { name: "Zasady rezygnacji", exact: true });
  const payment = page.getByRole("heading", { name: "Płatność", exact: true });
  const important = page.getByRole("heading", { name: "Ważne informacje", exact: true });

  for (const width of [390, 1023, 1024, 1366, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(heading).toHaveCount(1);
    await expect(profile).toHaveAttribute("href", "/instruktor/reading-example");
    const title = (await heading.boundingBox())!;
    const card = (await profile.boundingBox())!;
    const highlights = (await summary.boundingBox())!;
    const timetable = (await schedule.boundingBox())!;
    await expect(policy).toHaveCount(1);
    const terms = (await policy.boundingBox())!;
    if (width >= 1024) {
      expect(title.y).toBeGreaterThan(highlights.y + highlights.height);
      expect(card.x).toBeCloseTo(highlights.x, 0);
      expect(card.width).toBeCloseTo(highlights.width, 0);
      expect(timetable.x + timetable.width).toBeLessThan(title.x);
      expect(terms.y).toBeGreaterThan(card.y + card.height);
      expect(terms.x).toBeGreaterThanOrEqual(highlights.x);
      expect(terms.x + terms.width).toBeLessThanOrEqual(highlights.x + highlights.width);
    } else {
      const intro = (await page.getByText(/^Poznaj podstawy spokojnej/).boundingBox())!;
      expect(title.y).toBeGreaterThan(intro.y + intro.height);
      expect(card.y + card.height).toBeLessThan(timetable.y);
      expect(terms.y).toBeGreaterThan((await payment.boundingBox())!.y);
      expect(terms.y + terms.height).toBeLessThan((await important.boundingBox())!.y);
    }
  }
});

test("course details and costs are present once at every breakpoint", async ({ page }) => {
  await page.goto("/kursy/organizer-example");
  for (const width of [320, 430, 1024, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    for (const label of [
      "Czego się nauczysz",
      "Program kursu",
      "Co otrzymasz",
      "Wymagania",
      "Płatność",
      "Zasady rezygnacji",
      "Ważne informacje",
    ]) {
      await expect(page.getByRole("heading", { name: label, exact: true })).toBeVisible();
    }
    await expect(
      page.getByText("Materiały do samodzielnej praktyki w domu", { exact: true }),
    ).toHaveCount(1);
    await expect(page.getByText("Możesz zapłacić w dwóch ratach.")).toBeVisible();
    await expect(page.getByText("20 lutego – 6 marca 2027", { exact: true })).toHaveCount(1);
    const summary = page.getByRole("region", { name: info });
    await expect(summary.getByText("18 lutego 2027")).toBeVisible();
    await expect(summary.getByText("12 godzin")).toBeVisible();
    await expect(summary.getByText("Stacjonarnie")).toBeVisible();
    await expect(summary.getByRole("heading", { name: "Czego się nauczysz" })).toBeVisible();
    await expect(
      summary.getByRole("listitem").filter({ hasText: "Samodzielna praktyka w domu" }),
    ).toHaveCount(1);
    await expect(page.getByText("Samodzielna praktyka w domu", { exact: true })).toHaveCount(1);
    await expect(summary.getByRole("heading", { name: "Najważniejsze atrakcje" })).toHaveCount(0);
    await expect(page.getByText(/Dojazd, nocleg i wyżywienie/)).toBeVisible();
  }
});

test("several organizers and cancelled sessions remain visible in the summary", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 790 });
  await page.goto("/wydarzenia/multiple-example");
  const summary = page.getByRole("region", { name: info });
  const slots = summary.getByRole("list", { name: "Terminy wydarzenia" });
  await expect(slots.getByText("20 lutego 2027", { exact: true })).toHaveCount(1);
  await expect(slots.getByRole("listitem").first()).toContainText("10:00 – 12:00");
  await expect(slots.getByRole("listitem").last()).toContainText("14:00 – 15:00 · Odwołane");
  await expect(summary.getByRole("link", { name: studio })).toBeVisible();
  await expect(summary).toContainText("Pracownia Oddechu");
  await expect(summary.getByRole("link", { name: "Pracownia Oddechu" })).toHaveCount(0);
});

for (const section of ["kursy", "wyjazdy", "wydarzenia"]) {
  test(
    section + " keeps one mobile question action with the price while scrolling",
    async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 720 });
      await page.goto("/" + section + "/organizer-example");
      const fixed = page.locator("[data-toast-anchor]");
      const button = fixed.getByRole("button", { name: ask });
      await expect(button).toBeInViewport();
      await expect(page.getByRole("button", { name: ask })).toHaveCount(1);
      await expect(fixed).toContainText("120 zł");
      if (section === "wydarzenia") {
        await expect(fixed).not.toContainText("zadatek");
      } else {
        await expect(fixed).toContainText(section === "kursy" ? "zadatek 40 zł" : "zadatek 30 zł");
      }
      await expect(fixed).not.toContainText(/lut|mar|10:00|Zasady rezygnacji/);
      await page.locator("footer").scrollIntoViewIfNeeded();
      await expect(button).toBeInViewport();
      await button.click();
      await expect(page.getByRole("dialog").getByRole("textbox")).toBeVisible();
    },
  );

  test(
    section + " shows the desktop price bar only away from the inline action",
    async ({ page }) => {
      await page.setViewportSize({ width: 1366, height: 900 });
      await page.goto("/" + section + "/organizer-example");
      const fixed = page.locator("[data-toast-anchor]");
      const summary = page.getByRole("region", { name: info });
      await expect(summary.getByRole("button", { name: ask })).toBeInViewport();
      await expect(fixed).toBeHidden();
      await page.locator("footer").scrollIntoViewIfNeeded();
      await expect(fixed).toBeInViewport();
      await expect(fixed).toContainText("120 zł");
      await expect(fixed).not.toContainText(/lut|mar|10:00|Zasady rezygnacji/);
      if (section === "kursy") await expect(fixed).toContainText("zadatek 40 zł");
      await fixed.getByRole("button", { name: ask }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("textbox")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await expect(fixed).toBeHidden();
    },
  );
}

test("public offers share the same summary, reading and section styles", async ({ page }) => {
  for (const width of [390, 768, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    const designs = [];
    for (const section of ["wyjazdy", "wydarzenia", "kursy"]) {
      await page.goto("/" + section + "/directory-example");
      const summary = page.getByRole("region", { name: info });
      const description = page.getByText(/^Poznaj podstawy spokojnej/);
      await expect(description).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const introduction = (await description.boundingBox())!;
      const box = (await summary.boundingBox())!;
      if (width < 1024) {
        // A single divider between two equal gutters.
        expect(introduction.y - (box.y + box.height)).toBeCloseTo(width < 768 ? 49 : 65, 0);
      } else {
        expect(introduction.y).toBeCloseTo(box.y, 0);
      }
      const highlights = summary.getByRole("heading", { level: 2 }).first();
      await expect(highlights).toHaveCSS("text-align", "center");
      await expect(page.getByRole("heading", { name: "Zasady rezygnacji" })).toHaveCSS(
        "text-align",
        "left",
      );
      const location = page.getByRole("heading", { name: "Lokalizacja", exact: true });
      await expect(location).toHaveCSS("font-size", "22px");
      const ink = "rgb(34, 34, 34)";
      const { headingColor, labelColor } = await page.evaluate(() => {
        // Resolve variables as colors so the browser uses the same notation as the rendered text.
        const sample = document.createElement("span");
        sample.style.color = "var(--gray-700)";
        sample.style.backgroundColor = "var(--gray-600)";
        document.body.append(sample);
        const { color, backgroundColor } = getComputedStyle(sample);
        sample.remove();
        return { headingColor: color, labelColor: backgroundColor };
      });
      await expect(location).toHaveCSS("color", headingColor);
      await expect(highlights).toHaveCSS("color", headingColor);
      await expect(page.getByRole("heading", { name: "W cenie", exact: true })).toHaveCSS(
        "color",
        labelColor,
      );
      await expect(summary.getByText("Cena", { exact: true })).toHaveCSS("color", labelColor);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("color", ink);
      await expect(summary.getByText(/^120 zł/)).toHaveCSS("color", ink);
      for (const item of [
        summary.getByRole("listitem").last(),
        page.getByRole("listitem").filter({ hasText: "Udział we wszystkich zajęciach" }),
      ]) {
        await expect(item).toHaveCSS("color", ink);
        expect(await item.evaluate((el) => getComputedStyle(el, "::marker").color)).toBe(
          labelColor,
        );
      }
      if (width === 390) {
        // Compare rendered lines, since 24- and 32-unit SVG viewBoxes scale differently.
        const strokes = await summary.locator("svg").evaluateAll((icons) =>
          icons.flatMap((icon) =>
            Array.from(icon.querySelectorAll<SVGGeometryElement>("path,circle,rect,line"))
              .filter((shape) => getComputedStyle(shape).stroke !== "none")
              .map(
                (shape) =>
                  parseFloat(getComputedStyle(shape).strokeWidth) * shape.getScreenCTM()!.a,
              ),
          ),
        );
        if (section !== "wyjazdy") expect(strokes.length).toBeGreaterThan(0);
        for (const stroke of strokes) expect(stroke).toBeCloseTo(2);
      }
      const styles = await summary.evaluate((element) => {
        return [element, ...element.children].map((panel) => {
          const css = getComputedStyle(panel);
          return [
            css.padding,
            css.rowGap,
            css.borderRadius,
            css.borderColor,
            css.boxShadow,
            css.color,
          ];
        });
      });
      const type = await description.evaluate((element) => {
        const css = getComputedStyle(element);
        return [css.fontFamily, css.fontSize, css.lineHeight, css.fontWeight, css.color];
      });
      designs.push({ styles, type });
    }
    expect(designs[1]).toEqual(designs[0]);
    expect(designs[2]).toEqual(designs[0]);
  }
});
