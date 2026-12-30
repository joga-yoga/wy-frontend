import type { Metadata } from "next";
import { Suspense } from "react";

import { CookieConsentManager } from "@/components/cookies/CookieConsentManager";
import { Footer } from "@/components/layout/Footer";
import { PartnersPageContent } from "@/components/page-contents/(info)/partners/PartnersPageContent";
import { buildPageMetadata, PROJECT_SEO } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(PROJECT_SEO.baseUrl),
  ...buildPageMetadata({
    project: "workshops",
    title: "Wyjazdy z jogą, warsztaty, kursy i studia jogi | joga.yoga",
    description:
      "Znajdź wyjazd z jogą, warsztaty, kurs lub studio w swoim mieście. Prowadzisz zajęcia? Dodaj wydarzenie i pokaż swój grafik na joga.yoga.",
    path: "/",
  }),
};

// Render the hero in the initial document. The calendar layout has a shared
// loading boundary, motion header and filters that the homepage never displays.
export default function HomePage() {
  return (
    <>
      <PartnersPageContent />
      <CookieConsentManager />
      <Suspense fallback={null}>
        <Footer isHome />
      </Suspense>
    </>
  );
}
