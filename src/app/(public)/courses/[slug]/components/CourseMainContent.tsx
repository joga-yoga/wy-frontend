import { GraduationCap } from "lucide-react";
import React from "react";

import { CancellationPolicySection } from "@/app/(public)/retreats/[slug]/components/CancellationPolicySection";
import { InstructorSection } from "@/app/(public)/retreats/[slug]/components/InstructorSection";
import { OfferPayment } from "@/app/(public)/retreats/[slug]/components/OfferPayment";
import { OfferPriceDetails } from "@/app/(public)/retreats/[slug]/components/OfferPriceDetails";
import { OfferProgramItem } from "@/app/(public)/retreats/[slug]/components/OfferProgramItem";
import { offerIconProps } from "@/app/(public)/retreats/[slug]/components/OfferSummary";
import { formatMultiLineText } from "@/app/(public)/retreats/[slug]/helpers";
import { PublicLocation } from "@/components/common/location/PublicLocation";
import { canAskAboutCourse } from "@/lib/canAskOrganizer";
import { formatDateRange } from "@/lib/formatDateRange";
import { offerFacts } from "@/lib/offerFacts";
import { withoutFinalPeriod } from "@/lib/offerText";
import { cn } from "@/lib/utils";

import { CourseEventDetail } from "../types";
import { ExpandableDescription } from "./ExpandableDescription";

const CERT_DESIGNATION_LABELS: Record<string, string> = {
  RYT_200: "RYT 200",
  RYT_300: "RYT 300",
  RYT_500: "RYT 500",
  RYS: "RYS",
  YACEP: "YACEP",
};

// ─── component ──────────────────────────────────────────────────────────────

interface CourseMainContentProps {
  event: CourseEventDetail;
}

export const CourseMainContent: React.FC<CourseMainContentProps> = ({ event }) => {
  const facts = offerFacts(event);
  const hasInstructors = event.instructors && event.instructors.length > 0;
  const hasProgram = !!event.program && event.program.length > 0;
  const hasProgramDates = event.program?.some((block) => block.start_date);
  const hasModules = event.modules && event.modules.length > 0;
  const hasCertification = event.certification != null;
  const hasIncludes = event.includes && event.includes.length > 0;
  const hasPrerequisites = !!event.prerequisites;
  const hasCancellation = !!event.cancellation_policy;
  const hasImportantInfo = !!event.important_info;

  return (
    <div
      className={cn(
        "min-w-0 wrap-anywhere text-reading text-offer-ink md:text-offer-body",
        canAskAboutCourse(event) && "pb-24 lg:pb-0",
      )}
    >
      {event.description && <ExpandableDescription text={event.description} />}

      {facts.firstVenue && (
        <div className="mt-4 space-y-1">
          <p>
            Rozpoczęcie i pobyt od 28 maja do 6 czerwca w {facts.firstVenue}. Kolejne zjazdy w{" "}
            {event.location?.title}.
          </p>
          <p>{facts.details}</p>
        </div>
      )}

      {hasInstructors && (
        <div className="mt-6 md:mt-8 lg:hidden">
          <InstructorSection event={event} title="Prowadzący" />
        </div>
      )}

      {/* Harmonogram */}
      {hasProgram && (
        <>
          <hr className="mt-6 md:mt-8" />
          <div className="pt-6 md:pt-8">
            <h2 className="mb-4 text-section-title">
              {hasProgramDates || hasModules ? "Harmonogram" : "Program kursu"}
            </h2>
            <div className="space-y-6">
              {event.program!.map((block, index) => {
                const title = block.start_date
                  ? formatDateRange(block.start_date, block.end_date, "long")
                  : "";
                return (
                  <OfferProgramItem
                    key={index}
                    day={{ ...block, description: withoutFinalPeriod(block.description) }}
                    title={title || (event.program!.length > 1 ? `Blok ${index + 1}` : undefined)}
                  />
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Program kursu */}
      {hasModules && (
        <>
          <hr className="mt-6 md:mt-8" />
          <div className="pt-6 md:pt-8">
            <div className="mb-4 flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h2 className="text-section-title">Program kursu</h2>
              <span className="text-sm text-gray-600">
                {event.modules!.length > 0 &&
                  `· ${event.modules!.length} moduł${event.modules!.length === 1 ? "" : event.modules!.length < 5 ? "y" : "ów"}`}
              </span>
            </div>
            <div className="space-y-4">
              {event.modules!.map((module, i) => (
                <div key={i} className="border-l-[3px] border-brand-green pl-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-item-title text-offer-ink">
                      {withoutFinalPeriod(module.title)}
                    </h3>
                    {module.hours != null && module.hours > 0 && (
                      <span className="text-sm text-gray-600 shrink-0">{module.hours}h</span>
                    )}
                  </div>
                  {module.description && (
                    <p className="mt-2 text-reading text-offer-ink md:text-offer-body">
                      {withoutFinalPeriod(module.description)}
                    </p>
                  )}
                  {module.topics && module.topics.length > 0 && (
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {module.topics.map((topic, j) => (
                        <li
                          key={j}
                          className="max-w-full rounded-full bg-gray-100 px-2 py-0.5 text-sm text-gray-600"
                        >
                          {topic}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Certyfikat */}
      {hasCertification && (
        <>
          <hr className="mt-6 md:mt-8" />
          <div className="pt-6 md:pt-8">
            <h2 className="mb-4 text-section-title">Certyfikat</h2>
            <div className="flex items-start gap-3 rounded-[22px] border border-gray-100 p-5">
              <GraduationCap {...offerIconProps} className="size-8 text-gray-600 shrink-0 mt-0.5" />
              <div className="min-w-0">
                {(() => {
                  const cert = event.certification!;
                  const hasDesignation = !!cert.designation;
                  const primaryLine = hasDesignation
                    ? [
                        CERT_DESIGNATION_LABELS[cert.designation!] ?? cert.designation,
                        cert.issuing_body,
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : (cert.name ?? cert.issuing_body ?? "");

                  const secondaryLine = hasDesignation
                    ? (cert.name ?? null)
                    : cert.issuing_body && cert.issuing_body !== primaryLine
                      ? cert.issuing_body
                      : null;

                  return (
                    <>
                      <p className="text-item-title text-offer-ink">{primaryLine}</p>
                      {cert.type === "recognized" && (
                        <p className="text-sm text-gray-600 mt-0.5">
                          Rozpoznany format certyfikatu
                        </p>
                      )}
                      {secondaryLine && (
                        <p className="mt-1 text-reading text-offer-ink md:text-offer-body">
                          {secondaryLine}
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
            {event.certification!.hours != null && (
              <p className="text-sm text-gray-600 mt-3">
                Godziny certyfikacji: {event.certification!.hours}h
              </p>
            )}
          </div>
        </>
      )}

      {/* Co otrzymasz */}
      {hasIncludes && (
        <>
          <hr className="mt-6 md:mt-8" />
          <div className="pt-6 md:pt-8">
            <h2 className="mb-4 text-section-title">Co otrzymasz</h2>
            <ul className="list-disc space-y-2 pl-5">
              {event.includes!.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </>
      )}

      {/* Wymagania */}
      {hasPrerequisites && (
        <>
          <hr className="mt-6 md:mt-8" />
          <div className="pt-6 md:pt-8">
            <h2 className="mb-4 text-section-title">Wymagania</h2>
            <div className="text-reading text-offer-ink md:text-offer-body">
              {formatMultiLineText(withoutFinalPeriod(event.prerequisites!))}
            </div>
          </div>
        </>
      )}

      <OfferPriceDetails event={event} courseIncludes={event.includes} />

      <OfferPayment event={event} />

      {hasCancellation && (
        <div className="mt-6 md:mt-8 lg:hidden">
          <CancellationPolicySection event={event} id="cancellation-policy-mobile" />
        </div>
      )}

      {/* Ważne informacje */}
      {hasImportantInfo && (
        <>
          <hr className="mt-6 md:mt-8" />
          <div className="pt-6 md:pt-8">
            <h2 className="mb-4 text-section-title">Ważne informacje</h2>
            <div className="text-reading text-offer-ink md:text-offer-body">
              {formatMultiLineText(event.important_info!)}
            </div>
          </div>
        </>
      )}

      <PublicLocation id="map" variant="venue" location={event.location} title={event.title} />
    </div>
  );
};
