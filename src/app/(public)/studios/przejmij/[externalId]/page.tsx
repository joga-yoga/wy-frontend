import { Metadata } from "next";
import { notFound } from "next/navigation";

import { getDirectoryListing } from "@/lib/api/getCityDirectory";

import { ClaimStudioForm } from "./ClaimStudioForm";

interface ClaimPageProps {
  params: Promise<{ externalId: string }>;
}

/** Noindexed: a claim funnel step is for the person who arrived from the listing, not for
 *  search. §6 is explicit that both destination pages stay out of the index. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** A listing without a public slug is still identified by its external ID. */
export default async function ClaimStudioPage({ params }: ClaimPageProps) {
  const { externalId } = await params;
  const listing = await getDirectoryListing(externalId);

  if (!listing || listing.external_id !== externalId) {
    notFound();
  }

  return <ClaimStudioForm key={listing.external_id} listing={listing} />;
}
