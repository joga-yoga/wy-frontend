import type { Metadata } from "next";

import { InstructorCtaPageContent } from "@/components/instructor-cta/InstructorCtaPageContent";

export const metadata: Metadata = {
  title: "Stwórz stronę nauczyciela jogi | joga.yoga",
  description:
    "Wygeneruj bez rejestracji szkic strony nauczyciela jogi, sprawdź znalezione informacje i opublikuj swój profil na joga.yoga.",
  alternates: {
    canonical: "/instruktor/dodaj",
  },
  openGraph: {
    title: "Stwórz stronę nauczyciela jogi | joga.yoga",
    description:
      "Wygeneruj bez rejestracji szkic strony nauczyciela jogi i zobacz, jak może wyglądać Twój profil.",
    url: "/instruktor/dodaj",
  },
};

export default function InstructorCtaPage() {
  return <InstructorCtaPageContent />;
}
