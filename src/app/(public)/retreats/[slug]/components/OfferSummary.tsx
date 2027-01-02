import type { ReactNode } from "react";

import CustomLangIcon from "@/components/icons/CustomLangIcon";
import CustomOnlineIcon from "@/components/icons/CustomOnlineIcon";
import CustomSkillLevelIcon from "@/components/icons/CustomSkillLevelIcon";
import { withoutFinalPeriod } from "@/lib/offerText";

import type { EventDetail } from "../types";
import { EventSidebarLocation } from "./EventSidebarLocation";
import { OfferAvailability } from "./OfferAvailability";
import { paymentDetails } from "./OfferPayment";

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

interface OfferSummaryProps {
  event: EventDetail;
  project: "retreats" | "workshops" | "courses";
  header: ReactNode;
  children: ReactNode;
}

// Lucide's 24-unit viewBox needs a 1.5-unit stroke for a 2px line at 32px.
export const offerIconProps = {
  size: 32,
  strokeWidth: 2,
  absoluteStrokeWidth: true,
  className: "size-8",
} as const;

export function OfferAside({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <aside className={`flex min-w-0 flex-col gap-6 wrap-anywhere md:gap-8 ${className}`}>
      {children}
      <hr className="lg:hidden" />
    </aside>
  );
}

export function OfferFact({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center text-gray-600"
      >
        {icon}
      </span>
      <div className="min-w-0 text-reading md:text-offer-body">
        <p className="font-semibold">{label}</p>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function OfferCurrencyIcon({ currency }: { currency: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-yellow-500 text-subheader text-gray-600"
    >
      {currency}
    </span>
  );
}

export function OfferPrice({
  currency,
  event,
  children,
}: {
  currency: string;
  event: EventDetail;
  children: string;
}) {
  const deposit = event.deposit_amount;
  return (
    <OfferFact label="Cena" icon={<OfferCurrencyIcon currency={currency} />}>
      <p>{children}</p>
      {deposit != null && deposit > 0 && (
        <p>
          {paymentDetails(event) ? (
            <a href="#payment" className="font-medium text-gray-600 underline underline-offset-2">
              Zadatek
            </a>
          ) : (
            "Zadatek"
          )}{" "}
          {deposit.toLocaleString("pl-PL")} {currency}
        </p>
      )}
    </OfferFact>
  );
}

function OfferHighlights({ title, items }: { title: string; items?: string[] | null }) {
  const highlights = items?.filter((item) => item?.trim());
  if (!highlights?.length) return null;
  return (
    <div className="rounded-[22px] border border-gray-100 p-5">
      <h2 className="mb-4 text-center text-balance text-section-title">{title}</h2>
      <ul className="list-disc space-y-2 pl-5 text-reading md:text-offer-body">
        {highlights.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function OfferSummary({ event, project, header, children }: OfferSummaryProps) {
  const course = project === "courses";
  return (
    <section
      aria-label="Najważniejsze informacje"
      className="flex min-w-0 flex-col gap-2 wrap-anywhere rounded-[22px] text-offer-ink shadow-[0px_8px_16px_8px_#FAFAFA] md:border md:border-gray-100 md:p-5"
    >
      {header}
      <div className="border border-gray-100 rounded-t-[4px] rounded-b-[22px] p-5 space-y-4">
        {event.location && <EventSidebarLocation location={event.location} />}
        {children}
        {!!event.skill_level?.length && (
          <OfferFact
            icon={<CustomSkillLevelIcon className="size-8" />}
            label="Poziom zaawansowania"
          >
            {event.skill_level.map((level) => skillLevelTranslations[level] || level).join(", ")}
          </OfferFact>
        )}
        {event.language && (
          <OfferFact
            icon={<CustomLangIcon className="size-8" />}
            label={
              project === "retreats" ? "Język wyjazdu" : course ? "Język kursu" : "Język zajęć"
            }
          >
            {languageTranslations[event.language.toLowerCase()] || event.language}
          </OfferFact>
        )}
        {event.is_online && !course && (
          <OfferFact icon={<CustomOnlineIcon className="size-8" />} label="Udział zdalny">
            Transmisja wydarzenia na żywo
          </OfferFact>
        )}
        <OfferAvailability event={event} project={project === "courses" ? undefined : project} />
      </div>
      {course && (
        <OfferHighlights title="Czego się nauczysz" items={event.goals?.map(withoutFinalPeriod)} />
      )}
      {project === "workshops" && <OfferHighlights title="Cele i intencje" items={event.goals} />}
      <OfferHighlights title="Najważniejsze atrakcje" items={event.main_attractions} />
    </section>
  );
}
