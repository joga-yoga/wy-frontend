"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { useToast } from "@/hooks/use-toast";
import { getRandomDefaultImageId } from "@/lib/getRandomDefaultImageId";
import {
  clearPendingEventImport,
  PendingEventImportKind,
  readPendingEventImport,
} from "@/lib/pendingEventImport";
import type { EventFormData } from "@/lib/schemas/event";

import { EventForm } from "./EventForm";
import { EventDashboardSidebar } from "./EventForm/components/EventDashboardSidebar";
import { OfferCreationPanel } from "./OfferCreationPanel";

type Draft = Partial<EventFormData>;

export function CreateEvent({ kind }: { kind: PendingEventImportKind }) {
  const router = useRouter();
  const params = useSearchParams();
  const [form, setForm] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialUrl, setInitialUrl] = useState<string>();
  const { toast } = useToast();

  useEffect(() => {
    if (params.get("duplicate") === "true") {
      try {
        const saved = sessionStorage.getItem("duplicateEventData");
        if (saved) {
          setForm(JSON.parse(saved));
          sessionStorage.removeItem("duplicateEventData");
        }
      } catch {
        toast({
          title: "Błąd",
          description: "Nie udało się załadować danych zduplikowanej oferty.",
          variant: "destructive",
        });
      }
    } else if (params.get("source") === "url") {
      setInitialUrl(readPendingEventImport(kind) ?? "");
    }
  }, [params, kind, toast]);

  if (!form) {
    return (
      <OfferCreationPanel<Draft>
        key={initialUrl ?? "options"}
        initialUrl={initialUrl}
        onBack={
          kind === "workshop" && params.get("source") === "url"
            ? () => router.replace("/wydarzenia/dodaj")
            : undefined
        }
        kind={kind}
        onManual={() => setForm({})}
        onGenerated={(draft, mode) => {
          if (mode === "url") clearPendingEventImport(kind);
          setForm({
            ...draft,
            currency: draft.currency ?? null,
            language: draft.language ?? "",
            program: (draft.program ?? []).map((day) => ({
              ...day,
              imageId: getRandomDefaultImageId(),
            })),
          });
        }}
      />
    );
  }

  const editor = <EventForm mode={kind} initialData={form} onLoadingChange={setLoading} />;
  return (
    <div className="flex flex-col md:flex-row">
      <EventDashboardSidebar isLoading={loading} />
      {kind === "workshop" ? <div className="flex-1">{editor}</div> : editor}
    </div>
  );
}
