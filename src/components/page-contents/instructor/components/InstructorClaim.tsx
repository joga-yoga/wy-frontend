"use client";

import { isAxiosError } from "axios";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { clearAuthStorage } from "@/lib/auth/logoutChain";
import { axiosInstance } from "@/lib/axiosInstance";
import { resetMixpanelUser } from "@/lib/mixpanelClient";

type ClaimView = {
  state: "available" | "sent" | "manual" | "claimed" | "owner";
  name: string;
  masked_email?: string;
  instructor_id?: string;
};

function editor(id: string) {
  return `/account/partner/instructors/${encodeURIComponent(id)}/edit`;
}

interface InstructorClaimProps {
  slug: string;
  inDialog?: boolean;
  ticket?: string;
}

export function InstructorClaim({ slug, inDialog, ticket }: InstructorClaimProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const profile = `/instruktor/${encodeURIComponent(slug)}`;
  const api = `/public/instructors/${encodeURIComponent(slug)}/claim`;
  const next = `${profile}/przejmij?code=${encodeURIComponent(ticket ?? "")}`;
  const login = `/account/login?next=${encodeURIComponent(next)}`;
  const claimPath = `/account/partner/instructors/claim/${encodeURIComponent(slug)}`;
  const registration = user ? claimPath : `/account/login?next=${encodeURIComponent(claimPath)}`;
  const [view, setView] = useState<ClaimView>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    if (loading) return;
    if (ticket && !userId) {
      router.replace(login);
      return;
    }
    const controller = new AbortController();
    axiosInstance
      .get<ClaimView>(api, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setView(data);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        setError(
          isAxiosError(e) && e.response?.status === 404
            ? "Ten profil nie jest już dostępny."
            : "Nie udało się otworzyć profilu. Spróbuj ponownie.",
        );
      });
    return () => controller.abort();
  }, [api, loading, login, router, ticket, userId]);

  const confirm = Boolean(ticket && !expired);
  const offerRegistration =
    view?.state === "manual" || view?.state === "sent" || (view?.state === "available" && !confirm);
  const Title = inDialog ? DialogTitle : "h1";

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { data } = await axiosInstance.post<ClaimView>(
        api + (confirm ? "/confirm" : "/request"),
        confirm ? { ticket } : undefined,
      );
      if (data.state === "owner" && data.instructor_id) {
        // Reload the account too: this can be the person's first partner profile.
        window.location.replace(editor(data.instructor_id));
        return;
      }
      setView(data);
    } catch (e) {
      const status = isAxiosError(e) ? e.response?.status : undefined;
      if (status === 403) {
        setError("Użyj konta z adresem e-mail, na który przyszedł link.");
      } else if (status === 410 || status === 422) {
        setExpired(true);
        setError("Ten link już nie działa. Poproś o nowy.");
      } else if (status === 409 || status === 404) {
        setView(undefined);
        setError(
          isAxiosError(e) && e.response?.data?.detail === "existing_profile"
            ? "To konto jest już powiązane z innym profilem nauczyciela."
            : "Dostęp do profilu się zmienił.",
        );
      } else {
        setError("Nie udało się połączyć. Spróbuj ponownie.");
      }
    } finally {
      setBusy(false);
    }
  }

  function changeAccount() {
    resetMixpanelUser();
    clearAuthStorage();
    window.location.replace(login);
  }

  return (
    <>
      <Title className="break-words pr-6 text-2xl font-semibold leading-tight">
        {view?.name ?? "Dostęp do profilu"}
      </Title>
      <div className="space-y-4 text-zinc-700" aria-live="polite">
        {!view && !error && <p>Otwieramy profil…</p>}
        {error && <p role="alert">{error}</p>}
        {view?.state === "available" && (
          <>
            {confirm ? (
              <p>
                Potwierdź, że to Twój profil. Powiążemy go z kontem{" "}
                <strong className="break-all">{user?.email}</strong>.
              </p>
            ) : (
              <p>
                Wyślemy link potwierdzający na adres
                <strong className="mt-1 block break-all text-lg text-zinc-900">
                  {view.masked_email}
                </strong>
              </p>
            )}
            <Button className="w-full" variant="green" size="cta" disabled={busy} onClick={submit}>
              {busy ? "Chwileczkę…" : confirm ? "Potwierdź i edytuj profil" : "Wyślij link"}
            </Button>
            {confirm && (
              <button
                type="button"
                className="text-sm underline underline-offset-4"
                onClick={changeAccount}
                disabled={busy}
              >
                Zmień konto
              </button>
            )}
          </>
        )}
        {view?.state === "sent" && (
          <p>
            Sprawdź pocztę pod adresem
            <strong className="my-1 block break-all text-lg text-zinc-900">
              {view.masked_email}
            </strong>
            Link jest ważny przez godzinę.
          </p>
        )}
        {view?.state === "claimed" && <p>Ten profil jest już powiązany z kontem.</p>}
        {view?.state === "owner" && view.instructor_id && (
          <Button className="w-full" variant="green" size="cta" asChild>
            <Link href={editor(view.instructor_id)}>Edytuj profil</Link>
          </Button>
        )}
        {offerRegistration && (
          <p className="text-center text-base leading-snug text-zinc-600">
            {view?.state !== "manual" && (
              <span className="block">Nie masz dostępu do tej skrzynki?</span>
            )}
            <Link
              href={registration}
              prefetch={false}
              className="font-semibold text-brand-green-700 underline underline-offset-4"
            >
              {user ? "Edytuj profil" : "Załóż konto"}
            </Link>
            {!user && ", aby edytować profil. Numer telefonu potwierdzisz przy zapisie."}
          </p>
        )}
      </div>
    </>
  );
}
