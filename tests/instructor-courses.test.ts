import assert from "node:assert/strict";

import { buildInstructorProfileViewModel } from "@/components/page-contents/instructor/components/viewModel";
import { instructorFixture } from "@/fixtures/instructor";
import type { InstructorDetails, InstructorEvent } from "@/types/instructor";

const course = {
  id: "c1",
  title: "Joga od podstaw",
  slug: "joga-od-podstaw",
  start_date: "2031-01-14T00:00:00Z",
  end_date: "2031-02-25T00:00:00Z",
  location: { city: "Bielsko-Biała" },
  price: 385,
  currency: "PLN",
  image_ids: [" "],
} as InstructorEvent;

const profile = (events: Partial<InstructorDetails>) =>
  buildInstructorProfileViewModel({ ...instructorFixture, ...events });

const past = { ...course, id: "p1", title: "Poprzedni kurs", slug: "poprzedni-kurs" };
const archive = profile({ past_courses: [past] });
assert.deepEqual(archive.courses, []);
assert.equal(archive.completedItems[0].id, past.id);

const upcoming = profile({ upcoming_courses: [course], past_courses: [past] });
assert.deepEqual(upcoming.courses, [
  {
    id: "c1",
    kind: "course",
    href: "/kursy/joga-od-podstaw",
    title: "Joga od podstaw",
    dateLabel: "sty 14 2031 - lut 25 2031",
    timeLabel: null,
    excerpt: "Bielsko-Biała",
    priceLabel: "385 zł",
    imageId: null,
  },
]);
assert.deepEqual(
  upcoming.completedItems.map((item) => item.id),
  [past.id],
);

const mixed = profile({
  upcoming_workshops: [{ ...course, slug: "warsztat" }],
  upcoming_retreats: [{ ...course, slug: "wyjazd" }],
  upcoming_courses: [
    { ...course, image_ids: ["", "cover"], price: 99.5, currency: "EUR" },
    { ...course, id: "c2", slug: "drugi", price: 0 },
  ],
});
assert.equal(mixed.workshops[0].href, "/wydarzenia/warsztat");
assert.equal(mixed.retreats[0].href, "/wyjazdy/wyjazd");
assert.equal(mixed.courses[0].imageId, "cover");
assert.equal(mixed.courses[0].priceLabel, "99,5 €");
assert.equal(mixed.courses[1].priceLabel, "Bezpłatne");
assert.equal(mixed.courses[1].href, "/kursy/drugi");
