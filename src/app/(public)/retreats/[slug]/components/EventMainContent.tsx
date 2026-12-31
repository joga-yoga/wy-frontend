import React from "react";

import { formatMultiLineText } from "../helpers";
import { EventDetail } from "../types";
import { CancellationPolicySection } from "./CancellationPolicySection";
import { InstructorSection } from "./InstructorSection";
import { OfferDescription } from "./OfferLayout";
import { OfferPayment, workshopPaymentText } from "./OfferPayment";
import { OfferPriceDetails } from "./OfferPriceDetails";
import { OfferProgramItem } from "./OfferProgramItem";

const getFormattedProgramDateTitle = (dateValue?: string | null) => {
  if (!dateValue) {
    return null;
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const dateString = date.toLocaleDateString("pl-PL", {
    timeZone: "UTC",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const dayOfWeekString = date.toLocaleDateString("pl-PL", {
    timeZone: "UTC",
    weekday: "long",
  });

  return `${dateString} (${dayOfWeekString})`;
};

function InfoSection({
  title,
  id,
  children,
}: {
  title: string;
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <hr />
      <section id={id} aria-label={title} className="text-left">
        <h2 className="mb-4 text-section-title">{title}</h2>
        <div className="space-y-3 text-reading md:text-offer-body">{children}</div>
      </section>
    </>
  );
}

interface EventMainContentProps {
  event: EventDetail;
  project: "retreats" | "workshops";
  className?: string;
  isMultiDay: boolean;
  inlineTerms?: boolean;
}

export const EventMainContent: React.FC<EventMainContentProps> = ({
  event,
  project,
  className,
  inlineTerms = false,
}) => {
  const paymentText = inlineTerms ? workshopPaymentText(event) : "";
  const importantInfo = event.important_info?.trim();

  return (
    <div className={`min-w-0 space-y-6 wrap-anywhere text-offer-ink md:space-y-8 ${className}`}>
      {event.description && <OfferDescription text={event.description} />}

      {/* Program Section */}
      {event.program && event.program.length > 0 && (
        <>
          <hr />
          <div>
            {(() => {
              const startDateObj = new Date(event.start_date);
              const isStartDateValid = !isNaN(startDateObj.getTime());

              return event.program!.map((day, index) => {
                let displayDayTitle =
                  project === "workshops"
                    ? getFormattedProgramDateTitle(
                        event.occurrences?.[index]?.start_time ||
                          event.occurrences?.[index]?.end_time,
                      ) || `Dzień ${index + 1}`
                    : `Dzień ${index + 1}`;

                if (project === "retreats" && isStartDateValid) {
                  const currentDate = new Date(startDateObj);
                  currentDate.setUTCDate(startDateObj.getUTCDate() + index);
                  displayDayTitle =
                    getFormattedProgramDateTitle(currentDate.toISOString()) || `Dzień ${index + 1}`;
                }

                return (
                  <div key={index}>
                    <OfferProgramItem day={day} title={displayDayTitle} />
                    {index !== event.program!.length - 1 && (
                      <div className="flex justify-center w-full py-2 md:py-4">
                        <div className="w-[2px] h-[12px] md:h-[20px] bg-gray-300 rounded-full" />
                      </div>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </>
      )}

      {event.accommodation_description && (
        <>
          <hr />
          <div>
            <h2 className="mb-4 text-section-title">Nocleg</h2>
            <div className="text-reading md:text-offer-body">
              {formatMultiLineText(event.accommodation_description)}
            </div>
          </div>
        </>
      )}
      {event.food_description && (
        <>
          <hr />
          <div>
            <h2 className="mb-4 text-section-title">Wyżywienie</h2>
            <p className="text-reading md:text-offer-body">{event.food_description}</p>
          </div>
        </>
      )}

      {/* Instructor Section (Mobile Only) */}
      {event.instructors?.length ? (
        <div className="lg:hidden">
          <InstructorSection event={event} />
        </div>
      ) : null}

      <OfferPriceDetails event={event} />
      {!inlineTerms && <OfferPayment event={event} depositInText={project === "workshops"} />}

      {(importantInfo || paymentText) && (
        <InfoSection title="Warto wiedzieć">
          {importantInfo && <div>{formatMultiLineText(importantInfo)}</div>}
          {paymentText && <p className="whitespace-pre-line">{paymentText}</p>}
        </InfoSection>
      )}

      {event.cancellation_policy?.trim() &&
        (inlineTerms ? (
          <InfoSection title="Zasady rezygnacji" id="cancellation-policy">
            <p className="whitespace-pre-line">{event.cancellation_policy}</p>
          </InfoSection>
        ) : (
          <div className="lg:hidden">
            <CancellationPolicySection event={event} id="cancellation-policy-mobile" />
          </div>
        ))}
    </div>
  );
};
