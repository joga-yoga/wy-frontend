"use client";

import { isAxiosError } from "axios";
import { Check, Info, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { loginRedirectHref, submitInquiry } from "@/lib/inquiries";

import type { EventDetail } from "../types";
import { OfferOrganizers } from "./OfferOrganizers";

const titles = {
  courses: "Zapytaj o kurs",
  retreats: "Zapytaj o wyjazd",
  workshops: "Zapytaj o wydarzenie",
};

interface ReservationModalProps {
  event: EventDetail;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  project: keyof typeof titles;
}

export function ReservationModal({ event, isOpen, onOpenChange, project }: ReservationModalProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const draftKey = "event-question:" + event.id;
  const available = !event.is_sold_out && event.can_contact_organizer !== false && event.is_public;

  // Restore only the draft submitted for login in this tab, never send on return.
  useEffect(() => {
    try {
      const draft = sessionStorage.getItem(draftKey);
      if (!draft) return;
      sessionStorage.removeItem(draftKey);
      setMessage(draft);
      onOpenChange(true);
    } catch {
      // Storage is optional for visitors who are already signed in.
    }
  }, [draftKey, onOpenChange]);

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!available || !message.trim() || loading || status !== "idle") return;
    setError("");
    if (!user) {
      try {
        sessionStorage.setItem(draftKey, message);
      } catch {
        setError("Nie udało się zachować wiadomości. Skopiuj ją przed zalogowaniem.");
        return;
      }
      router.push(loginRedirectHref(window.location.pathname + window.location.search));
      return;
    }
    setStatus("sending");
    try {
      await submitInquiry({
        kind: "question",
        event_id: event.id,
        preferred_contact: "e-mail",
        message: message.trim(),
      });
      setMessage("");
      setStatus("sent");
    } catch (err) {
      setStatus("idle");
      setError(
        isAxiosError(err) && err.response?.status === 409
          ? "Nie udało się przekazać wiadomości organizatorowi."
          : "Nie udało się wysłać wiadomości. Spróbuj ponownie.",
      );
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && status === "sending") return;
        if (open || status === "sent") setStatus("idle");
        setError("");
        onOpenChange(open);
      }}
    >
      <DialogContent
        keepMounted={available}
        closeLabel="Zamknij"
        initialFocus={false}
        className="max-h-[90dvh] overflow-y-auto rounded-3xl p-5 sm:max-w-[460px] sm:p-6"
      >
        {status === "sent" ? (
          <DialogHeader className="items-center py-4 sm:text-center">
            <Check
              aria-hidden
              className="mb-1 size-11 rounded-full bg-green-100 p-2.5 text-green-700"
            />
            <DialogTitle>Wiadomość wysłana</DialogTitle>
            <DialogDescription className="break-words">
              {event.title}
              <br />
              Zapytanie nie gwarantuje miejsca.
            </DialogDescription>
          </DialogHeader>
        ) : (
          <>
            <DialogHeader className="text-left">
              <DialogTitle className="pr-7 text-xl">
                {available ? titles[project] : "Kontakt z organizatorem"}
              </DialogTitle>
              <DialogDescription className="break-words">{event.title}</DialogDescription>
              <OfferOrganizers organizers={event.organizers} newTab />
            </DialogHeader>
            <div className="flex items-start gap-3 rounded-2xl bg-zinc-50 p-3.5 text-sm leading-5 text-zinc-700">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
              <p>
                {available
                  ? "Organizator nie udostępnia jeszcze płatności online. Możesz zapytać o miejsce i warunki rezerwacji."
                  : "Nie można tu opłacić udziału ani wpłacić zadatku. W sprawie rezerwacji skontaktuj się bezpośrednio z organizatorem."}
              </p>
            </div>
            {available && (
              <form onSubmit={send} className="grid min-w-0 gap-4">
                <label className="grid gap-2 text-sm font-medium">
                  Wiadomość do organizatora
                  <Textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    required
                    disabled={status === "sending"}
                    placeholder="Czy są jeszcze dwa wolne miejsca?"
                    className="min-h-28 resize-y font-normal placeholder:text-zinc-400"
                  />
                </label>
                {error && (
                  <p role="alert" className="text-sm text-red-700">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  disabled={!message.trim() || loading || status === "sending"}
                  size="cta"
                  variant="cta"
                  className="w-full text-base md:text-base"
                >
                  {status === "sending" ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Wysyłanie…
                    </>
                  ) : user ? (
                    "Wyślij"
                  ) : (
                    "Zaloguj się, aby wysłać"
                  )}
                </Button>
                <p className="break-words text-center text-xs leading-5 text-zinc-500">
                  {user ? (
                    <>
                      Adres do odpowiedzi: {user.email}
                      <br />
                      Klikając „Wyślij”, wyrażasz zgodę na przetwarzanie swoich danych osobowych w
                      celu obsługi zapytania, zgodnie z{" "}
                      <Link href="/policy" className="underline underline-offset-2">
                        Polityką prywatności
                      </Link>
                      .
                    </>
                  ) : (
                    <>
                      Zachowamy wiadomość na czas logowania.
                      <br />
                      <Link href="/policy" className="underline underline-offset-2">
                        Polityka prywatności
                      </Link>
                    </>
                  )}
                </p>
              </form>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
