import assert from "node:assert/strict";
import test from "node:test";

import { isOfferDetailPath, parseNavigationOrigin } from "../src/lib/navigation-origin";

test("accepts an origin only when its target exactly matches the current page", () => {
  const stored = JSON.stringify({
    target: "/wydarzenia/event-b",
    origin: "/instruktor/anna",
  });

  assert.deepEqual(parseNavigationOrigin(stored, "/wydarzenia/event-b"), {
    target: "/wydarzenia/event-b",
    origin: "/instruktor/anna",
  });
  assert.equal(parseNavigationOrigin(stored, "/wydarzenia/event-a"), null);
});

test("rejects malformed, external, and incomplete stored records", () => {
  assert.equal(parseNavigationOrigin("not-json", "/wydarzenia/event"), null);
  assert.equal(
    parseNavigationOrigin(
      JSON.stringify({ target: "/wydarzenia/event", origin: "https://example.com" }),
      "/wydarzenia/event",
    ),
    null,
  );
  assert.equal(
    parseNavigationOrigin(JSON.stringify({ target: "/wydarzenia/event" }), "/wydarzenia/event"),
    null,
  );
});

test("limits the prefetch policy to offer details and their internal routes", () => {
  for (const section of ["wydarzenia", "wyjazdy", "kursy", "workshops", "retreats", "courses"]) {
    assert.ok(isOfferDetailPath("/" + section + "/summer-2027"));
    assert.ok(isOfferDetailPath("/" + section + "/edition/"));
    for (const suffix of ["", "/", "/dodaj", "/faq/", "/faq/travelers", "/edition/edit"]) {
      assert.equal(isOfferDetailPath("/" + section + suffix), false);
    }
  }
  for (const path of [null, "/", "/blog/post", "/studio/test", "/zajecia/test", "/classes/test"]) {
    assert.equal(isOfferDetailPath(path), false);
  }
});
