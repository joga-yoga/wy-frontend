"use client";

import { useState } from "react";

import { OfferDescription } from "@/app/(public)/retreats/[slug]/components/OfferLayout";
import { withoutFinalPeriod } from "@/lib/offerText";

const LIMIT = 350;

function coursePreview(text: string) {
  if (text.trimEnd().length <= LIMIT) return text;

  // One extra character distinguishes a complete last word from a cut-off one.
  const excerpt = text.slice(0, LIMIT + 1);
  const sentence = excerpt.match(/^[\s\S]*[.!?…](?=\s)/)?.[0];
  if (sentence && sentence.length >= LIMIT * 0.8) return withoutFinalPeriod(sentence);

  const words = excerpt.replace(/\S+$/, "").trimEnd();
  return words ? words + "…" : text;
}

export const ExpandableDescription = ({ text }: { text: string }) => {
  const [expanded, setExpanded] = useState(false);
  const preview = coursePreview(text);

  return (
    <div>
      <OfferDescription text={expanded ? text : preview} />
      {preview !== text && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-reading font-medium text-brand-green-700 underline underline-offset-2"
        >
          {expanded ? "Pokaż mniej ↑" : "Czytaj więcej →"}
        </button>
      )}
    </div>
  );
};
