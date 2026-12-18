import assert from "node:assert/strict";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { CourseBottomBar } from "@/app/(public)/courses/[slug]/components/CourseBottomBar";
import { CourseSidebar } from "@/app/(public)/courses/[slug]/components/CourseSidebar";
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
const html = renderToStaticMarkup(
  <>
    <OfferAvailability event={event} />
    <CourseSidebar event={event} />
    <CourseBottomBar event={event} />
  </>,
);
assert.match(html, /studio-a/);
assert.doesNotMatch(html, /23:59/);
assert.match(renderToStaticMarkup(<OfferAvailability event={event} showSessions />), /10:00/);
assert.match(html, /niedostępna/);
assert.doesNotMatch(html, /button|<form/);
assert.match(
  renderToStaticMarkup(<OfferAvailability event={{ ...event, phase: "completed" }} />),
  /zakończone/,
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
