import assert from "node:assert/strict";

import {
  formatDateRange,
  formatDateStartFull,
  formatDateStartWithTimeCompact,
  formatDateTimeRange,
} from "@/lib/formatDateRange";
import { offerFacts, workshopDate } from "@/lib/offerFacts";

const workshop = "2027-01-10T10:30:00Z";
assert.match(formatDateStartWithTimeCompact(workshop), /10 sty, 10:30/);
assert.match(formatDateTimeRange(workshop), /^10 sty(?: 2027)? 10:30$/);
assert.match(formatDateRange("2027-05-06T00:00:00Z", "2027-05-09T00:00:00Z"), /^6–9 maj/);
assert.equal(formatDateRange("2031-04-23", "2031-05-03"), "23 kwi – 3 maj 2031");
assert.equal(formatDateRange("2026-12-29", "2027-01-03"), "29 gru 2026 – 3 sty 2027");
assert.match(formatDateStartFull("2027-02-03T00:00:00Z"), /^3 lutego/);
assert.match(formatDateStartFull("2027-03-28T00:00:00Z"), /^28 marca/);
assert.equal(workshopDate(workshop, "PL"), "2027-01-10T10:30:00+01:00");
assert.equal(workshopDate("2027-07-10T10:30:00Z", "Polska"), "2027-07-10T10:30:00+02:00");
assert.equal(workshopDate("2027-03-28T02:30:00Z", "PL"), "2027-03-28");
assert.equal(workshopDate("2027-10-31T02:30:00Z", "PL"), "2027-10-31");
assert.equal(workshopDate(workshop, "US"), workshop);
assert.equal(workshopDate(null, "PL"), null);
const course = {
  slug: "kurs-nauczycielski-hatha-raja-vinyasa-yoga-200-h-certyfikat-yoga-alliance-wiosna-2027",
  price: 15820,
  currency: "PLN",
  updated_at: "2026-12-22T16:25:50.672867Z",
};
assert.equal(offerFacts(course, new Date("2027-01-15T22:59:59Z")).price, 14390);
assert.equal(offerFacts(course, new Date("2027-01-15T23:00:00Z")).price, 15820);
assert.equal(offerFacts({ ...course, updated_at: "2027-01-01T10:00:00Z" }).firstVenue, undefined);
const trip = {
  slug: "yoga-nadi-vana-weekend-z-joga-w-osadzie-gora-spokoju",
  price: 950,
  currency: "PLN",
  updated_at: "2026-12-23T18:20:01.475310Z",
};
assert.equal(offerFacts(trip).price, 2000);
assert.equal(offerFacts({ ...trip, price: 2100 }).price, 2100);
console.log("Public event dates, DST, totals and expiry passed", process.env.TZ);
