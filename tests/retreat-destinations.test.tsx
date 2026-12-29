import assert from "node:assert/strict";

import { renderToStaticMarkup } from "react-dom/server";

import {
  destinationLabel,
  destinations,
  mapDestinations,
  selectedDestination,
  setDestination,
} from "@/app/(public)/retreats/components/destinations";
import CountriesSection from "@/app/(public)/retreats/components/filters-modal/sections/CountriesSection";
import { buildFilterUrl } from "@/app/(public)/retreats/components/filters-modal/utils/validation";
import FranceIcon from "@/components/icons/countries/FranceIcon";
import GreeceIcon from "@/components/icons/countries/GreeceIcon";
import { prepareSearchParams } from "@/lib/prepareSearchParams";

const dates = prepareSearchParams(new URLSearchParams("start_date_to=2028-01-02"));
assert.equal(dates.get("start_date_to"), "2028-01-02T23:59:59.999999Z");
dates.set("start_date_to", "2028-01-02T15:00:00Z");
assert.equal(prepareSearchParams(dates).get("start_date_to"), "2028-01-02T15:00:00Z");

const data = {
  countries: [
    { country_code: "PL", name: "Poland" },
    { country_code: "pl", name: "Polska" },
    { country_code: "IN", name: "Indie" },
    { country_code: null, name: "India" },
    { country_code: "IT", name: "Italy" },
  ],
  state_provinces: [{ name: "Bali", country_code: "ID" }],
  price_min: 950,
  price_max: 8290,
};
const items = destinations(data);
assert.deepEqual(
  items.map((item) => item.label),
  ["Polska", "Indie", "Włochy", "Bali"],
);
assert.equal(destinations({ ...data, state_provinces: [] }).length, 3);
const chips = renderToStaticMarkup(
  <CountriesSection
    destinations={items}
    selectedDestination="Bali"
    onDestinationSelect={() => {}}
  />,
);
assert.equal(chips.match(/aria-pressed="true"/g)?.length, 1);
assert.equal(chips.match(/<svg/g)?.length, 4);
assert.ok(!chips.includes("Indonezja"));

for (const [code, name, label, Icon] of [
  ["GR", "Greece", "Grecja", GreeceIcon],
  ["FR", "France", "Francja", FranceIcon],
] as const) {
  const options = destinations({
    ...data,
    countries: [
      { country_code: code, name },
      ...data.countries,
      { country_code: null, name: label },
    ],
  });
  assert.deepEqual(
    options.map(({ label }) => label),
    [...items.map(({ label }) => label), label],
  );
  const destination = options.at(-1)!;
  assert.equal(destination.Icon, Icon);
  const outline = renderToStaticMarkup(
    <destination.Icon className="stroke-[1.75px]" aria-hidden="true" />,
  );
  assert.match(outline, /viewBox="0 0 88 88"/);
  assert.match(outline, /stroke="currentColor"/);
  assert.match(outline, /class="stroke-\[1\.75px\]"/);
  assert.doesNotMatch(outline, /stroke="black"|<mask/);
  if (code === "FR") assert.equal(outline.match(/<path/g)?.length, 2);
  const query = new URLSearchParams("state_province=Bali&skip=10&sortBy=price");
  setDestination(query, destination.value);
  assert.equal(query.toString(), `sortBy=price&country=${code}`);
  for (const alias of [code, name, label]) {
    assert.equal(selectedDestination(new URLSearchParams({ country: alias })), destination.value);
  }
  setDestination(query, null);
  assert.equal(query.toString(), "sortBy=price");
}

const extended = destinations({
  ...data,
  countries: [
    ...data.countries,
    { country_code: "TZ", name: "Tanzania" },
    { country_code: "tz", name: "Tanzania" },
    { country_code: "GR", name: "Greece" },
    { country_code: "FR", name: "France" },
    { country_code: "SE", name: "Sweden" },
  ],
});
assert.deepEqual(
  mapDestinations(extended).map(({ label }) => label),
  ["Polska", "Indie", "Włochy", "Bali", "Grecja", "Francja"],
);
const extendedChips = renderToStaticMarkup(
  <CountriesSection
    destinations={extended}
    selectedDestination="TZ"
    onDestinationSelect={() => {}}
  />,
);
assert.equal(extendedChips.match(/<svg/g)?.length, 6);
assert.equal(extendedChips.match(/<img/g)?.length, 2);
assert.match(extendedChips, /aria-pressed="true"[^>]*>[^]*?TZ\.svg[^]*?>Tanzania<\//);
assert.match(extendedChips, /SE\.svg/);
assert.match(extendedChips, />Szwecja</);
assert.doesNotMatch(extendedChips, /lucide-map-pin/);

const params = new URLSearchParams(
  "country=Indie&sortBy=price&sortOrder=asc&price_max=3000&skip=10",
);
assert.equal(selectedDestination(params), "India");
setDestination(params, "Bali");
assert.equal(selectedDestination(params), "Bali");
assert.equal(params.toString(), "sortBy=price&sortOrder=asc&price_max=3000&state_province=Bali");
const filters = {
  selectedDestination: "Bali",
  startDateFrom: null,
  startDateTo: null,
  priceMin: 950,
  priceMax: 3000,
  selectedLanguageCode: null,
};
assert.equal(
  buildFilterUrl(filters, 950, 8290, params),
  "/wyjazdy?sortBy=price&sortOrder=asc&state_province=Bali&price_max=3000",
);
assert.equal(
  buildFilterUrl({ ...filters, selectedDestination: "TZ" }, 950, 8290, params),
  "/wyjazdy?sortBy=price&sortOrder=asc&country=TZ&price_max=3000",
);
assert.equal(selectedDestination(new URLSearchParams("country=TZ")), "TZ");
setDestination(params, "Italy");
assert.equal(params.get("country"), "Italy");
assert.ok(!params.has("state_province"));
setDestination(params, null);
assert.equal(params.toString(), "sortBy=price&sortOrder=asc&price_max=3000");

const ubud = { country: "Indonezja", country_code: "ID", state_province: null, city: "Ubud" };
assert.equal(destinationLabel(ubud), "Bali");
assert.equal(destinationLabel({ ...ubud, city: "Candidasa" }), "Bali");
assert.equal(destinationLabel({ ...ubud, city: "Jakarta" }), "Indonezja");
assert.equal(destinationLabel({ ...ubud, state_province: "Jawa" }), "Indonezja");
assert.equal(
  destinationLabel({ ...ubud, city: "Varkala", country_code: "IN", state_province: "Kerala" }),
  "Indie",
);
