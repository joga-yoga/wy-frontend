import { expect, type Locator, test } from "@playwright/test";

const path = "/instruktor/venues-fixture";
const api = "**/public/instructors/venues-fixture/claim";

async function expectContact(container: Locator, slug: string) {
  const support = container.getByRole("link", { name: /Napisz/ });
  await expect(support).toBeVisible();
  const url = new URL((await support.getAttribute("href"))!);
  const whatsapp = Boolean(process.env.SUPPORT_WHATSAPP);
  if (whatsapp) {
    await expect(support).toHaveText("Napisz na WhatsAppie");
    expect(url.origin).toBe("https://wa.me");
  } else {
    expect(url.protocol).toBe("mailto:");
  }
  expect(
    url.searchParams
      .get(whatsapp ? "text" : "body")
      ?.split("\n")
      .at(-1),
  ).toBe(`https://joga.yoga/instruktor/${slug}`);
}

test("the dialog only requests mail on a click and cannot specify a recipient", async ({
  page,
}) => {
  const calls: string[] = [];
  const profile = { name: "Anna Kowalska", masked_email: "a•••@e•••.com" };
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
  await expectContact(dialog, "venues-fixture");
  expect(calls).toEqual(["GET /public/instructors/venues-fixture/claim"]);
  await dialog.getByRole("button", { name: "Wyślij link" }).click();
  await expect(dialog.getByText(/Sprawdź pocztę/)).toBeVisible();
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

test("manual claims have a direct support link, including on old contact URLs", async ({
  page,
}) => {
  await page.route("**/public/instructors/*/claim", (route) =>
    route.fulfill({ json: { name: "Anna Łąka", state: "manual" } }),
  );
  await page.goto(path);
  await page.getByRole("button", { name: "Tylko niezbędne" }).click();
  await page.getByRole("button", { name: "Zarządzaj profilem" }).click();
  const dialog = page.getByRole("dialog", { name: "Anna Łąka" });
  await expectContact(dialog, "venues-fixture");
  await expect(dialog.locator("input,textarea")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Wyślij link" })).toHaveCount(0);

  const slug = "anna-łąka";
  await page.goto(`/contact?instructor=${encodeURIComponent(slug)}&code=ignored`);
  await expectContact(page.getByRole("main").filter({ hasText: "Anna Łąka" }).last(), slug);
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
