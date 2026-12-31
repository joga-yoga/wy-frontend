import { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import React from "react";

import {
  OfferColumns,
  OfferPageContent,
} from "@/app/(public)/retreats/[slug]/components/OfferLayout";
import { PublicLocation } from "@/components/common/location/PublicLocation";
import { OfferPhotoGallery } from "@/components/custom/PhotoGallery/OfferPhotoGallery";
import { JsonLd } from "@/components/seo/JsonLd";
import { isEventDetailNotFoundError } from "@/lib/api/eventDetailFetch";
import { getRetreat } from "@/lib/api/getRetreat";
import { getOgImageUrl } from "@/lib/imageHelpers";
import { offerPath } from "@/lib/offerPath";
import { buildEventJsonLd, buildPageMetadata, shouldRenderOfferEvent } from "@/lib/seo";

import { EventHeader, EventMainContent, EventSidebar } from "./components";
import { isMultiDayEvent } from "./helpers";

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(
  { params }: EventDetailPageProps,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  await connection();
  const { slug } = await params;

  if (!slug) {
    notFound();
  }

  const event = await getRetreat(slug).catch((error) => {
    if (isEventDetailNotFoundError(error)) {
      notFound();
    }
    throw error;
  });

  const path = offerPath("wyjazdy", event);
  if (!path) notFound();
  const title = `${event.title} | joga.yoga`;
  const description = event.description || "Zobacz szczegóły wyjazdu na joga.yoga";
  const imageId = event.image_ids && event.image_ids.length > 0 ? event.image_ids[0] : null;
  const imageUrl = getOgImageUrl(imageId);

  return {
    ...buildPageMetadata({
      project: "retreats",
      title,
      description,
      path,
      image: imageUrl || undefined,
      noIndex: event.no_index,
      canonicalInHeader: true,
    }),
  };
}

const EventDetailPage = async ({ params }: EventDetailPageProps) => {
  await connection();
  const { slug } = await params;

  if (!slug) {
    notFound();
  }

  const event = await getRetreat(slug).catch((error) => {
    if (isEventDetailNotFoundError(error)) {
      notFound();
    }
    throw error;
  });
  const isMultiDay = isMultiDayEvent(event.start_date, event.end_date);
  const imageId = event.image_ids && event.image_ids.length > 0 ? event.image_ids[0] : null;
  const imageUrl = getOgImageUrl(imageId);

  const path = offerPath("wyjazdy", event);
  if (!path) notFound();
  return (
    <div className="bg-white">
      {shouldRenderOfferEvent(event) && (
        <JsonLd
          data={buildEventJsonLd({
            project: "retreats",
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
            event={event}
            className="order-1 lg:order-2"
            project="retreats"
            isMultiDay={isMultiDay}
          />
          <EventMainContent
            event={event}
            className="order-2 lg:order-1"
            project="retreats"
            isMultiDay={isMultiDay}
          />
        </OfferColumns>

        <PublicLocation variant="venue" id="map" location={event.location} title={event.title} />
      </OfferPageContent>
    </div>
  );
};

export default EventDetailPage;
