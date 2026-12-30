import { notFound } from "next/navigation";
import { connection } from "next/server";

import { InstructorClaim } from "@/components/page-contents/instructor/components/InstructorClaim";
import { instructorClaimSlug } from "@/lib/instructorClaim";

export default async function InstructorPhoneClaim({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const slug = instructorClaimSlug((await params).slug);
  if (!slug) notFound();

  return (
    <main className="mx-auto max-w-lg space-y-5 px-4 py-10 md:py-16">
      <InstructorClaim key={slug} slug={slug} byPhone />
    </main>
  );
}
