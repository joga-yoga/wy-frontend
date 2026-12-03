import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

const path = process.env.CATALOGUE_RELEASE_FIXTURE;
const fixture = path
  ? (JSON.parse(readFileSync(path, "utf8")) as {
      api: string;
      token: string;
      studioId: string;
      slug: string;
      notesSupported: boolean;
    })
  : undefined;

test("pricing survives API version skew and supported edits can be read back", async ({
  context,
  page,
  request,
}) => {
  test.skip(!fixture, "Needs the disposable catalogue release fixture.");
  const { api, token, studioId, slug, notesSupported } = fixture!;
  await context.route("**/*", (route) =>
    ["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname)
      ? route.continue()
      : route.abort(),
  );
  expect((await page.goto(`/studio/${slug}`))?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Cennik", exact: true })).toBeVisible();
  await expect(page.getByText(/Dopłata za matę/).first()).toBeVisible();

  await context.addInitScript((value) => localStorage.setItem("access_token", value), token);
  await page.goto(`/account/partner/studio/${studioId}/edit`);
  await expect(page.locator("#slug")).toBeVisible();
  const notes = page.locator('[data-setup-field="pricing_notes"]');
  if (!notesSupported) {
    await expect(notes).toHaveCount(0);
    return;
  }
  await expect(notes).toBeVisible();
  const newNote = "Dopłata tylko na miejscu";
  await notes.getByRole("textbox", { name: "Nowa uwaga do ceny" }).fill(newNote);
  await notes.getByRole("button", { name: "Dodaj uwagę", exact: true }).click();
  const editorApi = `${api}/studios/${studioId}`;
  const save = page.waitForResponse(
    (response) => response.url() === editorApi && response.request().method() === "PUT",
  );
  await page.getByRole("button", { name: "Zapisz", exact: true }).click();
  expect((await save).status()).toBe(200);
  const readBack = await request.get(editorApi, { headers: { Authorization: `Bearer ${token}` } });
  expect((await readBack.json()).pricing_notes).toContain(newNote);
});
