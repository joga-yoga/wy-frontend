"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/button";

const PREVIEW_SIZE = 6;

export function PricingNotes({ notes }: { notes?: string | null }) {
  const listId = useId();
  const [expanded, setExpanded] = useState(false);
  const lines = notes?.split("\n").filter((line) => line.trim()) ?? [];
  if (!lines.length) return null;

  return (
    <div className="mt-5">
      <h3 className="mb-2 text-m-sunscript-font text-gray-500">Uwagi do ceny</h3>
      <ul id={listId} role="list" className="space-y-2">
        {lines.slice(0, expanded ? lines.length : PREVIEW_SIZE).map((line, index) => (
          <li key={index} className="flex items-start gap-2.5 text-base leading-6 text-[#222222]">
            <span
              aria-hidden="true"
              className="mt-[0.6875rem] h-0.5 w-2 shrink-0 rounded-full bg-brand-green/80"
            />
            <span className="min-w-0 break-words">{line}</span>
          </li>
        ))}
      </ul>
      {lines.length > PREVIEW_SIZE && (
        <Button
          type="button"
          variant="ghost"
          className="px-0 text-brand-blue"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Pokaż mniej uwag" : "Pokaż wszystkie uwagi"}
        </Button>
      )}
    </div>
  );
}
