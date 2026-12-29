import { expect, test } from "@playwright/test";

test("the keyboard demo changes the studio list for bookings only and never submits", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/jak-dzialaja-zapisy");
  await page.getByRole("button", { name: "Tylko niezbędne" }).click();
  const demo = page.getByRole("main");
  const studio = demo.getByRole("region", { name: "Co widzi studio?" });
  const result = demo.getByRole("status");
  const writes: string[] = [];
  page.on("request", (request) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method())) writes.push(request.url());
  });

  await expect(studio).toContainText("7 osób na liście · 3 wolne miejsca");
  const booking = demo.getByRole("radio", { name: "Zapisy online" });
  await booking.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(demo.getByText(/Matę znajdziesz na sali/)).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(demo.getByText(/Do wtorku do godz/)).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(result).toContainText("Miejsce potwierdzone.");
  await expect(studio).toContainText("8 osób na liście · 2 wolne miejsca");
  await page.keyboard.press("Enter");
  await expect(studio).toContainText("7 osób na liście · 3 wolne miejsca");
  await expect(result).toBeEmpty();

  await booking.focus();
  await page.keyboard.press("ArrowRight");
  await expect(demo.getByRole("radio", { name: "Tylko kontakt" })).toBeChecked();
  const question = demo.getByRole("button", { name: "Zapytaj o miejsce" });
  await question.press("Enter");
  await expect(result).toContainText("Miejsce nie jest jeszcze zarezerwowane.");
  await expect(studio).toContainText("7 osób na liście");
  await page.keyboard.press("Enter");
  await expect(question).toBeVisible();
  await expect(result).toBeEmpty();
  await expect(demo.getByRole("link", { name: "Odszukaj swoją szkołę" })).toHaveAttribute(
    "href",
    "/studio/dodaj",
  );
  await expect(demo.getByRole("link", { name: "Uczę samodzielnie" })).toHaveAttribute(
    "href",
    "/instruktor/dodaj",
  );
  expect(writes).toEqual([]);
});
