import { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import React from "react";

import { EventHeader } from "@/app/(public)/retreats/[slug]/components";
import { OfferPhotoGallery } from "@/components/custom/PhotoGallery/OfferPhotoGallery";
import { JsonLd } from "@/components/seo/JsonLd";
import { isEventDetailNotFoundError } from "@/lib/api/eventDetailFetch";
import { getCourse } from "@/lib/api/getCourse";
import { getOgImageUrl } from "@/lib/imageHelpers";
import { offerPath } from "@/lib/offerPath";
import { buildEventJsonLd, buildPageMetadata, shouldRenderOfferEvent } from "@/lib/seo";

import { CourseMainContent } from "./components/CourseMainContent";
import { CourseSidebar } from "./components/CourseSidebar";

interface CourseDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(
  { params }: CourseDetailPageProps,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  await connection();
  const { slug } = await params;

  if (!slug) {
    notFound();
  }

  const event = await getCourse(slug).catch((error) => {
    if (isEventDetailNotFoundError(error)) {
      notFound();
    }
    throw error;
  });

  const path = offerPath("kursy", event);
  if (!path) notFound();
  const title = `${event.title} | joga.yoga`;
  const description = event.description || "Zobacz szczegóły kursu na joga.yoga";
  const imageId = event.image_ids && event.image_ids.length > 0 ? event.image_ids[0] : null;
  const imageUrl = getOgImageUrl(imageId);

  return {
    ...buildPageMetadata({
      project: "workshops",
      title,
      description,
      path,
      image: imageUrl || undefined,
      noIndex: event.no_index,
      canonicalInHeader: true,
    }),
  };
}

const CourseDetailPage = async ({ params }: CourseDetailPageProps) => {
  await connection();
  const { slug } = await params;

  if (!slug) {
    notFound();
  }

  const event = await getCourse(slug).catch((error) => {
    if (isEventDetailNotFoundError(error)) {
      notFound();
    }
    throw error;
  });

  const imageUrl = getOgImageUrl(event.image_ids?.[0] ?? null);

  const path = offerPath("kursy", event);
  if (!path) notFound();
  return (
    <div className="bg-white">
      {shouldRenderOfferEvent(event) && (
        <JsonLd
          data={buildEventJsonLd({
            project: "workshops",
            path,
            event,
            imageUrl: imageUrl || undefined,
          })}
        />
      )}
      <div className="container-wy mx-auto p-4 pb-3 md:p-8">
        <div className="flex flex-col gap-4">
          <OfferPhotoGallery images={event.image_ids} alt={event.title} />
          <EventHeader title={event.title} eventId={slug} />
        </div>
        <div className="lg:grid lg:grid-cols-[1fr_360px] lg:gap-12 lg:items-start">
          <CourseMainContent event={event} />
          <CourseSidebar event={event} />
        </div>
      </div>
    </div>
  );
};

export default CourseDetailPage;
