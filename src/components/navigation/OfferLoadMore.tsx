"use client";

import { Button } from "@/components/ui/button";

export function OfferLoadMore({
  href,
  busy,
  onLoad,
}: {
  href: string | null;
  busy: boolean;
  onLoad: () => void;
}) {
  if (!href || busy) {
    return (
      <Button size="lg" onClick={onLoad} disabled={busy}>
        {busy ? "Ładowanie..." : "Pokaż więcej"}
      </Button>
    );
  }
  return (
    <Button size="lg" asChild>
      <a
        href={href}
        rel="next"
        onClickCapture={(event) => {
          if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          // Intercept before the document click listener starts a navigation-only progress bar.
          event.stopPropagation();
          onLoad();
        }}
      >
        Pokaż więcej
      </a>
    </Button>
  );
}
