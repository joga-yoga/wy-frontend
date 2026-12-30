import { Clock } from "lucide-react";
import React from "react";

import CustomLangIcon from "@/components/icons/CustomLangIcon";
import CustomOnlineIcon from "@/components/icons/CustomOnlineIcon";
import CustomSkillLevelIcon from "@/components/icons/CustomSkillLevelIcon";
import { getCurrencySymbol } from "@/lib/currency";
import { formatDurationInHours } from "@/lib/formatDateRange";
import { offerFacts } from "@/lib/offerFacts";

import { EventDetail } from "../types";
import { CancellationPolicySection } from "./CancellationPolicySection";
import { EventReservation } from "./EventReservation";
import { EventSidebarLocation } from "./EventSidebarLocation";
import { InstructorSection } from "./InstructorSection";
import { OfferAvailability } from "./OfferAvailability";

interface EventSidebarProps {
  event: EventDetail;
  className?: string;
  project: "retreats" | "workshops";
  isMultiDay: boolean;
  showSessions?: boolean;
}

const skillLevelTranslations: { [key: string]: string } = {
  beginner: "Początkujący",
  intermediate: "Średni",
  advanced: "Zaawansowany",
};

const languageTranslations: { [key: string]: string } = {
  pl: "Polski",
  en: "Angielski",
  de: "Niemiecki",
  es: "Hiszpański",
  fr: "Francuski",
  it: "Włoski",
  ja: "Japoński",
  ko: "Koreański",
};

export const EventSidebar: React.FC<EventSidebarProps> = ({
  event,
  className,
  project,
  isMultiDay,
  showSessions = false,
}) => {
  const facts = offerFacts(event);
  const sessions = showSessions ? event.occurrences : undefined;
  return (
    <div className={`flex flex-col gap-5 md:gap-[44px] ${className}`}>
      <div className="flex flex-col gap-2 md:border border-gray-100 rounded-[22px] md:shadow-[0px_8px_16px_8px_#FAFAFA] md:p-5">
        <EventReservation event={event} project={project} sessions={sessions} />
        <div className="border border-gray-100 rounded-t-[20px] md:rounded-t-[4px] rounded-b-[20px]">
          <div className="p-5">
            <div className="space-y-4">
              {event.location ? <EventSidebarLocation location={event.location} /> : null}
              {project === "workshops" && !isMultiDay && (sessions?.length ?? 0) <= 1 && (
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 flex items-center justify-center">
                    <Clock className="h-8 w-8 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-m-header md:text-subheader">Czas trwania</p>
                    <p className="text-m-descript md:text-sub-descript-18 text-gray-500">
                      {formatDurationInHours(event.start_date, event.end_date)}
                    </p>
                  </div>
                </div>
              )}
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 flex items-center justify-center border-2 border-yellow-500 rounded-full text-gray-500 text-subheader">
                  {getCurrencySymbol(event.currency)}
                </div>
                <div>
                  <p className="text-m-header md:text-subheader">Cena</p>
                  <p className="text-m-descript md:text-sub-descript-18 text-gray-500">
                    {facts.details ??
                      (event.price != null
                        ? `${event.price.toFixed(2)} ${getCurrencySymbol(event.currency)} za jedną osobę`
                        : "Cena niepodana")}
                  </p>
                </div>
              </div>
              {event.skill_level && event.skill_level.length > 0 && (
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 flex items-center justify-center">
                    <CustomSkillLevelIcon className="h-8 w-8 text-slate-600" />
                  </div>
                  <div>
                    <p className="text-m-header md:text-subheader">Poziom zaawansowania</p>
                    <p className="text-m-descript md:text-sub-descript-18 text-gray-500">
                      {event.skill_level
                        .map((level) => skillLevelTranslations[level] || level)
                        .join(", ")}
                    </p>
                  </div>
                </div>
              )}
              {event.language && (
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 flex items-center justify-center">
                    <CustomLangIcon className="h-8 w-8 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-m-header md:text-subheader">
                      {project === "retreats" ? "Język wyjazdu" : "Język zajęć"}
                    </p>
                    <p className="text-m-descript md:text-sub-descript-18 text-gray-500">
                      {languageTranslations[event.language.toLowerCase()] || event.language}
                    </p>
                  </div>
                </div>
              )}
              {event.is_online && (
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 flex items-center justify-center">
                    <CustomOnlineIcon className="h-8 w-8 text-gray-500" />
                  </div>
                  <div>
                    <p className="text-m-header md:text-subheader">Udział zdalny</p>
                    <p className="text-m-descript md:text-sub-descript-18 text-gray-500">
                      Transmisja wydarzenia na żywo
                    </p>
                  </div>
                </div>
              )}
              <OfferAvailability event={event} project={project} />
            </div>
          </div>
        </div>

        {event.main_attractions && event.main_attractions.length > 0 && (
          <div className="p-5 border border-neutral-100 rounded-[22px]">
            <h3 className="text-center text-h-small md:text-subheader mb-3">
              Najważniejsze atrakcje
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-m-sunscript-font md:text-sub-descript-18 text-gray-500">
              {event.main_attractions.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <hr />

      {/* Instructor Section */}
      <div className="hidden lg:block">
        <InstructorSection event={event} />
      </div>
      {event.cancellation_policy ? (
        <>
          <hr className="hidden lg:block" />
          <div className="hidden lg:block">
            <CancellationPolicySection event={event} id="cancellation-policy" />
          </div>
        </>
      ) : null}
    </div>
  );
};
