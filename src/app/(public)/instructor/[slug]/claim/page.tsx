import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { instructorClaimSlug } from "@/lib/instructorClaim";

import { InstructorClaim } from "./InstructorClaim";

export const metadata: Metadata = {
  title: "Dostęp do profilu nauczyciela | joga.yoga",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function InstructorClaimPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const slug = instructorClaimSlug((await params).slug);
  if (!slug) notFound();
  return <InstructorClaim key={slug} slug={slug} />;
}
