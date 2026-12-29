import assert from "node:assert/strict";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CourseSidebar } from "@/app/(public)/courses/[slug]/components/CourseSidebar";
import { EventSidebar } from "@/app/(public)/retreats/[slug]/components/EventSidebar";
import { OfferAvailability } from "@/app/(public)/retreats/[slug]/components/OfferAvailability";
import type { EventDetail } from "@/app/(public)/retreats/[slug]/types";
import { formatTime } from "@/components/page-contents/instructor/components/helpers";
import { buildEventJsonLd } from "@/lib/seo";

assert.equal(formatTime("2031-02-12"), null);
assert.equal(formatTime("2031-02-12T00:00:00Z"), null);
assert.equal(formatTime("2031-07-12T14:00:00Z"), "14:00");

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
const ld = buildEventJsonLd({ project: "workshops", path: "/kursy/edition", event });
assert.match(String(ld.eventAttendanceMode), /MixedEventAttendanceMode/);
assert.doesNotMatch(JSON.stringify(ld), /InStock|Offer/);
assert.match(JSON.stringify(ld), /Zakopane/);
// CourseSidebar now owns both desktop and mobile controls, with a single form.
const html = renderToStaticMarkup(<CourseSidebar event={event} />);
assert.match(html, /studio-a/);
assert.doesNotMatch(html, /23:59/);
assert.match(html, /Początek/);
assert.match(html, /200 zł/);
const availability = renderToStaticMarkup(<OfferAvailability event={event} />);
assert.doesNotMatch(availability, /200|Cena|2099|10:00/);
const pending = { ...event, inquiry_unavailable_reason: "unclaimed_studio" } as const;
const explanation =
  /Ogłoszenie ma charakter informacyjny\. Organizator nie uruchomił jeszcze zapisów przez joga\.yoga<\/p>/;
const pendingHtml = renderToStaticMarkup(<CourseSidebar event={pending} />);
assert.match(pendingHtml, explanation);
assert.doesNotMatch(pendingHtml, /niedostępna|<form/);
assert.doesNotMatch(availability, explanation);
for (const override of [
  { can_inquire: true },
  { phase: "completed" },
  { phase: "cancelled" },
] as const) {
  assert.doesNotMatch(
    renderToStaticMarkup(<OfferAvailability event={{ ...pending, ...override }} />),
    explanation,
  );
}
const retreat = renderToStaticMarkup(
  <EventSidebar event={{ ...event, location: null }} project="retreats" isMultiDay />,
);
assert.equal(retreat.match(/200.00 zł/g)?.length, 1);
assert.equal(retreat.match(/studio-a/g)?.length, 1);
assert.match(retreat, /1 maj/);
assert.doesNotMatch(retreat, /Wyślij zapytanie|Zapytaj o miejsce|>Kontakt<|Zasady anulacji|<form/);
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
assert.match(workshop, /10:00/);
assert.match(workshop, /Odwołane/);
assert.match(workshop, /14:30 – 16:00/);
assert.doesNotMatch(workshop, /Czas trwania|23:59|Wyślij zapytanie|Zapytaj o miejsce|>Kontakt</);
const noPrice = renderToStaticMarkup(
  <CourseSidebar event={{ ...event, can_inquire: true, price: null }} />,
);
assert.match(noPrice, /Początek/);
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
console.log("public-offer.test.tsx: ok");

for (const path of ["/kursy/test", "/wyjazdy/test"]) {
  const dates = buildEventJsonLd({
    project: "workshops",
    path,
    event: { ...event, start_date: "2031-02-12T00:00:00Z", end_date: "2031-02-14T00:00:00Z" },
  });
  assert.equal(dates.startDate, "2031-02-12");
  assert.equal(dates.endDate, "2031-02-14");
}
