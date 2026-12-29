import assert from "node:assert/strict";
import test from "node:test";

import { instructorClaimSlug } from "../src/lib/instructorClaim";

test("profile handover and the support form share a single Polish slug", () => {
  const name = "anna-łąka-łódź";
  assert.equal(instructorClaimSlug(encodeURIComponent(name)), name);
  assert.equal(instructorClaimSlug(name), name);
  for (const invalid of ["../konto", "https://example.com", "%2F", "%", "name?code=x", ["a"]]) {
    assert.equal(instructorClaimSlug(invalid), undefined);
  }
});
