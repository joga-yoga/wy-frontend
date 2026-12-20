import assert from "node:assert/strict";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { StudioOffers } from "@/components/page-contents/studio/StudioOffers";
import type { StudioOfferCard } from "@/types/studio";

const retreat: StudioOfferCard = {
  id: "1",
  kind: "retreat",
  slug: "siedlisko-ciszy",
  title: "Siedlisko Ciszy",
  start_date: "2031-05-14T00:00:00Z",
  end_date: "2031-05-16T00:00:00Z",
  city: "Kamieńczyk",
  image_id: null,
  price: null,
  currency: "PLN",
};
const render = (events?: StudioOfferCard[]) =>
  renderToStaticMarkup(<StudioOffers events={events} />);

assert.equal(render(), "");
assert.equal(render([]), "");
const single = render([retreat]);
assert.match(single, /href="\/wyjazdy\/siedlisko-ciszy"/);
assert.match(single, /Kamieńczyk/);
assert.match(single, /14-16 maj 2031/);
assert.doesNotMatch(single, /00:00|Bezpłatne|zł|Wydarzenia|Kursy/);

const multiple = render([
  retreat,
  { ...retreat, id: "2", slug: "drugi", price: 1140 },
  { ...retreat, id: "3", kind: "course", slug: "kurs", city: null, price: 0 },
  {
    ...retreat,
    id: "4",
    kind: "workshop",
    slug: "joga",
    start_date: "2031-05-14T10:30:00Z",
    end_date: "2031-05-14T12:15:00Z",
    price: 99.5,
    currency: "EUR",
  },
]);
assert.equal(multiple.match(/<article/g)?.length, 4);
assert.match(multiple, /href="\/wyjazdy\/drugi"/);
assert.match(multiple, /href="\/wydarzenia\/joga"/);
assert.match(multiple, /href="\/kursy\/kurs"/);
assert.match(multiple, /10:30/);
assert.match(multiple, /99,5 €/);
assert.match(multiple, /Bezpłatne/);
