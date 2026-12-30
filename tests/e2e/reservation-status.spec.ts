import { expect, type Page, test } from "@playwright/test";

import type { CancellationFinance } from "../../src/app/account/bookings/CancellationSettlement";
import type { MyInquiryItem } from "../../src/app/account/types";

async function setup(page: Page) {
  const state = {
    failures: new Map<string, number>(),
    inquiries: [] as MyInquiryItem[],
    useOwnedSession: false,
    isPast: false,
    summary: {
      id: "original",
      occurrence_id: "session",
      status: "booked",
      cancelled_by_organizer: null as boolean | null,
      cancellation_finance: null as CancellationFinance | null,
      funding_type: "drop_in",
      amount_owed: 50,
      sport_card_surcharge: null as number | null,
      confirmation_pending: false as boolean | undefined,
      payment_required: false,
      payment: {
        method: "cash",
        amount: 50 as number | null,
        currency: "PLN",
        is_paid: false as boolean | null,
      } as
        | {
            method: string | null;
            amount: number | null;
            currency: string | null;
            is_paid: boolean | null;
          }
        | undefined,
    },
    detail: {
      id: "session",
      start_time: "2099-10-25T08:00:00Z",
      end_time: "2099-10-25T09:15:00Z",
      calendar_date: "2099-10-25",
      status: "scheduled",
      template_title: "Restorative Yoga",
      duration_minutes: 75,
      level: "advanced",
      style: "Restorative",
      room_name: "Biała",
      is_modified: false,
      studio: {
        id: "studio",
        name: "Studio testowe",
        organizer_kind: "studio",
        passes: [],
        sport_card_acceptances: [],
        accepts_cash: true,
        accepts_stripe: false,
        accepts_bank_transfer: false,
        room_count: 1,
      },
      viewer_booking: {
        id: "original",
        status: "booked",
        funding_type: "drop_in",
        amount_owed: 50,
        currency: "PLN",
        payment_method: "cash",
        is_paid: false as boolean | undefined,
        can_cancel: true,
      },
    },
    reads: [] as string[],
  };
  await page.addInitScript(() => {
    localStorage.setItem(
      "access_token",
      `e30.${btoa(JSON.stringify({ sub: "viewer", email: "viewer@example.com" }))}.fixture`,
    );
    document.addEventListener("DOMContentLoaded", () => {
      const style = document.createElement("style");
      style.textContent = "nextjs-portal{display:none!important}";
      document.head.append(style);
    });
  });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (!["localhost", "127.0.0.1"].includes(url.hostname)) return route.abort();
    if (!["8000", "8010", "18478"].includes(url.port)) return route.continue();
    expect(route.request().method()).toBe("GET");
    state.reads.push(url.pathname);
    const status = state.failures.get(url.pathname);
    if (status) {
      state.failures.delete(url.pathname);
      return route.fulfill({ status, json: {} });
    }
    let json: unknown = [];
    if (url.pathname === "/me") json = { id: "viewer", email: "viewer@example.com" };
    else if (url.pathname === "/bookings/original")
      json = { ...state.summary, ...(state.useOwnedSession ? { session: state.detail } : {}) };
    else if (url.pathname === "/public/occurrences/session/detail") json = state.detail;
    else if (url.pathname === "/users/me/bookings")
      json = {
        bookings: [
          {
            booking_id: "original",
            occurrence_id: "session",
            event_title: "Restorative Yoga",
            event_type: "class",
            studio_name: "Studio testowe",
            start_time: state.detail.start_time,
            status: state.summary.status,
            cancelled_by_organizer: state.summary.cancelled_by_organizer,
            funding: state.summary.funding_type,
            is_past: state.isPast,
            color: "green",
            duration_minutes: 75,
          },
        ],
        inquiries: state.inquiries,
        upcoming_count: 1,
        inquiry_count: state.inquiries.length,
      };
    return route.fulfill({ json });
  });
  return state;
}

async function open(page: Page, query = "") {
  await page.goto(`/account/bookings/original${query}`);
  await expect(page.getByRole("heading", { name: "Restorative Yoga" })).toBeVisible();
  const cookies = page.getByRole("button", { name: "Tylko niezbędne" });
  if (await cookies.isVisible()) await cookies.click();
}

const fact = (page: Page, label: string) => page.getByText(label, { exact: true }).locator("..");

test("failed booking reads can be retried, a missing booking stays distinct", async ({ page }) => {
  const state = await setup(page);
  const retry = page.getByRole("button", { name: "Spróbuj ponownie" });
  const alert = page.getByRole("alert").filter({ hasText: "Nie udało się" });
  state.failures.set("/users/me/bookings", 503);
  await page.goto("/account/bookings");
  await expect(alert).toHaveText("Nie udało się wczytać listy.");
  await expect(page.getByText("Brak rezerwacji.")).toHaveCount(0);
  const cookies = page.getByRole("button", { name: "Tylko niezbędne" });
  if (await cookies.isVisible()) await cookies.click();
  await retry.click();
  state.failures.set("/bookings/original", 503);
  await page.getByRole("button").filter({ hasText: "Restorative Yoga" }).click();
  await expect(alert).toHaveText("Nie udało się wczytać rezerwacji.");
  state.useOwnedSession = true;
  await retry.click();
  await expect(page.getByText("Rezerwacja potwierdzona")).toBeVisible();
  expect(state.reads.filter((path) => path === "/users/me/bookings")).toHaveLength(2);
  expect(state.reads.filter((path) => path === "/bookings/original")).toHaveLength(2);
  state.failures.set("/bookings/original", 404);
  await page.reload();
  await expect(page.getByText("Nie znaleźliśmy tej rezerwacji.")).toBeVisible();
  await expect(retry).toHaveCount(0);
});

test("profile counts distinguish bookings, questions and history", async ({ page }) => {
  await setup(page);
  for (const [upcoming, questions, text] of [
    [1, 2, "1 rezerwacja · 2 zapytania"],
    [5, 12, "5 rezerwacji · 12 zapytań"],
    [0, 1, "1 zapytanie"],
    [0, 0, "Brak nadchodzących rezerwacji"],
  ] as const) {
    await page.route(
      "**/users/me/bookings",
      (route) =>
        route.fulfill({
          json: {
            bookings: [{ is_past: true }],
            upcoming_count: upcoming,
            inquiry_count: questions,
          },
        }),
      { times: 1 },
    );
    await page.goto("/account");
    await expect(page.getByRole("link", { name: /Twoje rezerwacje/ })).toContainText(text);
  }
});

test("answering a question never confirms a place", async ({ page }) => {
  const { inquiries } = await setup(page);
  inquiries.push({
    id: "question",
    kind: "question",
    event_type: "retreat",
    event_title: "Joga nad morzem",
    created_at: "2026-01-01T10:00:00Z",
    status: "open",
    is_past: false,
  });
  await page.goto("/account/bookings");
  await expect(page.getByRole("heading", { name: "Zapytania" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Wyjazdy i wydarzenia" })).toHaveCount(0);
  await expect(page.getByText("Zapytanie wysłane")).toBeVisible();
  inquiries[0].status = "handled";
  await page.reload();
  await expect(page.getByText("Odpowiedziano", { exact: true })).toBeVisible();
  await expect(page.getByText(/Potwierdzone|Rezerwacja potwierdzona/i)).toHaveCount(0);
  inquiries[0].status = "open";
  inquiries[0].event_title = null;
  inquiries[0].event_type = null;
  await page.reload();
  await expect(page.getByText("Zapytanie", { exact: true })).toBeVisible();
  await expect(page.getByText("1 sty 2026")).toBeVisible();
  await expect(page.getByText("Zapytanie wysłane")).toBeVisible();
});

test("organizer cancellation remains in the account and reads the owned settlement", async ({
  page,
}) => {
  const s = await setup(page);
  s.useOwnedSession = true;
  s.summary.cancelled_by_organizer = true;
  s.summary.status = s.detail.status = "cancelled";
  s.summary.cancellation_finance = {
    state: "pass_entry_restored",
    currency: null,
    paid_amount: 0,
    settled_amount: 0,
    reserved_amount: 0,
    pass_valid_until: "2099-10-24T13:15:00Z",
    pass_expired: true,
    organizer_contact_path: "/studio/studio",
  };
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto("/account/bookings");
  const cookies = page.getByRole("button", { name: "Tylko niezbędne" });
  if (await cookies.isVisible()) await cookies.click();
  const title = "Odwołane przez organizatora";
  const upcoming = page.locator("section").filter({ hasText: "Nadchodzące zajęcia" });
  await upcoming.getByRole("button").filter({ hasText: title }).click();
  await expect(page).toHaveURL(/\/account\/bookings\/original$/);
  const session = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Restorative Yoga", exact: true }),
  });
  await expect(session.getByText(title, { exact: true })).toBeVisible();
  await expect(page.getByText("Przywrócono 1 wejście na karnet.")).toBeVisible();
  await expect(page.getByText("Pierwotna ważność karnetu: do 24 października 2099")).toBeVisible();
  await expect(page.getByRole("link", { name: /Kontakt z organizatorem/ })).toHaveAttribute(
    "href",
    "/studio/studio",
  );
  await expect(page.getByRole("button", { name: "Odwołaj rezerwację" })).toHaveCount(0);
  expect(s.reads).not.toContain("/public/occurrences/session/detail");

  s.isPast = true;
  await page.goto("/account/bookings");
  await page.locator("section").filter({ hasText: "Minione" }).getByRole("button").click();
  await expect(page).toHaveURL(/\/account\/bookings\/original$/);

  s.summary.cancellation_finance = {
    ...s.summary.cancellation_finance,
    state: "refund_status_unknown",
    currency: "PLN",
    paid_amount: 50,
    reserved_amount: 50,
    pass_valid_until: null,
    pass_expired: false,
  };
  await page.reload();
  await expect(page.getByText("Organizator sprawdza status zwrotu.")).toBeVisible();
  await expect(page.getByText(/Zwrócona kwota/)).toHaveCount(0);
  s.summary.cancellation_finance.state = "refund_settled";
  s.summary.cancellation_finance.settled_amount = 50;
  s.summary.cancellation_finance.reserved_amount = 0;
  await page.reload();
  await expect(page.getByText("Potwierdzono zwrot płatności.")).toBeVisible();
  await expect(page.getByText("Zwrócona kwota: 50,00 PLN")).toBeVisible();
});

test("cash and sports-card amounts remain separate from reservation confirmation", async ({
  page,
}, testInfo) => {
  const s = await setup(page);
  await open(page);
  await expect(page.getByText("Rezerwacja potwierdzona", { exact: true })).toBeVisible();
  await expect(fact(page, "Status płatności")).toContainText("Do zapłaty");
  await expect(fact(page, "Kwota")).toContainText("50,00 PLN");
  await page.screenshot({ path: testInfo.outputPath("cash-desktop.png"), fullPage: true });
  s.summary.funding_type = "sport_card";
  s.summary.sport_card_surcharge = 16;
  s.summary.payment!.amount = 16;
  await page.setViewportSize({ width: 320, height: 900 });
  await page.reload();
  await expect(fact(page, "Sposób opłaty")).toContainText("Karta sportowa");
  await expect(fact(page, "Kwota")).toContainText("16,00 PLN");
  await expect(fact(page, "Dopłata do karty")).toContainText("16,00 PLN");
  await expect(fact(page, "Status płatności")).toContainText("Do zapłaty");
  const badge = page.getByText("Rezerwacja potwierdzona", { exact: true });
  await expect(badge).toBeVisible();
  expect(await badge.evaluate((el) => getComputedStyle(el).whiteSpace)).toBe("normal");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("card-mobile.png"), fullPage: true });
  await page.getByRole("button", { name: "Wróć", exact: true }).click();
  await expect(page).toHaveURL(/\/account\/bookings$/);
  await page.getByRole("button").filter({ hasText: "Restorative Yoga" }).click();
  await expect(badge).toBeVisible();
  await expect(fact(page, "Kwota")).toContainText("16,00 PLN");
  expect(s.reads.filter((p) => p === "/bookings/original").length).toBeGreaterThanOrEqual(3);
  s.detail.studio.organizer_kind = "solo";
  await page.reload();
  await expect(fact(page, "Płatność")).toContainText("Płatność na miejscu");
});

test("online return-looking URL cannot confirm or pay a pending booking", async ({
  page,
}, testInfo) => {
  const s = await setup(page);
  s.summary.confirmation_pending = true;
  s.summary.payment!.method = "blik";
  // Checkout already started: payment_required is false, confirmation is still pending.
  await open(page, "?success=true&paid=true");
  await expect(page.getByText("Oczekuje na potwierdzenie", { exact: true })).toBeVisible();
  await expect(page.getByText("Rezerwacja potwierdzona", { exact: true })).toHaveCount(0);
  await expect(fact(page, "Status płatności")).toContainText("Do zapłaty");
  await page.screenshot({ path: testInfo.outputPath("pending-desktop.png"), fullPage: true });
  s.summary.confirmation_pending = false;
  s.summary.payment!.is_paid = true;
  await page.reload();
  await expect(page.getByText("Rezerwacja potwierdzona", { exact: true })).toBeVisible();
  await expect(fact(page, "Status płatności")).toContainText("Opłacona");
  s.summary.status = "cancelled";
  s.summary.payment!.is_paid = false;
  await page.reload();
  await expect(page.getByText("Odwołana", { exact: true })).toBeVisible();
  await expect(page.getByText("Status płatności", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Odwołaj rezerwację" })).toHaveCount(0);
});

test("old cancelled booking never borrows the later rebooking payment or cancellation facts", async ({
  page,
}, testInfo) => {
  const s = await setup(page);
  s.summary.status = "cancelled";
  s.summary.payment = { method: "cash", amount: 25, currency: "EUR", is_paid: false };
  s.detail.viewer_booking.id = "later-rebooking";
  s.detail.viewer_booking.amount_owed = 70;
  s.detail.viewer_booking.is_paid = true;
  await open(page);
  await expect(page.getByText("Odwołana", { exact: true })).toBeVisible();
  await expect(fact(page, "Kwota")).toContainText("25,00 EUR");
  await expect(page.getByText(/70,00/)).toHaveCount(0);
  await expect(page.getByText("Status płatności", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Odwołaj rezerwację" })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("cancelled-desktop.png"), fullPage: true });
  // An older server without the new projection also cannot leak the new booking's facts.
  s.summary.payment = undefined;
  s.summary.amount_owed = 25;
  await page.reload();
  await expect(fact(page, "Kwota")).toContainText("25,00");
  await expect(page.getByText("Status płatności", { exact: true })).toHaveCount(0);
});

test("no-show, past, unknown payment and existing pass retain truthful presentation", async ({
  page,
}) => {
  const s = await setup(page);
  s.summary.status = "no_show";
  await open(page);
  await expect(page.getByText("Nieobecność", { exact: true })).toBeVisible();
  await expect(page.getByText("Rezerwacja potwierdzona", { exact: true })).toHaveCount(0);
  s.summary.status = "booked";
  s.detail.start_time = "2020-01-01T08:00:00Z";
  await page.reload();
  await expect(page.getByText("Zakończone", { exact: true })).toBeVisible();
  s.detail.start_time = "2099-10-25T08:00:00Z";
  s.summary.funding_type = "use_pass";
  s.summary.payment = { method: null, amount: null, currency: null, is_paid: true };
  await page.reload();
  await expect(fact(page, "Sposób opłaty")).toContainText("Karnet");
  await expect(page.getByText("Kwota", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Status płatności", { exact: true })).toHaveCount(0);
  s.summary.funding_type = "unknown";
  s.summary.payment!.is_paid = null;
  await page.reload();
  await expect(page.getByText("Status płatności", { exact: true })).toHaveCount(0);
  s.summary.status = "unrecognized";
  await page.reload();
  await expect(page.getByText("Rezerwacja potwierdzona", { exact: true })).toHaveCount(0);
  s.summary.status = "booked";
  s.summary.payment = undefined;
  s.summary.confirmation_pending = undefined;
  s.detail.viewer_booking.is_paid = undefined;
  await page.reload();
  await expect(page.getByText("Status płatności", { exact: true })).toHaveCount(0);
});

for (const width of [390, 1440]) {
  test(`reservation navigation exits detail and list without looping (${width}px)`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 844 });
    await setup(page);
    await page.goto("/account");
    const cookies = page.getByRole("button", { name: "Tylko niezbędne" });
    if (await cookies.isVisible()) await cookies.click();
    await page.getByRole("link", { name: /Twoje rezerwacje/ }).click();
    await page.getByRole("button").filter({ hasText: "Restorative Yoga" }).click();
    await expect(page.getByRole("heading", { name: "Rezerwacja", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Wróć", exact: true }).click();
    await expect(page).toHaveURL(/\/account\/bookings$/);
    await page.getByRole("button", { name: "Wróć", exact: true }).click();
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByRole("heading", { name: "Profil", exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath("returned-profile.png") });
    await page.getByRole("button", { name: "Zamknij", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);

    // Browser history remains usable on the ordinary forward journey.
    await page.goto("/account");
    await page.getByRole("link", { name: /Twoje rezerwacje/ }).click();
    await page.getByRole("button").filter({ hasText: "Restorative Yoga" }).click();
    await expect(page).toHaveURL(/\/bookings\/original$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/account\/bookings$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/account$/);

    // A refreshed deep link has the same deterministic way out.
    await open(page);
    await page.reload();
    await page.getByRole("button", { name: "Wróć", exact: true }).click();
    await expect(page).toHaveURL(/\/account\/bookings$/);
    await page.getByRole("button", { name: "Wróć", exact: true }).click();
    await expect(page).toHaveURL(/\/account$/);
  });
}
