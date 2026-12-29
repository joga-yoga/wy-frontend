import { expect, test } from "@playwright/test";

const periods = [
  ["Ferie 2027", "2027-01-18", "2027-02-28"],
  ["Wielkanoc 2027", "2027-03-28", "2027-03-29"],
  ["Majówka 2027", "2027-04-24", "2027-05-09"],
  ["Zielone Święta 2027", "2027-05-15", "2027-05-30"],
  ["Wigilia 2027", "2027-12-24", "2028-01-02"],
];

for (const [path, trigger] of [
  ["/wyjazdy", "Filtry wyjazdów"],
  ["/wydarzenia", "Filtruj wydarzenia"],
]) {
  test(`holiday filters on ${path} keep the selected dates after reopening`, async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-28T10:00:00Z"));
    await page.route("**/public/filters", (route) =>
      route.fulfill({ json: { price_min: 50, price_max: 500 } }),
    );
    await page.goto(path);
    await page.getByRole("button", { name: "Tylko niezbędne" }).click();
    const open = page.getByRole("button", { name: trigger });
    const modal = page.getByRole("dialog", { name: "Filtr", exact: true });
    const apply = modal.getByRole("button", { name: "Pokaż wyniki" });
    await open.click();
    for (const [name, from, to] of periods) {
      const preset = modal.getByRole("button", { name, exact: true });
      await preset.click();
      for (const day of [from, to]) {
        await expect(
          modal.locator(`[data-day="${day}"][aria-selected="true"]:not([data-outside])`),
        ).toBeVisible();
      }
      await apply.click();
      await expect(page).toHaveURL(
        ({ searchParams }) =>
          searchParams.get("start_date_from") === from && searchParams.get("start_date_to") === to,
      );
      await open.click();
      await expect(preset).toHaveAttribute("aria-pressed", "true");
    }
    await modal.getByRole("button", { name: "Dowolny termin" }).click();
    await apply.click();
    await expect(page).toHaveURL(path);
  });
}
