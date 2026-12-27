import type { Metadata } from "next";
import { connection } from "next/server";

import { PartnersPageContent } from "@/components/page-contents/(info)/partners/PartnersPageContent";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  project: "workshops",
  title: "Wyjazdy z jogą, warsztaty, kursy i studia jogi | joga.yoga",
  description:
    "Znajdź wyjazd z jogą, warsztaty, kurs lub studio w swoim mieście. Prowadzisz zajęcia? Dodaj wydarzenie i pokaż swój grafik na joga.yoga.",
  path: "/",
});

export default async function HomePage() {
  await connection();
  return <PartnersPageContent />;
}
