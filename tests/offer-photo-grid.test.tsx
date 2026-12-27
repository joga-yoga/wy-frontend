import assert from "node:assert/strict";
import test from "node:test";

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ??= "demo";

async function tiles(count: number, prioritizeCover = true) {
  const { PhotoGalleryGridPreview } = await import(
    "../src/components/custom/PhotoGallery/PhotoGalleryGridPreview"
  );

  const html = renderToStaticMarkup(
    <PhotoGalleryGridPreview
      images={Array.from({ length: count }, (_, n) => "sample" + n)}
      alt="Offer"
      onOpen={() => {}}
      prioritizeCover={prioritizeCover}
    />,
  );
  return html.match(/<img\b[^>]+>/g) ?? [];
}

test("only the shared offer cover is eager and both layouts select the same file", async () => {
  const grid = await tiles(8);
  assert.equal(grid.length, 4 + 5);
  const covers = grid.filter((tag) => tag.includes('alt="Offer 1"'));
  assert.equal(covers.length, 2);
  assert.equal(grid.filter((tag) => tag.includes('loading="eager"')).length, 2);
  for (const tag of covers) {
    assert.match(tag, /loading="eager"/);
    assert.match(tag, /fetchpriority="high"/i);
    assert.match(tag, /calc\(50vw - 18px\)/);
  }
  const sources = covers.map((tag) => tag.match(/srcset="([^"]+)"/i)?.[1]);
  assert.ok(sources[0]);
  assert.equal(sources[0], sources[1]);
  assert.match(sources[0], /384w/);
});

test("empty, single and non-offer previews retain their image behaviour", async () => {
  assert.equal((await tiles(0)).length, 0);
  assert.equal((await tiles(1)).length, 2);
  const otherGrid = await tiles(1, false);
  assert.equal(otherGrid.length, 2);
  for (const tag of otherGrid) {
    assert.match(tag, /sizes="50vw"/);
    assert.match(tag, /loading="lazy"/);
  }
});
