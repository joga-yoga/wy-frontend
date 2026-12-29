"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Input } from "@/components/ui/input";
import { axiosInstance } from "@/lib/axiosInstance";

import { StudioSearchResults } from "./StudioSearchResults";

export type StudioIdentity = { kind: "studio" | "directory"; id: string };
export type StudioCandidate = StudioIdentity & {
  name: string;
  city: string | null;
  address: string | null;
  action: "claim" | "edit" | "managed";
};

const question = "Czy Twoje studio jest już w katalogu?";

export function StudioDiscovery() {
  const params = useSearchParams();
  const fromOffer = params.get("from") === "offer";
  const [query, setQuery] = useState(params.get("name") ?? "");
  const term = query.trim();
  const context = new URLSearchParams({
    ...(term ? { name: term } : {}),
    ...(fromOffer ? { from: "offer" } : {}),
  });

  return (
    <section
      className="w-full space-y-4 rounded-2xl bg-zinc-50 p-4 text-left text-zinc-700 sm:p-6"
      aria-label={question}
    >
      <h1 className="text-2xl font-semibold">{question}</h1>
      <p>
        Wpisz nazwę i sprawdź adres. Jeśli znajdziesz swoją szkołę, zacznij od tego, co już o niej
        wiemy.
      </p>
      <label className="block text-sm font-medium">
        Nazwa studia
        <Input
          className="mt-1 bg-white"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoComplete="off"
          placeholder="Wpisz co najmniej 3 znaki"
        />
      </label>
      <div aria-live="polite" className="text-sm empty:hidden">
        {term.length >= 3 && <SearchResults key={term} term={term} context={context} />}
      </div>
      <Link
        className="inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4"
        href={`/account/partner/studio/import/fitssey${context.size ? `?${context}` : ""}`}
      >
        Korzystam z Fitssey <ArrowRight aria-hidden className="size-4" />
      </Link>
    </section>
  );
}

function SearchResults({ term, context }: { term: string; context: URLSearchParams }) {
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<StudioCandidate[] | "error" | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      axiosInstance
        .get<StudioCandidate[]>("/studio-setup/search", {
          params: { q: term },
          signal: controller.signal,
        })
        .then(({ data }) => {
          if (!controller.signal.aborted) setResults(Array.isArray(data) ? data : "error");
        })
        .catch(() => {
          if (!controller.signal.aborted) setResults("error");
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, attempt]);

  return (
    <StudioSearchResults
      results={results}
      context={context}
      onRetry={() => {
        setResults(null);
        setAttempt((value) => value + 1);
      }}
    />
  );
}
