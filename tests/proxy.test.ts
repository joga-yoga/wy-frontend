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
      let lookups = 0;
      globalThis.fetch = async () => {
        lookups++;
        return Response.json({ is_public: true, no_index: false, slug: "łódź-joga" });
      };
      const card = await proxy(
        new NextRequest("https://joga.yoga/" + root + "/old-id?utm_source=newsletter"),
        {} as NextFetchEvent,
      );
      assert.equal(lookups, 1);
      assert.equal(
        card.headers.get("link"),
        "<https://joga.yoga/" + root + '/%C5%82%C3%B3d%C5%BA-joga>; rel="canonical"',
      );
      assert.equal(card.headers.has("x-robots-tag"), false);
      for (const [body, status] of [
        [{ is_public: false, slug: "secret" }, 404],
        [{ is_public: true, slug: "../bad" }, 503],
        [{ is_public: true, slug: "test?utm_source=bad" }, 503],
        [{ is_public: true, slug: "test", no_index: true }, 200],
      ] as const) {
        globalThis.fetch = async () => Response.json(body);
        const response = await proxy(
          new NextRequest("https://joga.yoga/" + root + "/example"),
          {} as NextFetchEvent,
        );
        assert.equal(response.status, status);
        assert.equal(response.headers.has("link"), false);
        assert.equal(response.headers.get("x-robots-tag"), "noindex");
      }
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
        assert.equal(response.headers.has("link"), false);
        assert.equal(response.headers.get("x-robots-tag"), "noindex");
      }
    }
    for (const section of ["wyjazdy", "wydarzenia"]) {
      const url = "/" + section + "/strona/";
      assert.equal(matches(url + "2"), true);
      const pageResponse = (n: string) =>
        proxy(new NextRequest("https://joga.yoga" + url + n), {} as NextFetchEvent);
      globalThis.fetch = async () => Response.json({}, { status: 500 });
      assert.equal((await pageResponse("2")).status, 503);
      globalThis.fetch = async (input) => {
        const path = section === "wyjazdy" ? "/retreats/public" : "/public/events/catalogue";
        assert.equal(new URL(String(input)).pathname, path);
        return Response.json({ total: 21 });
      };
      const next = await pageResponse("2");
      assert.equal(next.status, 200);
      assert.equal(next.headers.get("link"), "<https://joga.yoga" + url + '2>; rel="canonical"');
      assert.equal((await pageResponse("3")).status, 200);
      for (const value of ["1", "02", "4", "text", "-1"]) {
        const invalid = await pageResponse(value);
        assert.equal(invalid.status, 404);
        assert.equal(invalid.headers.has("link"), false);
        assert.equal(invalid.headers.get("x-robots-tag"), "noindex");
      }
    }
    const oldCourse = await proxy(
      new NextRequest("https://joga.yoga/courses/edition?ref=ad"),
      {} as NextFetchEvent,
    );
    assert.equal(oldCourse.status, 308);
    assert.equal(oldCourse.headers.get("location"), "https://joga.yoga/kursy/edition?ref=ad");
    assert.equal(oldCourse.headers.has("link"), false);
  } finally {
    globalThis.fetch = original;
  }
  console.log("proxy.test.ts: ok");
}

void run();
