import assert from "node:assert/strict";

import { eventCataloguePath } from "@/lib/eventCatalogue";
import { nextCatalogueLink } from "@/lib/offerPagination";

const first = new URL(eventCataloguePath("", 0), "https://example.test");
assert.equal(first.pathname, "/public/events/catalogue");
assert.equal(first.searchParams.get("sortBy"), "start_date");
assert.equal(first.searchParams.get("sortOrder"), "asc");
assert.equal(first.searchParams.get("limit"), "10");
assert.equal(first.searchParams.get("skip"), "0");

const filters = new URLSearchParams(
  "cities=Łódź&cities=Poznań&sortBy=price&sortOrder=desc&start_date_to=2027-05-01&is_online=true",
);
const page = (skip: number) =>
  new URL(eventCataloguePath(filters.toString(), skip), first).searchParams;
const second = page(10);
assert.deepEqual(second.getAll("cities"), ["Łódź", "Poznań"]);
assert.equal(second.get("sortBy"), "price");
assert.equal(second.get("sortOrder"), "desc");
assert.equal(second.get("start_date_to"), "2027-05-01T23:59:59.999999Z");
assert.equal(second.get("is_online"), "true");
assert.equal(second.get("skip"), "10");
second.set("skip", "0");
assert.equal(second.toString(), page(0).toString());
assert.equal(nextCatalogueLink("wydarzenia", 10, filters), null);
assert.equal(nextCatalogueLink("wydarzenia", 10, new URLSearchParams()), "/wydarzenia/strona/2");
