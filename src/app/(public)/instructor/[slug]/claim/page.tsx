import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { InstructorClaim } from "@/components/page-contents/instructor/components/InstructorClaim";
import { instructorClaimContact, instructorClaimSlug } from "@/lib/instructorClaim";

export const metadata: Metadata = {
  title: "Dostęp do profilu nauczyciela | joga.yoga",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function InstructorClaimPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  await connection();
  const slug = instructorClaimSlug((await params).slug);
  if (!slug) notFound();
  const { code } = await searchParams;
  const ticket = typeof code === "string" ? code : undefined;
  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-10 md:py-16">
      <Link
        href={`/instruktor/${encodeURIComponent(slug)}`}
        className="text-sm text-zinc-600 underline underline-offset-4"
      >
        Wróć do profilu
      </Link>
      <InstructorClaim
        key={`${slug}:${ticket ?? ""}`}
        slug={slug}
        ticket={ticket}
        contact={instructorClaimContact(slug)}
      />
    </main>
  );
}
