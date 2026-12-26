"use client";

import { isAxiosError } from "axios";
import { ArrowRight, ArrowUpRight, MapPin, Smartphone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { axiosInstance } from "@/lib/axiosInstance";
import type { DirectoryStudioDetail } from "@/types/studio";

// Auth may finish before a streamed route hydrates. Match the server's initial render.
const subscribe = () => () => {};

export function ClaimStudioForm({ listing }: { listing: DirectoryStudioDetail }) {
  const router = useRouter();
  const { user, loading } = useAuth();
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const [navigating, startTransition] = useTransition();
  const [error, setError] = useState<"unavailable" | "retry" | null>(null);
  const location = [listing.address, listing.city].filter(Boolean).join(" · ");
  const unavailable = listing.is_managed || error === "unavailable";
  const waiting = busy || navigating;

  async function open() {
    if (inFlight.current || navigating || unavailable) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const { data } = await axiosInstance.post<{ public_token: string }>("/studio-setup/drafts", {
        kind: "directory",
        id: listing.external_id,
      });
      if (!data?.public_token?.trim()) throw new Error("Missing draft token");
      const destination = `/account/partner/studio/create?draft=${encodeURIComponent(data.public_token)}`;
      // The partner layout preserves this exact destination through authentication.
      startTransition(() => router.push(destination));
    } catch (cause) {
      const status = isAxiosError(cause) ? cause.response?.status : undefined;
      setError(status === 404 || status === 409 ? "unavailable" : "retry");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl px-5 py-5 md:py-10">
      <p className="text-sm font-semibold text-brand-green-700">Witaj w joga.yoga</p>
      <h1 className="text-h-middle mt-1 break-words text-gray-900">{listing.name}</h1>
      {location && (
        <p className="mt-1 flex items-start gap-2 text-gray-600">
          <MapPin aria-hidden className="mt-1 size-4 shrink-0" />
          {location}
        </p>
      )}
      <Link
        className="mt-2 inline-block py-2 text-sm underline underline-offset-4"
        href="/studio/dodaj"
      >
        To inny adres? Znajdź właściwe studio
      </Link>
      {unavailable ? (
        <p role="alert" className="mt-6 rounded-xl bg-gray-50 p-4">
          Nie możemy otworzyć tego profilu do edycji. Sprawdź adres studia lub skontaktuj się z
          nami.
        </p>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-4 rounded-2xl bg-gray-50 p-4">
            <Image
              src="/images/cta/studios/hero.webp"
              width={100}
              height={120}
              alt=""
              className="h-28 w-20 shrink-0 rounded-xl object-cover sm:w-24"
            />
            <div className="space-y-1">
              <h2 className="text-lg font-semibold leading-tight">Pokaż swoje studio</h2>
              <p className="text-sm leading-5 text-gray-700 sm:text-base">
                Dodaj logo, zdjęcia i linki do mediów społecznościowych. Sprawdź adres i ceny zajęć.
              </p>
            </div>
          </div>
          <p className="my-4 flex items-center gap-3 text-sm font-medium text-brand-green-700">
            <Smartphone aria-hidden className="size-5 shrink-0" />
            Przed publikacją profilu trzeba będzie potwierdzić numer telefonu.
          </p>
          {hydrated && !loading && !user && (
            <p className="mt-3 text-sm text-gray-600">
              Po zalogowaniu wrócisz do danych tego studia.
            </p>
          )}
          {error === "retry" && (
            <p role="alert" className="mt-3 text-red-700">
              Nie udało się otworzyć profilu. Spróbuj ponownie.
            </p>
          )}
          <Button
            type="button"
            variant="green"
            size="cta"
            className="mt-4 w-full"
            disabled={!hydrated || waiting || loading}
            onClick={() => void open()}
          >
            {waiting
              ? "Otwieramy profil…"
              : error
                ? "Spróbuj ponownie"
                : "Sprawdź i uzupełnij profil"}
            <ArrowRight className="size-4" aria-hidden />
          </Button>
          <Link
            href="https://joga.yoga/studio/zrodlo"
            target="_blank"
            rel="noopener noreferrer"
            prefetch={false}
            className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-gray-200 px-4 py-3 font-medium hover:bg-gray-50"
          >
            Zobacz przykładowy profil studia
            <ArrowUpRight aria-hidden className="size-5 shrink-0" />
          </Link>
        </>
      )}
      <div className="mt-5 flex items-center justify-between gap-3 text-sm text-gray-600">
        <Link className="underline underline-offset-4" href="/contact">
          Potrzebujesz pomocy?
        </Link>
        <Link className="underline underline-offset-4" href="/terms">
          Regulamin
        </Link>
      </div>
    </section>
  );
}
