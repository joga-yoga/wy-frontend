import { Metadata } from "next";
import { redirect } from "next/navigation";

import { ContactPageContent } from "@/components/page-contents/(info)/ContactPageContent";
import { instructorClaimSlug } from "@/lib/instructorClaim";
import { buildPageMetadata } from "@/lib/seo";

interface ContactPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const defaultTitle = "Kontakt | joga.yoga";
const defaultDescription =
  "Skontaktuj się z zespołem joga.yoga. Masz pytania dotyczące wyjazdów lub wydarzeń? Napisz do nas.";
const takeoverTitle = "Przejęcie wydarzenia | joga.yoga";
const takeoverDescription =
  "Zgłoś przejęcie wydarzenia opublikowanego na joga.yoga. Po weryfikacji pomożemy przypisać Ci kontrolę nad ofertą.";

export const generateMetadata = async (props: ContactPageProps): Promise<Metadata> => {
  const searchParams = await props.searchParams;
  const rawEventId = searchParams.eventId;
  const eventId = Array.isArray(rawEventId) ? rawEventId[0] : rawEventId;
  const isTakeoverFlow = Boolean(eventId);

  const title = isTakeoverFlow ? takeoverTitle : defaultTitle;
  const description = isTakeoverFlow ? takeoverDescription : defaultDescription;

  return {
    ...buildPageMetadata({
      project: "workshops",
      title,
      description,
      path: "/contact",
      noIndex: isTakeoverFlow || Boolean(searchParams.instructor),
    }),
  };
};

const ContactPage = async (props: ContactPageProps) => {
  const searchParams = await props.searchParams;
  const rawEventId = searchParams.eventId;
  const eventId = Array.isArray(rawEventId) ? rawEventId[0] : rawEventId;

  const instructor = eventId ? undefined : instructorClaimSlug(searchParams.instructor);
  if (instructor) redirect(`/instruktor/${encodeURIComponent(instructor)}/przejmij`);
  return <ContactPageContent eventId={eventId} />;
};

export default ContactPage;
