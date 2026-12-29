import { expect, test } from "@playwright/test";

const path = "/instruktor/venues-fixture";
const api = "**/public/instructors/venues-fixture/claim";

test("the public action asks before emailing and never offers a second claim on an owned profile", async ({
  page,
}) => {
  const calls: string[] = [];
  const profile = { name: "Anna Kowalska", masked_email: "a•••@e•••.com" };
  await page.route(api + "**", async (route) => {
    const req = route.request();
    calls.push(req.method() + " " + new URL(req.url()).pathname);
    await route.fulfill({
      json: { ...profile, state: req.method() === "GET" ? "available" : "sent" },
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path);
  await page.getByRole("button", { name: "Tylko niezbędne" }).click();
  const link = page.getByRole("link", { name: "Zarządzaj profilem" });
  await link.click();
  await expect(page.getByText(profile.masked_email)).toBeVisible();
  expect(calls).toEqual(["GET /public/instructors/venues-fixture/claim"]);
  await page.getByRole("button", { name: "Wyślij link" }).click();
  await expect(page.getByText(/Sprawdź pocztę/)).toBeVisible();
  expect(calls.filter((s) => s.startsWith("POST"))).toEqual([
    "POST /public/instructors/venues-fixture/claim/request",
  ]);
  await page.goto("/instruktor/hero-fixture");
  await expect(page.getByRole("button", { name: /Napisz do:/ })).toBeVisible();
  await expect(link).toHaveCount(0);
});

test("a missing address opens a manual request with just the Polish profile URL", async ({
  page,
}) => {
  const slug = "anna-łąka";
  await page.route("**/public/instructors/*/claim", (route) =>
    route.fulfill({ json: { name: "Anna Łąka", state: "manual" } }),
  );
  await page.goto(`/instruktor/${encodeURIComponent(slug)}/przejmij`);
  await page.getByRole("button", { name: "Tylko niezbędne" }).click();
  await expect(page.getByRole("button", { name: "Wyślij link" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Wyślij prośbę" })).toBeDisabled();
  await expect(page.locator("textarea[name=message]")).toHaveValue(
    /https:\/\/joga\.yoga\/instruktor\/anna-łąka$/,
  );
  await expect(page.locator('input[type="tel"]')).toHaveCount(0);
});
