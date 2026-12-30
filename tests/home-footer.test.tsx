import assert from "node:assert/strict";
import test from "node:test";

import {
  PathnameContext,
  PathParamsContext,
} from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { Footer } from "../src/components/layout/Footer";

function renderFooter(pathname: string, isHome = false) {
  return renderToStaticMarkup(
    <PathnameContext.Provider value={pathname}>
      <PathParamsContext.Provider value={{}}>
        <Footer isHome={isHome} />
      </PathParamsContext.Provider>
    </PathnameContext.Provider>,
  );
}

test("the homepage footer renders the same links before and after route resolution", () => {
  const home = renderFooter("/", true);
  assert.match(home, /Miasta i style/);
  assert.match(home, /href="\/krakow\/studia\/hatha"/);
  assert.equal(renderFooter("/index", true), home);
});

test("catalogues keep their own help links without the homepage section", () => {
  for (const prefix of ["/wyjazdy", "/wydarzenia"]) {
    const html = renderFooter(prefix);
    assert.doesNotMatch(html, /Miasta i style/);
    assert.ok(html.includes('href="' + prefix + '/faq/organizers"'));
  }
});
