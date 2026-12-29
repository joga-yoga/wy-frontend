import assert from "node:assert/strict";
import test from "node:test";

import { instructorClaimContact, instructorClaimSlug } from "../src/lib/instructorClaim";

test("profile handover and manual verification share a single Polish slug", () => {
  const name = "anna-łąka-łódź";
  assert.equal(instructorClaimSlug(encodeURIComponent(name)), name);
  assert.equal(instructorClaimSlug(name), name);
  for (const invalid of ["../konto", "https://example.com", "%2F", "%", "name?code=x", ["a"]]) {
    assert.equal(instructorClaimSlug(invalid), undefined);
  }
});

test("WhatsApp is addressed to support and includes the public profile link", () => {
  const link = new URL(instructorClaimContact("anna-łąka", "+1 (202) 555-0143"));
  assert.equal(link.origin, "https://wa.me");
  assert.equal(link.pathname, "/12025550143");
  assert.ok(link.searchParams.get("text")?.endsWith("https://joga.yoga/instruktor/anna-łąka"));
  const fallback = new URL(instructorClaimContact("anna-łąka", ""));
  assert.equal(fallback.protocol, "mailto:");
  assert.equal(fallback.pathname, "hello@joga.yoga");
  assert.equal(fallback.searchParams.get("body"), link.searchParams.get("text"));
});
