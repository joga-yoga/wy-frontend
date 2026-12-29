import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {import('next').NextConfig} */

const nextConfig = {
  cacheComponents: true,
  devIndicators: false,
  reactStrictMode: false,
  allowedDevOrigins: ["172.20.10.4", "192.168.8.188"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "via.placeholder.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "avatar.vercel.sh" },
      { protocol: "https", hostname: "placehold.co" },
    ],
  },
  async rewrites() {
    return [
      // Note: "/" has an actual page at app/page.tsx — no rewrite needed.
      // Rewrites for "/" caused RSC 404s during client-side navigation.
      // Section roots (explicit bare entries — :path* zero-segment matching unreliable for RSC)
      { source: "/wyjazdy", destination: "/retreats" },
      { source: "/wydarzenia", destination: "/workshops" },
      { source: "/zajecia", destination: "/classes" },
      { source: "/kursy", destination: "/courses" },
      // Short canonical slug URLs → internal route folders
      { source: "/wydarzenia/:slug", destination: "/workshops/:slug" },
      { source: "/wyjazdy/:slug", destination: "/retreats/:slug" },
      { source: "/zajecia/:slug", destination: "/classes/:slug" },
      { source: "/kursy/:slug", destination: "/courses/:slug" },
      // Polish-facing URLs → internal English route folders (kept for backward compat)
      { source: "/wydarzenia/:path*", destination: "/workshops/:path*" },
      { source: "/wyjazdy/:path*", destination: "/retreats/:path*" },
      { source: "/zajecia/:path*", destination: "/classes/:path*" },
      { source: "/kursy/:path*", destination: "/courses/:path*" },
      // Polish instructor URL → internal English route folder
      // `/instruktorzy` (the directory) is a separate first segment from `/instruktor`,
      // so it cannot be caught by the `/instruktor/:slug` rule below and needs its own.
      { source: "/instruktorzy", destination: "/instructors" },
      // The studio directory index. `/studia` is a separate first segment from `/studio`,
      // so it cannot be caught by the `/studio/...` rules below and needs its own entry.
      { source: "/studia", destination: "/studios" },
      // Claim and removal hang off the directory index, not off an individual studio,
      // because they must work for a listing that has no page and therefore no slug.
      { source: "/studia/:path*", destination: "/studios/:path*" },
      { source: "/instruktor/dodaj", destination: "/instructor/dodaj" },
      { source: "/instruktor/dodaj/:path*", destination: "/instructor/dodaj/:path*" },
      { source: "/instruktor/:slug", destination: "/instructor/:slug" },
      { source: "/instruktor/:slug/grafik", destination: "/instructor/:slug/schedule" },
      { source: "/instruktor/:slug/przejmij", destination: "/instructor/:slug/claim" },
      { source: "/instruktor/:slug/zajecia", destination: "/instructor/:slug/classes" },
      // Public studio schedule route rename (grafik → schedule)
      { source: "/studio/:slug/grafik", destination: "/studio/:slug/schedule" },
      { source: "/studio/:slug/zajecia", destination: "/studio/:slug/classes" },
      {
        source: "/studio/:slug/zajecia/:classSlug",
        destination: "/studio/:slug/classes/:classSlug",
      },
    ];
  },
  async redirects() {
    const oldDomain = { type: "host", value: "(?:www\\.)?(?:wyjazdy|wydarzenia)\\.yoga" };
    const canonical = "https://joga.yoga";
    // Match exact legacy names before the section wildcards. Public /partner/:id
    // no longer exists. Leave unmapped profiles to the router's real 404.
    const moves = [
      { source: "/workshops/sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/retreats/sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/wydarzenia/sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/wyjazdy/sitemap.xml", destination: "/sitemap.xml", permanent: true },
      { source: "/instructor/dodaj", destination: "/instruktor/dodaj", permanent: true },
      {
        source: "/instructor/:slug/claim",
        destination: "/instruktor/:slug/przejmij",
        permanent: true,
      },
      {
        source: "/instructor/dodaj/:path*",
        destination: "/instruktor/dodaj/:path*",
        permanent: true,
      },

      // Specific retreat redirects (renamed/replaced slugs)
      {
        source: "/:section(wyjazdy|retreats)/april-6-retreat-by-karina-krueger",
        destination: "/wyjazdy/nepal",
        permanent: true,
      },
      {
        source:
          "/:section(wyjazdy|retreats)/podroz-w-glab-siebie-retreat-z-wykladami-thay-thien-sona-joga-i-medytacja",
        destination: "/wyjazdy/karkonosze",
        permanent: true,
      },
      // The former Partners landing is now served at the homepage.
      { source: "/partners", destination: "/", permanent: true },
      { source: "/wydarzenia/partners", destination: "/", permanent: true },
      { source: "/wyjazdy/partners", destination: "/", permanent: true },
      { source: "/workshops/partners", destination: "/", permanent: true },
      { source: "/retreats/partners", destination: "/", permanent: true },
      // Old English paths → Polish paths (bare + wildcard, explicit for RSC reliability)
      { source: "/workshops", destination: "/wydarzenia", permanent: true },
      {
        source: "/workshops/:path((?!(?:partner|organizer)/[^/]+$).*)",
        destination: "/wydarzenia/:path*",
        permanent: true,
      },
      { source: "/retreats", destination: "/wyjazdy", permanent: true },
      {
        source: "/retreats/:path((?!(?:partner|organizer)/[^/]+$).*)",
        destination: "/wyjazdy/:path*",
        permanent: true,
      },
      { source: "/classes", destination: "/zajecia", permanent: true },
      { source: "/classes/:path*", destination: "/zajecia/:path*", permanent: true },
    ];
    return [
      // XML locations submitted for wyjazdy.yoga before the platform migration.
      {
        source: "/:file(sitemap-tag|sitemap-index-1).xml",
        has: [{ type: "host", value: "(?:www\\.)?wyjazdy\\.yoga" }],
        destination: canonical + "/sitemap.xml",
        permanent: true,
      },
      {
        source: "/sitemap.xml",
        has: [{ type: "host", value: "(?:www\\.)?wiedza\\.joga\\.yoga" }],
        destination: canonical + "/sitemap.xml",
        permanent: true,
      },
      // Resolve both host and path in a single redirect on the retired domains.
      ...moves.map((rule) => ({
        ...rule,
        has: [oldDomain],
        destination: canonical + rule.destination,
      })),
      {
        // The proxy normalizes blog pagination and historical article slugs.
        source:
          "/:path((?!blog(?:/|$)|(?:(?:workshops|retreats|wydarzenia|wyjazdy)/)?(?:partner|organizer)/[^/]+$).*)",
        has: [oldDomain],
        destination: canonical + "/:path*",
        permanent: true,
      },
      ...moves,
    ];
  },
};

/**
 * Prototype workbench (`.plans/proto-workbench/`, T01).
 *
 * The dev-only prototype shell lives in `src/app/(proto)/` and its route files are named
 * `page.proto.tsx` / `layout.proto.tsx`. App Router discovery globs `page.{ext}` and
 * `layout.{ext}` off `pageExtensions`, so those files are routes ONLY while `"proto.tsx"`
 * is in this list — which is only during `next dev`. In every other phase they are inert
 * files nothing imports, so `/proto` does not exist in a production build and the variant
 * modules are never bundled.
 *
 * Keyed on `phase` rather than `NODE_ENV`: the phase argument is passed by Next itself
 * (`normalizeConfig` in `next/dist/server/config-shared.js`) and cannot be out of date or
 * set by a caller, whereas NODE_ENV depends on when the CLI happens to assign it.
 *
 * The four default extensions are written out in full on purpose: supplying `pageExtensions`
 * REPLACES the default list (`next/dist/server/config-shared.js`) rather than extending it,
 * so dropping one here would silently unroute part of the product.
 */
export default function config(phase) {
  const isDevServer = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    ...nextConfig,
    pageExtensions: ["tsx", "ts", "jsx", "js", ...(isDevServer ? ["proto.tsx"] : [])],
  };
}
