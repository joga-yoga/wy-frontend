import { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import React from "react";

import {
  EventHeader,
  EventMainContent,
  EventSidebar,
} from "@/app/(public)/retreats/[slug]/components";
import {
  OfferColumns,
  OfferPageContent,
} from "@/app/(public)/retreats/[slug]/components/OfferLayout";
import { isMultiDayEvent } from "@/app/(public)/retreats/[slug]/helpers";
import { PublicLocation } from "@/components/common/location/PublicLocation";
import { OfferPhotoGallery } from "@/components/custom/PhotoGallery/OfferPhotoGallery";
import { JsonLd } from "@/components/seo/JsonLd";
import { isEventDetailNotFoundError } from "@/lib/api/eventDetailFetch";
import { getWorkshop } from "@/lib/api/getWorkshop";
import { getOgImageUrl } from "@/lib/imageHelpers";
import { offerPath } from "@/lib/offerPath";
import { buildEventJsonLd, buildPageMetadata, shouldRenderOfferEvent } from "@/lib/seo";

interface WorkshopDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(
  { params }: WorkshopDetailPageProps,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  await connection();
  const { slug } = await params;

  if (!slug) {
    notFound();
  }

  const event = await getWorkshop(slug).catch((error) => {
    if (isEventDetailNotFoundError(error)) {
      notFound();
    }
    throw error;
  });

  const path = offerPath("wydarzenia", event);
  if (!path) notFound();
  const title = `${event.title} | joga.yoga`;
  const description = event.description || "Zobacz szczegóły wydarzenia na joga.yoga";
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

const WorkshopDetailPage = async ({ params }: WorkshopDetailPageProps) => {
  await connection();
  const { slug } = await params;

  if (!slug) {
    notFound();
  }

  const event = await getWorkshop(slug).catch((error) => {
    if (isEventDetailNotFoundError(error)) {
      notFound();
    }
    throw error;
  });

  const isMultiDay = isMultiDayEvent(event.start_date, event.end_date);
  const imageId = event.image_ids && event.image_ids.length > 0 ? event.image_ids[0] : null;
  const imageUrl = getOgImageUrl(imageId);
  const path = offerPath("wydarzenia", event);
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
      <OfferPageContent>
        <EventHeader title={event.title} eventId={slug} />
        <OfferPhotoGallery images={event.image_ids} alt={event.title} className="mt-3" />

        <OfferColumns>
          <EventSidebar
            inlineTerms
            showSessions
            event={event}
            className="order-1 lg:order-2"
            project="workshops"
            isMultiDay={isMultiDay}
          />
          <EventMainContent
            inlineTerms
            event={event}
            className="order-2 lg:order-1"
            project="workshops"
            isMultiDay={isMultiDay}
          />
        </OfferColumns>

        <PublicLocation variant="venue" id="map" location={event.location} title={event.title} />
      </OfferPageContent>
    </div>
  );
};

export default WorkshopDetailPage;
