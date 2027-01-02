"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import {
  buildCookieConsent,
  COOKIE_SETTINGS_OPEN_EVENT,
  getStoredCookieConsent,
  saveCookieConsent,
} from "@/lib/cookieConsent";
import {
  buildMixpanelProfile,
  identifyMixpanelUser,
  syncMixpanelAnalyticsConsent,
} from "@/lib/mixpanelClient";

const CookieSettingsModal = dynamic(() =>
  import("./CookieSettingsModal").then((module) => module.CookieSettingsModal),
);

export function CookieConsentManager() {
  const { user } = useAuth();
  const [isBannerOpen, setIsBannerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(true);

  useEffect(() => {
    const storedConsent = getStoredCookieConsent();
    if (!storedConsent?.decided) {
      setIsBannerOpen(true);
      return;
    }

    setAnalyticsEnabled(storedConsent.analytics);
    setMarketingEnabled(storedConsent.marketing);
  }, []);

  useEffect(() => {
    const handleOpenSettings = () => {
      const storedConsent = getStoredCookieConsent();
      if (storedConsent) {
        setAnalyticsEnabled(storedConsent.analytics);
        setMarketingEnabled(storedConsent.marketing);
      }

      setIsBannerOpen(false);
      setIsSettingsOpen(true);
    };

    window.addEventListener(COOKIE_SETTINGS_OPEN_EVENT, handleOpenSettings);

    return () => {
      window.removeEventListener(COOKIE_SETTINGS_OPEN_EVENT, handleOpenSettings);
    };
  }, []);

  const saveConsent = ({ analytics, marketing }: { analytics: boolean; marketing: boolean }) => {
    const consent = buildCookieConsent({ analytics, marketing });
    saveCookieConsent(consent);
    syncMixpanelAnalyticsConsent(consent.analytics, { trackDecision: true });

    if (consent.analytics && user) {
      identifyMixpanelUser(user.id, buildMixpanelProfile(user));
    }

    setAnalyticsEnabled(consent.analytics);
    setMarketingEnabled(consent.marketing);
    setIsBannerOpen(false);
    setIsSettingsOpen(false);
  };

  const consentButtonClass =
    "h-auto min-h-11 w-full min-w-0 whitespace-normal rounded-xl px-1.5 text-base font-semibold focus-visible:border-transparent focus-visible:ring-0 focus-visible:shadow-[inset_0_0_0_2px_#E5E7EB,0_0_0_2px_#2F3136]";

  const handleSettingsOpenChange = (open: boolean) => {
    setIsSettingsOpen(open);
    if (open) {
      return;
    }

    const storedConsent = getStoredCookieConsent();
    if (!storedConsent?.decided) {
      setIsBannerOpen(true);
    }
  };

  return (
    <>
      {isBannerOpen ? (
        <div
          data-toast-anchor=""
          className="pointer-events-none fixed inset-x-0 bottom-3 z-50 px-3 sm:px-4"
        >
          <div className="pointer-events-auto mx-auto max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain wrap-anywhere rounded-2xl border border-gray-200 bg-gray-50 p-3 shadow-2xl sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 className="text-item-title font-semibold text-gray-900">Pliki cookie</h2>
              <Link href="/policy" prefetch={false} className="text-sm font-medium underline">
                Polityka prywatności
              </Link>
            </div>

            <p className="mt-1 text-reading text-gray-800">
              Pliki cookie i podobne technologie służą do obsługi strony, analizy ruchu oraz
              dopasowania treści i reklam. Ustawienia zmienisz w każdej chwili.
            </p>

            <div className="mt-3 grid grid-cols-[auto_auto] gap-2">
              <Button
                variant="default"
                className={consentButtonClass}
                onClick={() => saveConsent({ analytics: true, marketing: true })}
              >
                Zaakceptuj wszystko
              </Button>

              <Button
                variant="default"
                className={consentButtonClass}
                onClick={() => saveConsent({ analytics: false, marketing: false })}
              >
                Tylko niezbędne
              </Button>
            </div>

            <div className="mt-2 text-center">
              <button
                type="button"
                className="text-base font-semibold text-gray-900 underline decoration-1 underline-offset-2 hover:text-gray-700"
                onClick={() => {
                  setIsBannerOpen(false);
                  setIsSettingsOpen(true);
                }}
              >
                Zarządzaj preferencjami
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {isSettingsOpen && (
        <CookieSettingsModal
          open={isSettingsOpen}
          analyticsEnabled={analyticsEnabled}
          marketingEnabled={marketingEnabled}
          onOpenChange={handleSettingsOpenChange}
          onAnalyticsChange={setAnalyticsEnabled}
          onMarketingChange={setMarketingEnabled}
          onAcceptAll={() => saveConsent({ analytics: true, marketing: true })}
          onSaveSelected={() =>
            saveConsent({
              analytics: analyticsEnabled,
              marketing: marketingEnabled,
            })
          }
        />
      )}
    </>
  );
}
