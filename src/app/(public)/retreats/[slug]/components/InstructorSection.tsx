import React from "react";

import { HashedAvatar } from "@/components/common/HashedAvatar";
import { DetailPageLink } from "@/components/navigation/DetailPageLink";
import { withoutFinalPeriod } from "@/lib/offerText";

import { EventDetail } from "../types";

interface InstructorSectionProps {
  event: EventDetail;
  title?: string;
}

export function SidebarInstructors({ event, title }: InstructorSectionProps) {
  if (!event.instructors?.length) return null;

  return (
    <div className="hidden lg:block">
      <hr className="mb-8" />
      <InstructorSection event={event} title={title} />
    </div>
  );
}

export const InstructorSection: React.FC<InstructorSectionProps> = ({
  event,
  title = "Instruktor",
}) => {
  if (!event.instructors || event.instructors.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-section-title text-offer-ink">{title}</h2>
      {event.instructors.map((instructor) => {
        const bio = instructor.short_bio ?? instructor.description;
        const card = (
          <div
            key={instructor.id}
            className="p-5 border border-gray-100 rounded-[22px] shadow-[0px_8px_16px_8px_#FAFAFA] flex flex-col items-center text-center"
          >
            <HashedAvatar
              seed={instructor.id}
              name={instructor.name}
              imageId={instructor.image_id}
              imageSizes="88px"
              size={instructor.image_id ? 88 : 56}
              className="mb-3"
            />
            <h3 className="text-balance text-item-title text-offer-ink">{instructor.name}</h3>
            {bio && (
              <p className="w-full text-reading text-offer-ink md:text-offer-body text-left whitespace-pre-line mt-2">
                {withoutFinalPeriod(bio)}
              </p>
            )}
            {instructor.slug && (
              <span className="mt-3 text-sm text-primary underline-offset-2 hover:underline">
                Zobacz profil
              </span>
            )}
          </div>
        );

        const instructorHref = instructor.slug ? `/instruktor/${instructor.slug}` : null;

        return instructorHref ? (
          <DetailPageLink key={instructor.id} href={instructorHref}>
            {card}
          </DetailPageLink>
        ) : (
          <React.Fragment key={instructor.id}>{card}</React.Fragment>
        );
      })}
    </div>
  );
};
