"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { type ScheduleAudience, scheduleContent } from "./marketing-data";

const scheduleOrder: ScheduleAudience[] = ["studio", "participant"];

export function ScheduleTabs() {
  const [audience, setAudience] = useState<ScheduleAudience>("participant");
  const content = scheduleContent[audience];

  return (
    <section className="section-shell" aria-labelledby="schedule-heading">
      <div
        className="mx-auto grid w-full max-w-[323px] grid-cols-2 gap-1 border-b border-gray-300 md:max-w-lg"
        role="tablist"
        aria-label="Widok grafiku i rezerwacji"
      >
        {scheduleOrder.map((value) => {
          const isActive = audience === value;
          return (
            <button
              key={value}
              id={`schedule-tab-${value}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="schedule-panel"
              tabIndex={isActive ? 0 : -1}
              className={cn(
                "relative min-h-10 px-4 text-reading font-medium text-black outline-none focus-visible:ring-2 focus-visible:ring-gray-600 focus-visible:ring-offset-2",
                isActive &&
                  "after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-gray-600",
              )}
              onClick={() => setAudience(value)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                event.preventDefault();
                const next = value === "studio" ? "participant" : "studio";
                setAudience(next);
                document.getElementById(`schedule-tab-${next}`)?.focus();
              }}
            >
              {scheduleContent[value].tabLabel}
            </button>
          );
        })}
      </div>
      <div
        id="schedule-panel"
        role="tabpanel"
        aria-labelledby={`schedule-tab-${audience}`}
        className="mt-5 md:grid md:grid-cols-[1fr_360px] md:items-center md:gap-14"
      >
        <div>
          <h2 id="schedule-heading" className="section-heading">
            {content.heading}
          </h2>
          <p className="section-lead mt-2.5">{content.description}</p>
          <Link
            href="/jak-dzialaja-zapisy"
            className="mt-2 inline-flex min-h-11 items-center font-medium underline underline-offset-4"
          >
            Wypróbuj zapisy bez zakładania konta
          </Link>
        </div>
        <div className="mt-5 flex justify-center md:mt-0">
          <Image
            src={content.image}
            alt={content.imageAlt}
            width={280}
            height={576}
            className="h-auto w-[280px]"
          />
        </div>
      </div>
    </section>
  );
}
