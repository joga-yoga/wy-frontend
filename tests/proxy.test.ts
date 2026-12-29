// Initialize AsyncLocalStorage as Next does before loading the server modules.
import "next/dist/server/node-environment-baseline.js";

import assert from "node:assert/strict";

import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { type NextFetchEvent, NextRequest } from "next/server";

import { config, proxy } from "../src/proxy";

function matches(path: string, host = "joga.yoga") {
  return unstable_doesMiddlewareMatch({ config, url: path, headers: { host } });
}

const publicPaths = [
  "/",
  "/?utm_source=mail",
  "/contact",
  "/policy",
  "/terms",
  "/delete-account",
  "/cennik",
  "/system-dla-studiow-jogi",
  "/jak-dzialaja-zapisy",
  "/instruktorzy",
  ...["wydarzenia", "wyjazdy", "kursy", "zajecia", "instruktor"].flatMap((root) => [
    `/${root}`,
    `/${root}/`,
    ...(["zajecia", "instruktor"].includes(root) ? [`/${root}/studia`] : []),
    `/${root}/abc/grafik?_rsc=1`,
  ]),
];

async function run() {
  // Verify the skipped code itself remains a plain pass-through. A future header,
  // redirect or authorization check here would require revisiting the matcher.
  for (const path of publicPaths) {
    assert.equal(matches(path), false, path);
    const request = new NextRequest(new URL(path, "https://joga.yoga"), {
      headers: { host: "joga.yoga" },
    });
    const response = await proxy(request, {} as NextFetchEvent);
    assert.equal(response.status, 200, path);
    assert.deepEqual([...response.headers], [["x-middleware-next", "1"]], path);
  }

  for (const path of [
    "/blog",
    "/blog/slug.with-dot",
    "/blog?page=02",
    "/studio/name.with-dot",
    "/studio/old/grafik",
    "/studio/old/zajecia/class",
    "/studia?q=joga",
    "/studios/hatha",
    "/krakow",
    "/krakow/studia",
    "/krakow/studia/hatha",
    "/unknown/path",
    "/wyjazdy-miasto",
    "/instruktorka",
    "/contact-extra",
    "/contact/extra",
    "/account/login",
    "/book/class/id",
    "/platnosc/powrot",
  ]) {
    assert.equal(matches(path), true, path);
  }
  for (const path of [
    "/_next/static/chunk.js",
    "/api/directory/search",
    "/sitemap.xml",
    "/robots.txt",
  ]) {
    assert.equal(matches(path), false, path);
  }
  for (const host of ["wiedza.joga.yoga", "www.wiedza.joga.yoga"]) {
    for (const path of [...publicPaths, "/artykuly/history", "/artykuly/old.slug"]) {
      assert.equal(matches(path, host), true, host + path);
    }
  }
  process.env.NEXT_PUBLIC_API_ENDPOINT = "http://127.0.0.1:8088";
  const original = globalThis.fetch;
  try {
    for (const root of ["kursy", "wydarzenia", "wyjazdy"]) {
      const path = "/" + root + "/edition";
      assert.equal(matches(path), true);
      for (const [status, expected] of [
        [404, 404],
        [500, 503],
        [200, 200],
      ]) {
        globalThis.fetch = async (_url, options) => {
          assert.equal(options?.cache, "no-store");
          return Response.json({ is_public: true, no_index: true }, { status });
        };
        const response = await proxy(
          new NextRequest("https://joga.yoga" + path),
          {} as NextFetchEvent,
        );
        assert.equal(response.status, expected);
        assert.equal(response.headers.get("x-robots-tag"), "noindex");
      }
    }
  } finally {
    globalThis.fetch = original;
  }
  console.log("proxy.test.ts: ok");
}

void run();
