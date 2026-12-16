import { expect, test } from "@playwright/test";

const draft = {
  retreats: { start_date: "2021-04-03", end_date: "2021-04-05", food_description: "Śniadania" },
  workshops: {
    is_online: true,
    occurrences: [3, 5].map((day) => ({
      start_time: `2021-04-0${day}T08:30:00Z`,
      end_time: `2021-04-0${day}T10:00:00Z`,
    })),
    program: [{ description: "Oddech" }, { description: "Ruch" }],
  },
  courses: { training_hours: 40, enrollment_closes: "2021-04-01" },
};

for (const kind of ["retreats", "workshops", "courses"] as const) {
  for (const mode of ["prompt", "url", "manual"] as const) {
    test(`${kind} ${mode} opens the selected editor`, async ({ page }) => {
      const partner = { id: "partner", phone_verified: true };
      const token = `e30.${Buffer.from(JSON.stringify({ sub: "member" })).toString("base64url")}.test`;
      await page.addInitScript((value) => localStorage.setItem("access_token", value), token);

      const calls: string[] = [];
      let saved: Record<string, unknown> | undefined;
      const source =
        mode === "prompt" ? "Joga https://example.com" : "https://example.com/?a=1&b=2";
      await page.route("**/*", async (route) => {
        const request = route.request();
        if (!["xhr", "fetch"].includes(request.resourceType()) || request.headers().rsc) {
          return route.continue();
        }
        const path = new URL(request.url()).pathname;
        if (path === "/me") {
          return route.fulfill({ json: { id: "member", email: "member@example.com", partner } });
        }
        if (path === "/partner/me") return route.fulfill({ json: partner });
        if (path === "/partner/capabilities") {
          return route.fulfill({
            json: { managed_studios: [], teaching_studios: [], landing_tab: "rezerwacje" },
          });
        }
        if (path.includes("inbox") || path.includes("notifications")) {
          return route.fulfill({ json: { items: [], unread_count: 0 } });
        }
        if (path.includes("/generate/")) {
          calls.push(path);
          expect(request.postData()).toContain(`name="${mode}"`);
          expect(request.postData()).toContain(source);
          return route.fulfill({
            json: {
              title: "Joga",
              description: "Spokojny ruch",
              price: 99.5,
              currency: "EUR",
              ...draft[kind],
            },
          });
        }
        if (path === `/${kind}` && request.method() === "POST") {
          saved = request.postDataJSON();
          return route.fulfill({ json: { ...saved, id: "offer" } });
        }
        if (path === `/${kind}/offer`) return route.fulfill({ json: { ...saved, id: "offer" } });
        return route.fulfill({ json: [] });
      });

      await page.goto(`/account/partner/${kind}/create`);
      const card = mode === "prompt" ? "PROMPT" : mode === "url" ? "LINK" : "RĘCZNIE";
      await page
        .locator(".bg-card")
        .filter({ hasText: card })
        .getByRole("button", { name: "Wybierz" })
        .click();
      const title = page.locator("#title");
      if (mode === "manual") {
        await expect(title).toHaveValue("");
        await title.fill("Ręcznie");
        expect(calls).toEqual([]);
        expect(saved).toBeUndefined();
        return;
      }
      await page.locator(`#event-${mode}`).fill(source);
      await page.getByRole("button", { name: /Generuj dane/ }).click();
      await expect(title).toHaveValue("Joga");
      expect(calls).toEqual([`/${kind}/generate/${mode}`]);
      expect(saved).toBeUndefined();
      await title.fill("Po zmianie");
      await page
        .getByRole("button", {
          name: kind === "courses" ? /^Zapisz$/ : /^Utwórz (wyjazd|wydarzenie)$/,
        })
        .click();
      await page.waitForURL(`**/${kind}/offer/edit`);
      expect(saved).toMatchObject({
        title: "Po zmianie",
        price: 99.5,
        currency: "EUR",
        is_public: false,
      });
      await page.reload();
      await expect(title).toHaveValue("Po zmianie");
      await expect(page.locator("#description")).toHaveValue("Spokojny ruch");
      if (kind === "courses") {
        expect(saved).toMatchObject({
          training_hours: 40,
          program: [],
          modules: [],
          enrollment_closes: "2021-04-01",
        });
        await expect(page.locator("#training_hours")).toHaveValue("40");
      } else if (kind === "workshops") {
        expect(saved?.occurrences).toMatchObject(draft.workshops.occurrences);
        await expect(page.locator("input[type=time]")).toHaveCount(4);
      } else {
        expect(saved).toMatchObject(draft.retreats);
        await expect(page.locator("#food_description")).toHaveValue("Śniadania");
      }
    });
  }
}
