import { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import React from "react";

import { EventHeader } from "@/app/(public)/retreats/[slug]/components";
import { OfferAvailability } from "@/app/(public)/retreats/[slug]/components/OfferAvailability";
import { PhotoGallery } from "@/components/custom/PhotoGallery";
import { JsonLd } from "@/components/seo/JsonLd";
import { isEventDetailNotFoundError } from "@/lib/api/eventDetailFetch";
import { getCourse } from "@/lib/api/getCourse";
import { getOgImageUrl } from "@/lib/imageHelpers";
import { buildEventJsonLd, buildPageMetadata } from "@/lib/seo";

import { CourseBottomBar } from "./components/CourseBottomBar";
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

  const title = `${event.title} | joga.yoga`;
  const description = event.description || "Zobacz szczegóły kursu na joga.yoga";
  const imageId = event.image_ids && event.image_ids.length > 0 ? event.image_ids[0] : null;
  const imageUrl = getOgImageUrl(imageId);

  return {
    ...buildPageMetadata({
      project: "workshops",
      title,
      description,
      path: `/kursy/${event.slug || slug}`,
      image: imageUrl || undefined,
      noIndex: event.no_index,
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

  return (
    <div className="bg-white">
      {event.phase !== "completed" && (
        <JsonLd
          data={buildEventJsonLd({
            project: "workshops",
            path: `/kursy/${event.slug || slug}`,
            event,
            imageUrl: imageUrl || undefined,
          })}
        />
      )}
      <div className="container-wy mx-auto p-4 pb-3 md:p-8">
        <div className="flex flex-col gap-4">
          <PhotoGallery images={event.image_ids} alt={event.title} variant="grid" />
          <EventHeader title={event.title} eventId={slug} />
          <OfferAvailability event={event} />
        </div>
        <div className="lg:grid lg:grid-cols-[1fr_360px] lg:gap-12 lg:items-start">
          <CourseMainContent event={event} />
          <CourseSidebar event={event} />
        </div>
      </div>
      <CourseBottomBar event={event} />
    </div>
  );
};

export default CourseDetailPage;
