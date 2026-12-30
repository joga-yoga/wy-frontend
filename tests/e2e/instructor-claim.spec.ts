import { expect, type Locator, test } from "@playwright/test";

const path = "/instruktor/venues-fixture";
const api = "**/public/instructors/venues-fixture/claim";

async function expectRegistration(container: Locator, slug: string) {
  const signup = container.getByRole("link", { name: "Załóż konto" });
  await expect(signup).toBeVisible();
  const url = new URL((await signup.getAttribute("href"))!, "http://localhost");
  expect(url.pathname).toBe("/account/login");
  expect(url.searchParams.get("next")).toBe(
    `/account/partner/instructors/claim/${encodeURIComponent(slug)}`,
  );
  await expect(container.getByText(/Numer telefonu potwierdzisz przy zapisie/i)).toBeVisible();
  await expect(container.locator('a[href^="mailto:"], a[href*="wa.me"]')).toHaveCount(0);
}

test("the dialog only requests mail on a click and cannot specify a recipient", async ({
  page,
}) => {
  const calls: string[] = [];
  const profile = { name: "Anna Kowalska", masked_email: "a•••@example.com" };
  await page.route(api + "**", async (route) => {
    const req = route.request();
    calls.push(req.method() + " " + new URL(req.url()).pathname);
    expect(req.postData()).toBeFalsy();
    await route.fulfill({
      json: { ...profile, state: req.method() === "GET" ? "available" : "sent" },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path);
  await page.getByRole("button", { name: "Tylko niezbędne" }).click();
  const trigger = page.getByRole("button", { name: "Zarządzaj profilem" });
  await expect(trigger).toBeVisible();
  expect(calls).toEqual([]);
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: profile.name });
  await expect(dialog.getByText(profile.masked_email)).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(path);
  await expect(dialog.locator("input,textarea")).toHaveCount(0);
  await expectRegistration(dialog, "venues-fixture");
  expect(calls).toEqual(["GET /public/instructors/venues-fixture/claim"]);
  await dialog.getByRole("button", { name: "Wyślij link" }).click();
  await expect(dialog.getByText(/Sprawdź pocztę/)).toContainText(profile.masked_email);
  await expectRegistration(dialog, "venues-fixture");
  await expect(dialog.getByRole("button", { name: "Wyślij link" })).toHaveCount(0);
  expect(calls.filter((s) => s.startsWith("POST"))).toEqual([
    "POST /public/instructors/venues-fixture/claim/request",
  ]);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.goto("/instruktor/hero-fixture");
  await expect(page.getByRole("button", { name: /Napisz do:/ })).toBeVisible();
  await expect(trigger).toHaveCount(0);
});

test("profiles without email offer registration, including on old contact URLs", async ({
  page,
}) => {
  await page.route("**/public/instructors/*/claim", (route) =>
    route.fulfill({ json: { name: "Anna Łąka", state: "manual" } }),
  );
  await page.goto(path);
  await page.getByRole("button", { name: "Tylko niezbędne" }).click();
  await page.getByRole("button", { name: "Zarządzaj profilem" }).click();
  const dialog = page.getByRole("dialog", { name: "Anna Łąka" });
  await expectRegistration(dialog, "venues-fixture");
  await expect(dialog.locator("input,textarea")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Wyślij link" })).toHaveCount(0);
  await dialog.getByRole("link", { name: "Załóż konto" }).click();
  await expect(page.getByRole("heading", { name: "Dostęp do profilu nauczyciela" })).toBeVisible();
  expect(new URL(page.url()).searchParams.get("next")).toBe(
    "/account/partner/instructors/claim/venues-fixture",
  );

  const slug = "anna-łąka";
  await page.goto(`/contact?instructor=${encodeURIComponent(slug)}&code=ignored`);
  await expectRegistration(page.getByRole("main").filter({ hasText: "Anna Łąka" }).last(), slug);
  expect(decodeURIComponent(new URL(page.url()).pathname)).toBe(`/instruktor/${slug}/przejmij`);
  await expect(page.locator("input[type=email], textarea")).toHaveCount(0);
});

test("the email link returns to the same profile after login without sending a second message", async ({
  page,
}) => {
  const next = path + "/przejmij?code=example-ticket";
  const requests: string[] = [];
  await page.route(api + "**", async (route) => {
    requests.push(route.request().method());
    await route.abort();
  });
  await page.goto(next);
  await page.waitForURL((url) => url.pathname === "/account/login");
  expect(new URL(page.url()).searchParams.get("next")).toBe(next);
  expect(requests).toEqual([]);
});

for (const verified of [false, true]) {
  test(
    verified
      ? "save directly with a verified partner number"
      : "edit first, then verify at save without losing the draft",
    async ({ page }) => {
      if (!verified) await page.setViewportSize({ width: 320, height: 740 });
      await page.addInitScript(() => localStorage.setItem("access_token", "e30.e30.fixture"));
      const partner = { id: "partner", user_id: "teacher", phone_verified: verified };
      await page.route("**/me", (r) =>
        r.fulfill({ json: { id: "teacher", email: "other@example.com", partner } }),
      );
      await page.route("**/partner/me", (r) => r.fulfill({ json: partner }));
      await page.route("**/partner/capabilities", (r) =>
        r.fulfill({
          json: {
            managed_studios: [],
            teaching_studios: [],
            has_instructor_profile: false,
            landing_tab: "rezerwacje",
          },
        }),
      );
      await page.route(api, (r) => r.fulfill({ json: { state: "manual", name: "Anna Kowalska" } }));
      const saves: unknown[] = [];
      let sent = 0;
      await page.route(api + "/save", (r) => {
        saves.push(r.request().postDataJSON());
        return partner.phone_verified
          ? r.fulfill({ json: { state: "owner", instructor_id: "teacher", name: "Anna Kowalska" } })
          : r.fulfill({ status: 403, json: { detail: { code: "phone_verification_required" } } });
      });
      await page.route("**/partner/send-verification-code", (r) => {
        sent++;
        return r.fulfill({ json: {} });
      });
      await page.route("**/partner", (r) => {
        partner.phone_verified = r.request().postDataJSON().verification_code === "123456";
        return r.fulfill({ json: partner });
      });
      await page.route("**/instructors/teacher", (r) =>
        r.fulfill({
          json: {
            id: "teacher",
            name: "Anna Kowalska",
            is_claimed: true,
            is_published: true,
            yoga_styles: [],
            social_links: [],
          },
        }),
      );
      await page.goto(path);
      await page.getByRole("button", { name: "Tylko niezbędne" }).click();
      await page.getByRole("button", { name: "Zarządzaj profilem" }).click();
      await page.getByRole("dialog").getByRole("link", { name: "Edytuj profil" }).click();
      await expect(page.getByLabel("Imię i nazwisko *")).toHaveValue("Anna Kowalska");
      const description = page.getByLabel("Pełny opis");
      const draft = "Prowadzę zajęcia jogi w Gdańsku.";
      await description.fill(draft);
      const phone = page.getByLabel("Numer telefonu *");
      await expect(phone).toHaveCount(0);
      expect(saves).toEqual([]);
      const save = page.getByRole("button", { name: "Zapisz i przejmij profil" });
      await expect(save).toBeInViewport({ ratio: 1 });
      await save.click();
      if (!verified) {
        await expect(phone).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(description).toHaveValue(draft);
        await save.click();
        await phone.fill("501234567");
        await page.getByRole("button", { name: "Wyślij kod SMS" }).click();
        await page.getByLabel("Kod weryfikacyjny *").fill("123456");
        await page.getByRole("button", { name: "Potwierdź kod" }).click();
      }
      await expect(page).toHaveURL(/instructors\/teacher\/edit/);
      expect(sent).toBe(verified ? 0 : 1);
      expect(saves).toEqual(
        Array(verified ? 1 : 3).fill({
          instructor_id: "venues-fixture",
          changes: { description: draft },
        }),
      );
    },
  );
}
