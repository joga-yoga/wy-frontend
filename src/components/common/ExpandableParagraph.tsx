"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type Props = {
  text: string;
  clamp: "line-clamp-3" | "line-clamp-4" | "line-clamp-5";
  className?: string;
};

/** Long profile descriptions can start overflowing after fonts load or the reader enlarges text. */
export function ExpandableParagraph({ text, clamp, className }: Props) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expandedText, setExpandedText] = useState<string>();
  const [canExpand, setCanExpand] = useState(false);
  const expanded = expandedText === text;

  useEffect(() => {
    const paragraph = ref.current;
    if (!paragraph || expanded) return;

    const measure = () => {
      // Ignore glyphs that extend just beyond the line box.
      const lineHeight = parseFloat(getComputedStyle(paragraph).lineHeight);
      setCanExpand(paragraph.scrollHeight - paragraph.clientHeight > lineHeight / 2);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(paragraph);
    document.fonts.addEventListener("loadingdone", measure);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", measure);
    };
  }, [text, expanded]);

  return (
    <>
      <p
        ref={ref}
        className={cn("wrap-anywhere text-reading text-gray-700", className, !expanded && clamp)}
      >
        {text}
      </p>
      {!expanded && canExpand && (
        <button
          type="button"
          onClick={() => setExpandedText(text)}
          className="mt-2 text-reading font-medium text-gray-700 underline underline-offset-2"
        >
          Czytaj dalej
        </button>
      )}
    </>
  );
}
