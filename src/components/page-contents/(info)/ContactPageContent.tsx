"use client";

import { isAxiosError } from "axios";
import React, { useRef, useState } from "react";

import { useContactProof } from "@/components/contact/useContactProof";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { axiosInstance } from "@/lib/axiosInstance";
import { PROJECT_SEO } from "@/lib/seo";

interface ContactPageContentProps {
  eventId?: string;
  instructor?: string;
}

export const ContactPageContent: React.FC<ContactPageContentProps> = ({ eventId, instructor }) => {
  const isTakeoverFlow = Boolean(eventId);

  const pageTitle = instructor
    ? "Dostęp do profilu"
    : isTakeoverFlow
      ? `Przejęcie i edycja wyjazdu lub wydarzenia`
      : "Kontakt";
  const pageDescription = isTakeoverFlow
    ? `Wyjazd lub Wydarzenie zostało opublikowany na naszej platformie i chcesz przejąć nad nim kontrolę? Wypełnij formularz. Po weryfikacji skontaktujemy się z Tobą i pomożemy przypisać do Twojego konta.`
    : `Twoja wiadomość zostanie przesłana przez bezpieczne połączenie (SSL) i trafi bezpośrednio do zespołu joga.yoga. Zostaw w wiadomości preferowany sposób kontaktu - e-mail, telefon (WhatsApp) lub social media itd.`;

  return (
    <div className="bg-gray-50 dark:bg-gray-900 py-12 px-4">
      <Card className="max-w-2xl mx-auto">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">{pageTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          {!instructor && (
            <p className="text-left text-gray-600 dark:text-gray-400 mb-6">{pageDescription}</p>
          )}
          <ContactForm eventId={eventId} instructor={instructor} />
        </CardContent>
      </Card>
    </div>
  );
};

export function ContactForm({
  eventId,
  instructor,
  initialEmail,
}: ContactPageContentProps & { initialEmail?: string }) {
  const [message, setMessage] = useState(
    instructor
      ? `Chcę zarządzać swoim profilem na joga.yoga. Proszę o pomoc w potwierdzeniu dostępu.\n${PROJECT_SEO.baseUrl}/instruktor/${instructor}`
      : "",
  );
  const [email, setEmail] = useState(initialEmail ?? "");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<"sent" | "error" | null>(null);
  const submittingRef = useRef(false);
  const { hostRef, prepare, resetProof, resetSubmission } = useContactProof();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || !email.trim() || !message.trim()) return;
    const website = new FormData(e.currentTarget as HTMLFormElement).get("website") || "";
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitResult(null);
    try {
      const formattedMessage = [
        eventId
          ? `Typ zgłoszenia: Przejęcie i edycja wyjazdu lub wydarzenia`
          : instructor
            ? "Typ zgłoszenia: Dostęp do profilu nauczyciela"
            : "Typ zgłoszenia: Kontakt",
        eventId ? `ID: ${eventId}` : null,
        "",
        "Wiadomość:",
        message.trim(),
      ]
        .filter(Boolean)
        .join("\n");

      const proof = website ? undefined : await prepare();
      await axiosInstance.post(
        "/utils/contact",
        {
          email: email.trim(),
          contact_info: phone.trim() || undefined,
          message: formattedMessage,
          website,
          altcha: proof?.altcha,
          submission_id: proof?.submission_id,
        },
        { timeout: 15_000 },
      );
      setEmail("");
      setPhone("");
      setMessage("");
      resetSubmission();
      setSubmitResult("sent");
    } catch (err) {
      // Refreshing a proof must keep the original message identity after a lost response.
      if (isAxiosError(err) && err.response?.status === 400) resetProof();
      if (isAxiosError(err) && err.response?.status === 409) resetSubmission();
      setSubmitResult("error");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (instructor && submitResult === "sent") {
    return <p role="status">Dziękujemy za zgłoszenie. Odpowiemy e-mailem.</p>;
  }

  return (
    <>
      {instructor && (
        <p className="mb-4">
          Podaj adres e-mail. Napiszemy Ci, jak potwierdzić, że to Twój profil.
        </p>
      )}
      <div ref={hostRef} hidden aria-hidden="true" inert />
      <form
        onSubmit={handleSubmit}
        onFocus={() => {
          void prepare().catch(() => undefined);
        }}
        className="space-y-4"
      >
        <div hidden aria-hidden="true" inert>
          <input type="text" name="website" autoComplete="off" tabIndex={-1} />
        </div>
        <Input
          type="email"
          name="email"
          aria-label="Adres e-mail"
          autoComplete="email"
          maxLength={254}
          placeholder="Adres e-mail*"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          readOnly={submitting}
        />
        {!instructor && (
          <Input
            type="tel"
            name="phone"
            aria-label="Telefon (opcjonalnie)"
            autoComplete="tel"
            maxLength={300}
            placeholder="Telefon (opcjonalnie)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            readOnly={submitting}
          />
        )}
        <Textarea
          name="message"
          aria-label="Wiadomość"
          maxLength={9500}
          placeholder="Opisz swoją sprawę*"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={5}
          required
          readOnly={submitting}
        />
        {submitResult && (
          <p role="status" className="text-sm text-center text-gray-600 dark:text-gray-400">
            {submitResult === "sent"
              ? "Dziękujemy! Wiadomość została wysłana."
              : "Nie udało się wysłać wiadomości. Spróbuj ponownie później."}
          </p>
        )}
        <Button
          type="submit"
          variant={instructor ? "green" : "default"}
          size={instructor ? "cta" : "default"}
          className="w-full"
          disabled={submitting || !email.trim() || !message.trim()}
        >
          {instructor ? "Wyślij prośbę" : "Wyślij wiadomość"}
        </Button>
      </form>
    </>
  );
}
