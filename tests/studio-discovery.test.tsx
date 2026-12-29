import assert from "node:assert/strict";
import test from "node:test";

import { SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { type StudioCandidate, StudioDiscovery } from "@/components/studio-cta/StudioDiscovery";
import { StudioSearchResults } from "@/components/studio-cta/StudioSearchResults";
import { manageListingPath } from "@/lib/directoryPaths";
import { writeNavigationOrigin } from "@/lib/navigation-origin";
import { restoreStudioOffer } from "@/lib/studioSetup";

const context = new URLSearchParams({ name: "Joga & Ruch", from: "offer" });
const render = (results: StudioCandidate[] | null | "error") =>
  renderToStaticMarkup(
    <StudioSearchResults results={results} context={context} onRetry={() => {}} />,
  );

test("only a successful empty search allows manual creation", () => {
  const initial = renderToStaticMarkup(
    <SearchParamsContext value={new URLSearchParams()}>
      <StudioDiscovery />
    </SearchParamsContext>,
  );
  assert.match(initial, /<h1[^>]*>Czy Twoje studio jest już w katalogu\?/);
  assert.match(initial, /Wpisz co najmniej 3 znaki/);
  assert.match(initial, /href="\/account\/partner\/studio\/import\/fitssey"/);
  const failure = render("error");
  assert.match(failure, /Nie udało się sprawdzić katalogu. Spróbuj ponownie\./);
  assert.match(failure, /<button[^>]*>Spróbuj ponownie<\/button>/);
  for (const html of [initial, render(null), failure]) assert.doesNotMatch(html, /step=manual/);
  const empty = render([]);
  assert.match(empty, /Wpisz dane ręcznie/);
  assert.match(empty, /step=manual&amp;name=Joga\+%26\+Ruch&amp;from=offer/);
});

test("address queries start at three trimmed characters and preserve the offer on import", () => {
  const search = (name: string) =>
    renderToStaticMarkup(
      <SearchParamsContext value={new URLSearchParams({ name, from: "offer" })}>
        <StudioDiscovery />
      </SearchParamsContext>,
    );
  assert.doesNotMatch(search("  ab "), /Szukamy studia|step=manual/);
  assert.match(search("  abc "), /Szukamy studia/);
  const html = search(" Leśna 1 ");
  assert.match(html, /Szukamy studia/);
  assert.match(
    html,
    /href="\/account\/partner\/studio\/import\/fitssey\?name=Le%C5%9Bna\+1&amp;from=offer"/,
  );
  assert.doesNotMatch(html, /step=manual/);
});

test("identically named branches route by identity and status", () => {
  const studio = { name: "Joga", city: "Łódź" };
  const html = render([
    { ...studio, kind: "directory", action: "claim", id: "north 1", address: "Lipowa 1" },
    { ...studio, kind: "directory", action: "claim", id: "south", address: "Lipowa 2" },
    { ...studio, kind: "studio", action: "edit", id: "mine", address: "Lipowa 3" },
    { ...studio, kind: "studio", action: "managed", id: "other", address: "Lipowa 4" },
  ]);
  assert.match(html, /Łódź · Lipowa 1.*href="\/studia\/przejmij\/north%201\?from=offer"/);
  assert.match(html, /Łódź · Lipowa 2.*href="\/studia\/przejmij\/south\?from=offer"/);
  assert.match(html, /href="\/account\/partner\/studio\/mine\/edit\?from=offer"/);
  assert.match(html, /Ktoś już zarządza tym profilem.*href="\/contact"/);
  assert.doesNotMatch(html, /other|step=manual|\/preview\/|\/claim\//);
});

test("offer return is restored only once for the exact directory branch after login", () => {
  const storage = new Map<string, string>();
  const destinations: string[] = [];
  const original = "https://example.test/account/partner/studio/create?draft=token";
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
    window: {
      location: { href: original },
      history: {
        replaceState: (_state: unknown, _title: string, url: URL) => destinations.push(url.href),
      },
    },
  });
  try {
    writeNavigationOrigin(manageListingPath("north"), "/account/partner/offer");
    restoreStudioOffer({ kind: "directory", id: "south" });
    restoreStudioOffer({ kind: "studio", id: "north" });
    assert.equal(destinations.length, 0);
    restoreStudioOffer({ kind: "directory", id: "north" });
    restoreStudioOffer({ kind: "directory", id: "north" });
    assert.deepEqual(destinations, [original + "&from=offer"]);
  } finally {
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});
