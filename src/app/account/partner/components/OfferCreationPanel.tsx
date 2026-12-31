"use client";

import { ArrowLeft, Loader2, PencilIcon } from "lucide-react";
import { useState } from "react";
import { AiOutlineLink } from "react-icons/ai";
import { IoSparkles } from "react-icons/io5";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { axiosInstance } from "@/lib/axiosInstance";
import { isValidEventSourceUrl } from "@/lib/pendingEventImport";

const names = {
  retreat: ["wyjazd", "wyjazdu"],
  workshop: ["wydarzenie", "wydarzenia"],
  course: ["kurs", "kursu"],
} as const;

type Mode = "prompt" | "url";

interface Props<T> {
  kind: keyof typeof names;
  initialUrl?: string;
  onBack?: () => void;
  onGenerated: (data: T, mode: Mode) => void;
  onManual: () => void;
}

export function OfferCreationPanel<T>({
  kind,
  initialUrl,
  onBack,
  onGenerated,
  onManual,
}: Props<T>) {
  const [mode, setMode] = useState<Mode | null>(initialUrl === undefined ? null : "url");
  const [values, setValues] = useState({ prompt: "", url: initialUrl ?? "" });
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const [name, genitive] = names[kind];

  async function generate(source: Mode) {
    const value = values[source];
    if (!value.trim() || (source === "url" && !isValidEventSourceUrl(value))) {
      toast({
        title: "Błąd",
        description: !value.trim()
          ? "Pole nie może być puste."
          : "Wpisz prawidłowy adres URL (np. https://example.com)",
        variant: "destructive",
      });
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.append(source, value);
      const response = await axiosInstance.post<T>(`/${kind}s/generate/${source}`, body);
      onGenerated(response.data, source);
    } catch {
      toast({
        title: "Błąd",
        description:
          source === "url"
            ? `Nie udało się wygenerować danych ${genitive} z tego linku. Spróbuj z innym linkiem.`
            : `Nie udało się wygenerować danych ${genitive}. Spróbuj ponownie.`,
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container max-w-4xl mx-auto py-10 px-4 md:px-10">
      {!mode ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[
            {
              title: "PROMPT",
              Icon: IoSparkles,
              description: `Wklej opis ${genitive}, a AI uzupełni formularz na jego podstawie.`,
              select: () => setMode("prompt"),
            },
            {
              title: "LINK",
              Icon: AiOutlineLink,
              description: "Wklej link do strony, a AI uzupełni formularz na podstawie jej treści.",
              select: () => setMode("url"),
            },
            {
              title: "RĘCZNIE",
              Icon: PencilIcon,
              description: `Utwórz ${name} od podstaw, wypełniając wszystkie pola formularza ręcznie.`,
              select: onManual,
            },
          ].map(({ title, Icon, description, select }) => (
            <Card
              key={title}
              className="hover:shadow-lg transition-shadow flex flex-col justify-between"
            >
              <CardHeader>
                <CardTitle className="flex items-center gap-2 mb-4 text-gray-600 font-semibold">
                  <Icon className="h-5 w-5" />
                  {title}
                </CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button size="action" onClick={select} className="w-full">
                  Wybierz
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div>
          <Button
            type="button"
            variant="ghost"
            onClick={onBack ?? (() => setMode(null))}
            disabled={busy}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Powrót
          </Button>
          <h1 className="text-3xl font-bold mb-2">
            {mode === "url" ? "Generuj z linku" : "Generuj z opisu"}
          </h1>
          <p className="mb-8 text-sm text-muted-foreground">
            {mode === "url"
              ? `Wklej adres URL strony ${genitive}.`
              : `Podaj kluczowe szczegóły ${genitive}.`}
          </p>
          <div className="space-y-4">
            <Label htmlFor={`event-${mode}`}>
              {mode === "url" ? "URL" : "Opis"} {genitive}
            </Label>
            {mode === "url" ? (
              <Input
                id="event-url"
                placeholder={`https://przykladowa-strona.com/${name}`}
                value={values.url}
                onChange={(event) => setValues({ ...values, url: event.target.value })}
                disabled={busy}
              />
            ) : (
              <Textarea
                id="event-prompt"
                rows={6}
                value={values.prompt}
                onChange={(event) => setValues({ ...values, prompt: event.target.value })}
                disabled={busy}
              />
            )}
            <Button size="action" onClick={() => generate(mode)} className="w-full" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generowanie...
                </>
              ) : (
                `Generuj dane ${genitive}`
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
