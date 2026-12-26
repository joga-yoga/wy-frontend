import { expect, type Page, test } from "@playwright/test";

const edit = "Sprawdź i uzupełnij profil";

async function guest(page: Page, statuses: number[] = [200]) {
  const writes: { path: string; body: unknown }[] = [];
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) return route.abort();
    if (!["8000", "8010"].includes(url.port)) return route.continue();
    if (req.method() === "POST") {
      writes.push({ path: url.pathname, body: req.postDataJSON() });
      if (url.pathname !== "/studio-setup/drafts") return route.abort();
      const status = statuses.shift() ?? 500;
      return route.fulfill({ status, json: status === 200 ? { public_token: "same-branch" } : {} });
    }
    return route.fulfill({ status: url.pathname === "/me" ? 401 : 200, json: {} });
  });
  return writes;
}

async function cookies(page: Page) {
  const accept = page.getByRole("button", { name: "Tylko niezbędne" });
  if (await accept.isVisible()) await accept.click();
}

for (const width of [375, 1280]) {
  for (const published of [false, true]) {
    const id = published ? "branch-north" : "branch-south";
    test(`directory ${id} opens one exact draft without a modal at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      const writes = await guest(page);
      await page.goto(published ? "/studio/brzoza-north" : "/gdansk/studia");
      const action = page.getByRole("link", { name: /Zarządzaj profilem/ });
      await expect(action).toHaveAttribute("href", "/studia/przejmij/" + id);
      if (!published) await expect(action).toHaveAccessibleName(/Studio Brzoza.*Leśna 2/);
      expect(
        await action.evaluate(
          (el) =>
            !el.closest("button") &&
            !el.parentElement?.closest("a") &&
            !el.querySelector("a, button"),
        ),
      ).toBe(true);
      await cookies(page);
      await action.click();
      await expect(page.getByRole("heading", { name: "Studio Brzoza" })).toBeVisible();
      await expect(
        page.getByText(published ? "Leśna 1 · Gdańsk" : "Leśna 2 · Gdańsk", { exact: true }),
      ).toBeVisible();
      await expect(page.getByText(/Po zalogowaniu wrócisz/)).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Potrzebujesz pomocy?", exact: true }),
      ).toHaveAttribute("href", "/contact");
      await expect(page).toHaveURL("/studia/przejmij/" + id);
      // A crawler fetches the destination directly. Soft navigation can retain
      // the previous listing's metadata in the shared layout during streaming.
      const response = await page.request.get(page.url(), {
        headers: { "User-Agent": "Googlebot" },
      });
      expect(response.status()).toBe(200);
      const html = await response.text();
      const directives = await page.evaluate((source) => {
        const document = new DOMParser().parseFromString(source, "text/html");
        return Array.from(
          document.querySelectorAll<HTMLMetaElement>('meta[name="robots"]'),
          (tag) => tag.content.split(/,\s*/),
        );
      }, html);
      expect(directives).toEqual([["noindex", "nofollow"]]);
      await expect(
        page.getByText(/Przed publikacją profilu trzeba będzie potwierdzić numer telefonu/),
      ).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Zobacz przykładowy profil studia" }),
      ).toHaveAttribute("href", "https://joga.yoga/studio/zrodlo");
      await expect(
        page
          .locator("section")
          .filter({ has: page.getByRole("heading", { name: "Studio Brzoza" }) })
          .getByRole("link", { name: "Regulamin" }),
      ).toHaveAttribute("href", "/terms");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.getByText(/Sam podgląd|Na stronie studia/)).toHaveCount(0);
      const button = page.getByRole("button", { name: edit });
      await expect(button).toBeInViewport();
      await expect(button).toBeEnabled();
      expect(writes).toEqual([]);
      await button.evaluate((element) => {
        if (element instanceof HTMLButtonElement) {
          element.click();
          element.click();
        }
      });
      await expect(page).toHaveURL(/\/account\/login\?next=/);
      expect(new URL(page.url()).searchParams.get("next")).toBe(
        "/account/partner/studio/create?draft=same-branch",
      );
      expect(writes).toEqual([{ path: "/studio-setup/drafts", body: { kind: "directory", id } }]);
    });
  }
}

test("legacy entry retries a transient failure and keeps a missing branch unavailable", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const writes = await guest(page, [503, 404]);
  await page.goto("/studios/przejmij/branch-south");
  await expect(page.getByRole("button", { name: edit })).toBeEnabled();
  await cookies(page);
  await page.getByRole("button", { name: edit }).click();
  await page.getByRole("button", { name: "Spróbuj ponownie" }).click();
  await expect(page.getByText(/Nie możemy otworzyć/)).toBeVisible();
  await expect(page.getByRole("button", { name: edit })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Znajdź właściwe/ })).toHaveAttribute(
    "href",
    "/studio/dodaj",
  );
  expect(writes).toEqual(
    Array(2).fill({
      path: "/studio-setup/drafts",
      body: { kind: "directory", id: "branch-south" },
    }),
  );
  await page.goto("/studia/usun-dane/branch-south");
  await expect(page.getByRole("heading", { name: "Poproś o usunięcie danych" })).toBeVisible();
  expect(writes).toHaveLength(2);
  expect(errors.filter((e) => /hydration/i.test(e))).toEqual([]);
});

test("missing and already managed branches provide help without a write fallback", async ({
  page,
}) => {
  const writes = await guest(page, [409]);
  await page.goto("/studia/przejmij/unknown-branch");
  await expect(
    page.getByRole("heading", { name: "Nie udało się znaleźć tego studia" }),
  ).toBeVisible();
  expect(writes).toEqual([]);
  await page.goto("/studia/przejmij/branch-north");
  await expect(page.getByRole("button", { name: edit })).toBeEnabled();
  await cookies(page);
  await page.getByRole("button", { name: edit }).click();
  await expect(page.getByText(/Nie możemy otworzyć/)).toBeVisible();
  await page
    .locator("section")
    .filter({ hasText: "Nie możemy otworzyć" })
    .getByRole("link", { name: "Potrzebujesz pomocy?", exact: true })
    .click();
  await expect(page).toHaveURL(/\/contact$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/studia\/przejmij\/branch-north$/);
  expect(writes).toEqual([
    { path: "/studio-setup/drafts", body: { kind: "directory", id: "branch-north" } },
  ]);
});
