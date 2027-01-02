import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CourseSidebar } from "@/app/(public)/courses/[slug]/components/CourseSidebar";
import { ExpandableDescription } from "@/app/(public)/courses/[slug]/components/ExpandableDescription";
import { EventMainContent } from "@/app/(public)/retreats/[slug]/components/EventMainContent";
import { EventSidebar } from "@/app/(public)/retreats/[slug]/components/EventSidebar";
import { OfferAvailability } from "@/app/(public)/retreats/[slug]/components/OfferAvailability";
import { OfferPayment } from "@/app/(public)/retreats/[slug]/components/OfferPayment";
import type { EventDetail } from "@/app/(public)/retreats/[slug]/types";
import { formatTime } from "@/components/page-contents/instructor/components/helpers";
import { canAskOrganizer } from "@/lib/canAskOrganizer";
import { catalogueOffset, cataloguePath, nextCatalogueLink } from "@/lib/offerPagination";
import { withoutFinalPeriod } from "@/lib/offerText";
import { buildEventJsonLd, buildPageMetadata, shouldRenderOfferEvent } from "@/lib/seo";

assert.equal(formatTime("2031-02-12"), null);
assert.equal(formatTime("2031-02-12T00:00:00Z"), null);
assert.equal(formatTime("2031-07-12T14:00:00Z"), "14:00");

const description = (text: string) => renderToStaticMarkup(<ExpandableDescription text={text} />);
const sentence = "Spokojny oddech. ".repeat(16) + "Poznasz kilka pozycji. Ćwiczymy w parze.";
const fullText = sentence + " Kolejne spotkanie zaczniemy na macie przy spokojnej muzyce.";
const preview = description(fullText);
assert.match(preview, /pozycji\. Ćwiczymy w parze<\/p>/);
assert.doesNotMatch(preview, /Kolejne/);
assert.match(preview, /Czytaj więcej/);
assert.match(description("a".repeat(346) + " spotkanie z grupą"), /a…/);
assert.match(description("a".repeat(346) + " cel spotkania"), /cel…/);
assert.doesNotMatch(description("krótki opis"), /Czytaj więcej|…/);
assert.doesNotMatch(description("a".repeat(360)), /Czytaj więcej|…/);
assert.match(description("Pełny opis."), /Pełny opis\.<\/p>/);

for (const ending of ["15.30", "m.in.", "2027 r.", "itd.", "...", "…", "?", "!"]) {
  const text = `Praktyka.\n\n${ending} \n`;
  assert.equal(withoutFinalPeriod(text), text);
}
assert.equal(
  withoutFinalPeriod("Zaczynamy o 15.30.\n\nMożna skorzystać z nagrań. \n"),
  "Zaczynamy o 15.30.\n\nMożna skorzystać z nagrań \n",
);

const event = {
  title: "Course",
  slug: "edition",
  phase: "upcoming",
  can_inquire: false,
  organizers: [{ name: "Studio A", slug: "studio-a" }],
  is_online: true,
  is_onsite: true,
  price: 200,
  currency: "PLN",
  start_date: "2099-05-01",
  location: { city: "Zakopane" },
  occurrences: [{ id: "1", start_time: "2099-05-01T10:00:00Z", end_time: "2099-05-01T23:59:59Z" }],
} as EventDetail;
assert.equal(shouldRenderOfferEvent(event), true);
assert.equal(shouldRenderOfferEvent({ ...event, phase: "cancelled" }), true);
assert.equal(shouldRenderOfferEvent({ ...event, is_online: false, price: 0 }), true);
for (const missing of [
  { phase: "completed" as const },
  { is_online: true, is_onsite: false },
  { title: " " },
  { location: null },
  { start_date: "" },
]) {
  assert.equal(shouldRenderOfferEvent({ ...event, ...missing }), false);
}

const ld = buildEventJsonLd({ project: "workshops", path: "/kursy/edition", event });
assert.match(String(ld.eventAttendanceMode), /MixedEventAttendanceMode/);
assert.doesNotMatch(JSON.stringify(ld), /InStock|Offer/);
assert.match(JSON.stringify(ld), /Zakopane/);
// Both layouts must stay informational until the API explicitly allows contact.
const html = renderToStaticMarkup(<CourseSidebar event={event} />);
assert.match(html, /studio-a/);
assert.doesNotMatch(html, /23:59/);
assert.match(html, /1 maja 2099/);
assert.match(html, /href="#map"/);
assert.doesNotMatch(html, /Początek|Koniec/);
assert.match(html, /200 zł/);
const emptyGoals = renderToStaticMarkup(<CourseSidebar event={{ ...event, goals: ["", "   "] }} />);
assert.doesNotMatch(emptyGoals, /Czego się nauczysz|Zasady rezygnacji|Czas trwania|Rodzaj kursu/);

test("course short text keeps internal punctuation and original partner data", async () => {
  // The course page imports the map stylesheet, which Node cannot load during SSR.
  const cssHook = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === "leaflet/dist/leaflet.css") {
        return { url: "data:text/javascript,export default {}", shortCircuit: true };
      }
      return next(specifier, context);
    },
  });
  const { CourseMainContent } = await import(
    "@/app/(public)/courses/[slug]/components/CourseMainContent"
  ).finally(() => cssHook.deregister());
  const teacher = { id: "1", name: "Anna", slug: null, image_id: null, description: "Uczę jogi." };
  const course = {
    ...event,
    description: fullText,
    is_teacher_training: true,
    total_hours: 2,
    instructors: [
      { ...teacher, short_bio: "O mnie.\nProwadzę zajęcia." },
      { ...teacher, id: "2", short_bio: null },
    ],
    program: ["2099-05-01", "2099-05-02"].map((start_date) => ({
      start_date,
      description: "Zaczynamy o 15.30.\nMożna skorzystać z nagrań.",
    })),
    modules: [
      { title: "Oddech.", description: "Wdech. Wydech." },
      { title: "Ruch.", description: "Praktyka w parze." },
    ],
    goals: ["Praktyka indywidualna.", "Medytacja. Praca z oddechem."],
    prerequisites: "Zabierz matę.\n\nDoświadczenie nie jest wymagane.",
  };
  const original = structuredClone(course);
  const main = renderToStaticMarkup(<CourseMainContent event={course} />);
  const training = renderToStaticMarkup(<CourseSidebar event={course} />);
  assert.deepEqual(course, original);
  for (const layout of [main, training]) {
    assert.match(layout, /O mnie\.\nProwadzę zajęcia<\/p>/);
    assert.match(layout, /Uczę jogi<\/p>/);
  }
  assert.ok(main.includes(preview));
  assert.equal(main.match(/Można skorzystać z nagrań<\/p>/g)?.length, 2);
  assert.match(main, /Oddech<\/h3>.*Wdech\. Wydech<\/p>/);
  assert.match(main, /Ruch<\/h3>.*Praktyka w parze<\/p>/);
  assert.match(main, /Zabierz matę\.<\/p>.*Doświadczenie nie jest wymagane<\/p>/);
  assert.match(training, /2 godziny/);
  assert.match(training, /Hybrydowo/);
  assert.match(training, /Kurs nauczycielski/);
  assert.match(training, /Czego się nauczysz/);
  assert.match(training, /<li>Praktyka indywidualna<\/li><li>Medytacja\. Praca z oddechem<\/li>/);
});

test("sold-out retreats keep a catalogue link without inquiries or a setup message", () => {
  const sold = { ...event, is_sold_out: true, can_inquire: true, can_contact_organizer: true };
  assert.equal(canAskOrganizer(sold), false);
  const sidebar = renderToStaticMarkup(<EventSidebar event={sold} project="retreats" isMultiDay />);
  assert.match(sidebar, /<p[^>]*>[^<]*\d{4}[^<]*<span[^>]*>Brak miejsc<\/span><\/p>/);
  assert.doesNotMatch(
    renderToStaticMarkup(<EventSidebar event={event} project="retreats" isMultiDay />),
    /Brak miejsc/,
  );
  const markup = renderToStaticMarkup(<OfferAvailability event={sold} project="retreats" />);
  assert.match(markup, /Zobacz aktualne wyjazdy/);
  assert.doesNotMatch(markup, /Ogłoszenie ma charakter|Rezerwacja przez/);
});

const availability = renderToStaticMarkup(<OfferAvailability event={event} />);
assert.doesNotMatch(availability, /200|Cena|2099|10:00/);
const pending = { ...event, inquiry_unavailable_reason: "unclaimed_studio" } as const;
const explanation =
  /Ogłoszenie ma charakter informacyjny\. Organizator nie uruchomił jeszcze zapisów przez joga\.yoga<\/p>/;
const pendingHtml = renderToStaticMarkup(<CourseSidebar event={pending} />);
assert.match(pendingHtml, explanation);
assert.doesNotMatch(pendingHtml, /niedostępna|<form/);
assert.doesNotMatch(availability, explanation);
const allowed = { ...event, is_public: true, can_inquire: true, can_contact_organizer: true };
// Positive cases mount the authenticated modal and are covered in the browser.
for (const render of [
  (data: EventDetail) => renderToStaticMarkup(<CourseSidebar event={data} />),
  (data: EventDetail) =>
    renderToStaticMarkup(<EventSidebar event={data} project="retreats" isMultiDay />),
  (data: EventDetail) =>
    renderToStaticMarkup(
      <EventSidebar event={data} project="workshops" showSessions isMultiDay={false} />,
    ),
]) {
  for (const override of [
    { is_public: false },
    { can_inquire: false },
    { can_inquire: undefined },
    { can_contact_organizer: false },
    { can_contact_organizer: undefined },
    { inquiry_unavailable_reason: "unclaimed_studio" },
    { phase: "completed" },
    { phase: "cancelled" },
  ] as const) {
    const markup = render({ ...allowed, ...override });
    assert.doesNotMatch(markup, /Zapytaj o miejsce|>Kontakt<|<form|data-toast-anchor/);
    if ("inquiry_unavailable_reason" in override) assert.match(markup, explanation);
  }
}
for (const override of [{ phase: "completed" }, { phase: "cancelled" }] as const) {
  assert.doesNotMatch(
    renderToStaticMarkup(<OfferAvailability event={{ ...pending, ...override }} />),
    explanation,
  );
}
const retreat = renderToStaticMarkup(
  <EventSidebar event={{ ...event, location: null }} project="retreats" isMultiDay />,
);
assert.equal(retreat.match(/200 zł za jedną osobę/g)?.length, 1);
const payment = (data: EventDetail) => renderToStaticMarkup(<OfferPayment event={data} />);
const depositOnly = {
  ...event,
  deposit_amount: 40,
  payment_terms: "  ",
  balance_payment_methods: [""],
};
assert.equal(payment(depositOnly), "");
assert.doesNotMatch(renderToStaticMarkup(<CourseSidebar event={depositOnly} />), /href="#payment"/);
for (const additional of [
  { payment_terms: "Możesz zapłacić w dwóch ratach." },
  { balance_payment_methods: ["bank_transfer"] },
]) {
  const withDeposit = { ...depositOnly, ...additional };
  assert.match(renderToStaticMarkup(<CourseSidebar event={withDeposit} />), /href="#payment"/);
  assert.match(payment(withDeposit), /id="payment"/);
  const noDeposit = { ...withDeposit, deposit_amount: 0 };
  assert.doesNotMatch(renderToStaticMarkup(<CourseSidebar event={noDeposit} />), /href="#payment"/);
  assert.match(payment(noDeposit), /Płatność/);
  assert.doesNotMatch(payment(noDeposit), /Zadatek|Pozostała kwota/);
  assert.doesNotMatch(payment({ ...withDeposit, price: null }), /Cena całkowita|Pozostała kwota/);
  assert.doesNotMatch(payment({ ...withDeposit, price: 20 }), /Pozostała kwota/);
  assert.match(payment({ ...withDeposit, price: 120.45, deposit_amount: 30.24 }), /90,21 zł/);
}
const workshopWithGrosze = renderToStaticMarkup(
  <EventSidebar
    event={{ ...event, price: 120.45, deposit_amount: 30.25 }}
    project="workshops"
    isMultiDay={false}
  />,
);
assert.match(workshopWithGrosze, /120,45 zł za jedną osobę/);
assert.doesNotMatch(workshopWithGrosze, /Zadatek|30,25|#payment/);
const workshopPayment = (overrides: Partial<EventDetail>) =>
  renderToStaticMarkup(
    <EventMainContent
      event={{ ...event, deposit_amount: 30.25, ...overrides }}
      inlineTerms
      isMultiDay={false}
      project="workshops"
    />,
  ).replaceAll("\u00a0", " ");
const onlyAmount = workshopPayment({});
assert.match(onlyAmount, /Zadatek wynosi 30,25 zł\./);
assert.match(onlyAmount, /Warto wiedzieć/);
assert.doesNotMatch(onlyAmount, /<dl|Pozostała kwota|Płatność|200 zł|id="payment"/);
const termsOnly = workshopPayment({
  deposit_amount: null,
  payment_terms: "Płatne przed spotkaniem.",
});
assert.match(termsOnly, /Warto wiedzieć.*Płatne przed spotkaniem/);
const methodsOnly = workshopPayment({ deposit_amount: null, balance_payment_methods: ["cash"] });
assert.match(methodsOnly, /Warto wiedzieć.*Zapłacisz gotówką/);
const noPayment = workshopPayment({
  deposit_amount: null,
  payment_terms: " ",
  cancellation_policy: "Zwrot do piątku.",
});
assert.doesNotMatch(noPayment, /Warto wiedzieć|Płatność/);
assert.match(noPayment, /Zasady rezygnacji.*Zwrot do piątku/);
const duplicate = workshopPayment({
  important_info: "Wpłać 30,25 zł zadatku.",
  payment_terms: "Wpłać 30,25 zł zadatku.",
});
assert.equal(duplicate.match(/30,25 zł/g)?.length, 1);
const statedAmount = workshopPayment({ payment_terms: "Przy zapisie wpłać 30,25 zł zadatku." });
assert.equal(statedAmount.match(/30,25 zł/g)?.length, 1);
assert.doesNotMatch(statedAmount, /<dt>Zadatek|Pozostała kwota/);
assert.doesNotMatch(workshopPayment({ deposit_amount: 0 }), /Warto wiedzieć|Płatność/);
assert.doesNotMatch(
  workshopPayment({ description: "Zadatek wynosi 30,25 zł." }),
  /Warto wiedzieć|Płatność/,
);
assert.match(
  workshopPayment({ deposit_amount: 15, payment_terms: "Zadatek wpłać do 15 marca." }),
  /Zadatek wynosi 15 zł/,
);
assert.match(
  workshopPayment({ deposit_amount: 50, payment_terms: "Zadatek wynosi 50% ceny." }),
  /Zadatek wynosi 50 zł/,
);
assert.equal(
  workshopPayment({ deposit_amount: 1200, payment_terms: "Zadatek 1 200 PLN." }).match(/Zadatek/g)
    ?.length,
  1,
);
assert.doesNotMatch(retreat, /Zadatek/);
const zeroDeposit = renderToStaticMarkup(
  <EventSidebar event={{ ...event, deposit_amount: 0 }} project="retreats" isMultiDay />,
);
assert.doesNotMatch(zeroDeposit, /Zadatek/);
assert.equal(retreat.match(/studio-a/g)?.length, 1);
assert.match(retreat, /1 maj/);
assert.doesNotMatch(
  retreat,
  /Wyślij zapytanie|Zapytaj o miejsce|>Kontakt<|Zasady rezygnacji|<form/,
);
const workshop = renderToStaticMarkup(
  <EventSidebar
    event={{
      ...event,
      location: null,
      occurrences: [
        ...event.occurrences!,
        {
          id: "two",
          status: "cancelled",
          start_time: "2099-05-01T14:30:00Z",
          end_time: "2099-05-01T16:00:00Z",
        },
      ],
    }}
    project="workshops"
    showSessions
    isMultiDay={false}
  />,
);
assert.doesNotMatch(workshop, /Cele i intencje/);
const emptyWorkshopGoals = renderToStaticMarkup(
  <EventSidebar event={{ ...event, goals: ["", "  "] }} project="workshops" isMultiDay={false} />,
);
assert.doesNotMatch(emptyWorkshopGoals, /Cele i intencje/);
const workshopHighlights = renderToStaticMarkup(
  <EventSidebar
    event={{ ...event, goals: ["Spokojny oddech"], main_attractions: ["Praktyka w parku"] }}
    project="workshops"
    isMultiDay={false}
  />,
);
assert.match(workshopHighlights, /Cele i intencje.*Spokojny oddech/);
assert.match(workshopHighlights, /Najważniejsze atrakcje.*Praktyka w parku/);
assert.doesNotMatch(workshopHighlights, /Czego się nauczysz/);
assert.match(workshop, /10:00/);
assert.match(workshop, /Odwołane/);
assert.match(workshop, /14:30 – 16:00/);
assert.doesNotMatch(workshop, /Czas trwania|23:59|Wyślij zapytanie|Zapytaj o miejsce|>Kontakt</);
const noPrice = renderToStaticMarkup(<CourseSidebar event={{ ...allowed, price: null }} />);
assert.match(noPrice, /1 maja 2099/);
assert.match(noPrice, /Cena niepodana/);
assert.doesNotMatch(noPrice, /<button|<form/);
assert.match(html, /niedostępna/);
assert.doesNotMatch(html, /button|<form/);
assert.match(
  renderToStaticMarkup(<OfferAvailability event={{ ...event, phase: "completed" }} />),
  /zakończone/,
);
for (const [project, path, label] of [
  ["retreats", "/wyjazdy", "Zobacz aktualne wyjazdy"],
  ["workshops", "/wydarzenia", "Zobacz aktualne wydarzenia"],
] as const) {
  const archived = renderToStaticMarkup(
    <EventSidebar
      event={{ ...event, phase: "completed", location: null, organizers: [] }}
      project={project}
      isMultiDay={false}
    />,
  );
  assert.equal(archived.split(`href="${path}"`).length, 2);
  assert.ok(archived.includes(label));
  assert.match(archived, /Wydarzenie zakończone/);
  const withStudio = renderToStaticMarkup(
    <OfferAvailability event={{ ...event, phase: "completed" }} project={project} />,
  );
  assert.ok(withStudio.includes(label));
  assert.match(withStudio, /href="\/studio\/studio-a"/);
  for (const phase of ["upcoming", "ongoing", "cancelled", undefined] as const) {
    const current = renderToStaticMarkup(
      <OfferAvailability event={{ ...event, phase }} project={project} />,
    );
    assert.doesNotMatch(current, /Zobacz aktualne/);
  }
}
assert.doesNotMatch(
  renderToStaticMarkup(<CourseSidebar event={{ ...event, phase: "completed" }} />),
  /Zobacz aktualne/,
);

for (const path of ["/kursy/test", "/wyjazdy/test"]) {
  const dates = buildEventJsonLd({
    project: "workshops",
    path,
    event: { ...event, start_date: "2031-02-12T00:00:00Z", end_date: "2031-02-14T00:00:00Z" },
  });
  assert.equal(dates.startDate, "2031-02-12");
  assert.equal(dates.endDate, "2031-02-14");
}

const instructor = {
  id: "1",
  name: "Anna",
  slug: "anna",
  image_id: null,
  short_bio: null,
  description: null,
};
for (const path of ["/wyjazdy/edition", "/wydarzenia/edition", "/kursy/edition"]) {
  const project = path.startsWith("/wyjazdy/") ? "retreats" : "workshops";
  const meta = buildPageMetadata({
    project,
    path,
    title: event.title,
    description: "description",
    canonicalInHeader: true,
  });
  assert.equal(meta.alternates?.canonical, undefined);
  assert.equal(meta.alternates?.languages?.pl, "https://joga.yoga" + path);
  assert.equal(meta.openGraph?.url, "https://joga.yoga" + path);
  for (const can_inquire of [true, false, undefined]) {
    const data = buildEventJsonLd({
      project,
      path,
      event: {
        ...event,
        can_inquire,
        instructors: [
          instructor,
          { ...instructor, id: "2", name: "Barbara", slug: null },
          { ...instructor, id: "3", name: "  " },
        ],
      },
    });
    assert.equal("offers" in data, false);
    assert.equal(data.url, meta.openGraph?.url);
    assert.deepEqual(data.performer, [
      { "@type": "Person", name: "Anna", url: "https://joga.yoga/instruktor/anna" },
      { "@type": "Person", name: "Barbara" },
    ]);
    assert.deepEqual(data.organizer, [
      { "@type": "Organization", name: "Studio A", url: "https://joga.yoga/studio/studio-a" },
    ]);
  }
  const online = buildEventJsonLd({
    project,
    path,
    event: { ...event, is_onsite: false, instructors: [], can_inquire: true, price: 0 },
  });
  assert.equal("performer" in online, false);
  assert.equal("location" in online, false);
  assert.equal("offers" in online, false);
  assert.equal(online.eventAttendanceMode, "https://schema.org/OnlineEventAttendanceMode");
  const cancelled = buildEventJsonLd({
    project,
    path,
    event: { ...event, phase: "cancelled", can_inquire: true },
  });
  assert.equal(cancelled.eventStatus, "https://schema.org/EventCancelled");
  assert.equal(cancelled.startDate, event.start_date);
  assert.equal("offers" in cancelled, false);
}
const ordinary = {
  project: "workshops",
  path: "/zajecia/class",
  title: "Class",
  description: "Yoga",
} as const;
assert.equal(buildPageMetadata(ordinary).alternates?.canonical, "https://joga.yoga/zajecia/class");
const regular = buildEventJsonLd({
  ...ordinary,
  event: { ...event, can_inquire: true, instructors: [instructor] },
});
assert.ok(regular.offers);
assert.equal("performer" in regular, false);
for (const section of ["wyjazdy", "wydarzenia"] as const) {
  assert.equal(cataloguePath(section, 1), "/" + section);
  assert.equal(nextCatalogueLink(section, 10, new URLSearchParams()), "/" + section + "/strona/2");
  assert.equal(
    nextCatalogueLink(section, 20, new URLSearchParams("utm_source=ad")),
    "/" + section + "/strona/3",
  );
  for (const query of [
    "search=yoga",
    "sortBy=price",
    "country=Indie",
    "cities=Gdansk",
    "skip=10",
    "limit=5",
  ]) {
    assert.equal(nextCatalogueLink(section, 10, new URLSearchParams(query)), null);
  }
}
assert.equal(catalogueOffset("2"), 10);
assert.equal(catalogueOffset("5"), 40);
for (const part of ["-1", "1", "0", "02", "2.1", "1e4", "NaN", "2147483648"])
  assert.equal(catalogueOffset(part), null);
console.log("public-offer.test.tsx: ok");
