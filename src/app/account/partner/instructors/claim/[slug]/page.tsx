import { notFound } from "next/navigation";
import { connection } from "next/server";

import { InstructorClaim } from "@/components/page-contents/instructor/components/InstructorClaim";
import { getLiveInstructor } from "@/lib/api/getInstructor";
import { instructorClaimSlug } from "@/lib/instructorClaim";

import { InstructorFullProfileForm } from "../../[instructorId]/edit/InstructorFullProfileForm";

export default async function ClaimInstructorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const slug = instructorClaimSlug((await params).slug);
  if (!slug) notFound();

  const data = await getLiveInstructor(encodeURIComponent(slug));
  const profile = data?.instructor;
  if (!profile?.is_published || !profile.is_listed || profile.slug !== slug) notFound();

  return (
    <main className="mx-auto max-w-2xl space-y-5 px-4 py-6 pb-28">
      {profile.is_claimed ? (
        <InstructorClaim key={slug} slug={slug} />
      ) : (
        <InstructorFullProfileForm key={profile.id} claimProfile={{ ...profile, slug }} />
      )}
    </main>
  );
}
