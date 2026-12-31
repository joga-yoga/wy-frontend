import { Suspense } from "react";

import { CookieConsentManager } from "@/components/cookies/CookieConsentManager";
import { Footer } from "@/components/layout/Footer";
import { PublicHeader } from "@/components/layout/Header";
import { EventsFilterProvider } from "@/context/EventsFilterContext";

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <EventsFilterProvider>
      <Suspense fallback={null}>
        <PublicHeader />
      </Suspense>
      {children}
      <CookieConsentManager />
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </EventsFilterProvider>
  );
}
