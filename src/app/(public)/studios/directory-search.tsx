"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  cityMatchPath,
  DIRECTORY_QUERY_MAX_LENGTH,
  type DirectorySearchResults,
  parseDirectoryQuery,
  STUDIA_PATH,
  studioProfilePath,
} from "@/lib/directorySearch";
import { cn } from "@/lib/utils";

const INPUT_ID = "studio-search-query";
const LIST_ID = "studio-search-suggestions";
const SUGGESTION_DELAY_MS = 250;

type SuggestionState = { q: string; results: DirectorySearchResults | null };

export function DirectorySearch({ initialQuery = "" }: { initialQuery?: string }) {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(initialQuery);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [response, setResponse] = useState<SuggestionState | null>(null);
  const q = parseDirectoryQuery(value) ?? "";
  const requested = open && q.length >= 2;

  useEffect(() => {
    if (!requested) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const params = new URLSearchParams({ q });
      try {
        const res = await fetch("/api/directory/search?" + params, { signal: controller.signal });
        if (!res.ok) throw new Error("Suggestions unavailable");
        const results: DirectorySearchResults = await res.json();
        if (!controller.signal.aborted) setResponse({ q, results });
      } catch {
        if (!controller.signal.aborted) setResponse({ q, results: null });
      }
    }, SUGGESTION_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q, requested]);

  const current = requested && response?.q === q ? response : null;
  const cities = current?.results?.cities ?? [];
  const studios = current?.results?.studios ?? [];
  const groups = [
    {
      title: "Miasta",
      items: cities.map(({ slug, name }) => ({ href: cityMatchPath(slug), name, city: null })),
    },
    {
      title: "Studia",
      items: studios.map(({ slug, name, city }) => ({ href: studioProfilePath(slug), name, city })),
    },
  ];
  const options = groups.flatMap(({ items }) => items);
  const highlighted = options[active];
  const expanded = options.length > 0;
  let status = "";
  if (requested) {
    if (!current) status = "Szukamy…";
    else if (!current.results) status = "Podpowiedzi są chwilowo niedostępne.";
    else if (!expanded) status = "Nie znaleziono pasujących miast ani studiów.";
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    switch (event.key) {
      case "Escape":
        if (!open) return;
        event.preventDefault();
        setOpen(false);
        setActive(-1);
        break;
      case "ArrowDown":
      case "ArrowUp":
        if (q.length < 2) return;
        setOpen(true);
        if (!expanded) return;
        event.preventDefault();
        setActive((index) =>
          event.key === "ArrowDown"
            ? (index + 1) % options.length
            : index <= 0
              ? options.length - 1
              : index - 1,
        );
        break;
      case "Enter":
        if (!highlighted) return;
        event.preventDefault();
        setOpen(false);
        setActive(-1);
        router.push(highlighted.href);
        break;
    }
  }

  return (
    <form
      action={STUDIA_PATH}
      method="get"
      role="search"
      aria-label="Wyszukiwanie w katalogu studiów"
      className="space-y-2"
      onBlur={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setOpen(false);
        setActive(-1);
      }}
    >
      <label htmlFor={INPUT_ID} className="sr-only">
        Szukaj miasta lub studia
      </label>
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={INPUT_ID}
            name="q"
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={expanded}
            aria-controls={LIST_ID}
            aria-activedescendant={highlighted ? LIST_ID + "-" + active : undefined}
            autoComplete="off"
            enterKeyHint="search"
            maxLength={DIRECTORY_QUERY_MAX_LENGTH}
            value={value}
            ref={field}
            placeholder="Szukaj miasta lub studia"
            className="h-12 rounded-xl bg-background pr-11 pl-10 [&::-webkit-search-cancel-button]:hidden"
            onChange={(event) => {
              setValue(event.target.value);
              setResponse(null);
              setOpen(true);
              setActive(-1);
            }}
            onFocus={() => {
              if (value !== initialQuery) setOpen(true);
            }}
            onKeyDown={onKeyDown}
          />
          {value && (
            <button
              type="button"
              aria-label="Wyczyść wyszukiwanie"
              className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center rounded-xl text-muted-foreground"
              onClick={() => {
                setValue("");
                setOpen(false);
                setActive(-1);
                setResponse(null);
                field.current?.focus();
                if (initialQuery) router.push(STUDIA_PATH);
              }}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <Button type="submit" className="h-12 rounded-xl px-4 sm:px-6">
          Szukaj
        </Button>
      </div>
      <div
        id={LIST_ID}
        role="listbox"
        aria-label="Podpowiedzi wyszukiwania"
        hidden={!expanded}
        className="rounded-xl border border-border bg-background px-2 py-1"
      >
        {groups.map(
          ({ title, items }, group) =>
            items.length > 0 && (
              <div key={title} role="group" aria-label={title} className="py-1">
                <p
                  aria-hidden="true"
                  className="px-3 py-1 text-xs font-semibold text-muted-foreground"
                >
                  {title}
                </p>
                {items.map(({ href, name, city }, position) => {
                  const index = group === 0 ? position : cities.length + position;
                  return (
                    <a
                      key={href}
                      id={LIST_ID + "-" + index}
                      href={href}
                      role="option"
                      aria-selected={index === active}
                      tabIndex={-1}
                      onMouseDown={(event) => event.preventDefault()}
                      className={cn(
                        "flex min-h-11 flex-col justify-center rounded-lg px-3 py-1.5 hover:bg-muted",
                        index === active && "bg-muted",
                      )}
                    >
                      <span className="font-medium break-words">{name}</span>
                      {city && <span className="text-sm text-muted-foreground">{city}</span>}
                    </a>
                  );
                })}
              </div>
            ),
        )}
      </div>
      <p role="status" className={status ? "text-sm text-muted-foreground" : "sr-only"}>
        {status || (expanded ? "Liczba podpowiedzi: " + options.length : "")}
      </p>
    </form>
  );
}
