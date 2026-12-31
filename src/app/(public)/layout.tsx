import { Metadata } from "next";
import { Suspense } from "react";

import { PublicShell } from "@/components/layout/PublicShell";
import { PageSpinner } from "@/components/ui/page-spinner";
import { PROJECT_SEO } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(PROJECT_SEO.baseUrl),
  title: {
    default: "Wyjazdy i wydarzenia jogowe | joga.yoga",
    template: "%s",
  },
  description: "Aktualne wyjazdy jogowe, retrity i profile organizatorów.",
  openGraph: {
    siteName: PROJECT_SEO.siteName,
    description: "Aktualne wyjazdy jogowe, retrity i profile organizatorów.",
  },
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <PublicShell>
      <Suspense fallback={<PageSpinner />}>{children}</Suspense>
    </PublicShell>
  );
}
