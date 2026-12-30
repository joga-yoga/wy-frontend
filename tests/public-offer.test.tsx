import assert from "node:assert/strict";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CourseSidebar } from "@/app/(public)/courses/[slug]/components/CourseSidebar";
import { EventSidebar } from "@/app/(public)/retreats/[slug]/components/EventSidebar";
import { OfferAvailability } from "@/app/(public)/retreats/[slug]/components/OfferAvailability";
import type { EventDetail } from "@/app/(public)/retreats/[slug]/types";
import { formatTime } from "@/components/page-contents/instructor/components/helpers";
import { catalogueOffset, cataloguePath, nextCatalogueLink } from "@/lib/offerPagination";
import { buildEventJsonLd, buildPageMetadata, shouldRenderOfferEvent } from "@/lib/seo";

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
