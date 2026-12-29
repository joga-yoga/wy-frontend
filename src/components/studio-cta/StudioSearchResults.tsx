import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { axiosInstance } from "@/lib/axiosInstance";
import { manageListingPath } from "@/lib/directoryPaths";
import { writeNavigationOrigin } from "@/lib/navigation-origin";

import type { StudioCandidate } from "./StudioDiscovery";

export function StudioSearchResults({
  results,
  context,
  onRetry,
}: {
  results: StudioCandidate[] | "error" | null;
  context: URLSearchParams;
  onRetry: () => void;
}) {
  if (results === null) return <p>Szukamy studia…</p>;
  if (results === "error") {
    return (
      <div className="space-y-2">
        <p>Nie udało się sprawdzić katalogu. Spróbuj ponownie.</p>
        <Button type="button" variant="outline" onClick={onRetry}>
          Spróbuj ponownie
        </Button>
      </div>
    );
  }
  if (!results.length) {
    return (
      <div className="space-y-2">
        <p>Nie widzisz swojego studia? Sprawdź pisownię lub dodaj je samodzielnie.</p>
        <Button asChild variant="outline">
          <Link href={`/account/partner/studio/create?step=manual&${context}`}>
            Wpisz dane ręcznie
          </Link>
        </Button>
      </div>
    );
  }

  const fromOffer = context.get("from") === "offer";
  const offer = fromOffer ? "?from=offer" : "";
  return (
    <div className="space-y-3">
      <ul className="max-h-72 space-y-2 overflow-y-auto">
        {results.map((item) => (
          <li
            key={`${item.kind}:${item.id}`}
            className="space-y-2 break-words rounded-xl border bg-white p-3"
          >
            <div>
              <p className="text-base font-medium">{item.name}</p>
              <p>{[item.city, item.address].filter(Boolean).join(" · ")}</p>
            </div>
            {item.action === "managed" ? (
              <p>
                Ktoś już zarządza tym profilem. Jeśli to Twoja szkoła,{" "}
                <Link className="underline" href="/contact">
                  skontaktuj się z nami
                </Link>
                .
              </p>
            ) : item.action === "edit" ? (
              <>
                <p>Twój profil</p>
                <Button asChild variant="outline">
                  <Link
                    href={`/account/partner/studio/${encodeURIComponent(item.id)}/edit${offer}`}
                  >
                    Edytuj dane studia
                  </Link>
                </Button>
              </>
            ) : (
              <>
                <p>Profil dostępny</p>
                {item.kind === "directory" ? (
                  <Button asChild variant="green">
                    <Link
                      href={manageListingPath(item.id) + offer}
                      prefetch={false}
                      onNavigate={() =>
                        writeNavigationOrigin(
                          manageListingPath(item.id),
                          fromOffer ? "/account/partner/offer" : "/studio/dodaj",
                        )
                      }
                    >
                      To moje studio
                    </Link>
                  </Button>
                ) : (
                  <StudioDraftButton id={item.id} fromOffer={fromOffer} />
                )}
              </>
            )}
          </li>
        ))}
      </ul>
      {results.length > 1 && <p>Prowadzisz kilka miejsc? Wybierz najpierw jedną lokalizację.</p>}
      {results.some((item) => item.action === "claim") && (
        <p>Sprawdź, co warto poprawić. Sam podgląd niczego nie publikuje.</p>
      )}
    </div>
  );
}

function StudioDraftButton({ id, fromOffer }: { id: string; fromOffer: boolean }) {
  const router = useRouter();
  const [busy, startTransition] = useTransition();
  const [draftError, setDraftError] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  // Only directory IDs are valid on /studia/przejmij. Native studios use the existing draft API.
  function openStudioDraft() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setDraftError(false);
    startTransition(async () => {
      try {
        const { data } = await axiosInstance.post<{ public_token: string }>(
          "/studio-setup/drafts",
          { kind: "studio", id },
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        if (!data?.public_token?.trim()) throw new Error("Missing draft token");
        router.push(
          `/account/partner/studio/create?draft=${encodeURIComponent(data.public_token)}${fromOffer ? "&from=offer" : ""}`,
        );
      } catch {
        request.current = null;
        if (!controller.signal.aborted) setDraftError(true);
      }
    });
  }

  return (
    <>
      <Button type="button" variant="green" disabled={busy} onClick={openStudioDraft}>
        To moje studio
      </Button>
      {draftError && <p role="alert">Nie udało się otworzyć profilu. Spróbuj ponownie.</p>}
    </>
  );
}
