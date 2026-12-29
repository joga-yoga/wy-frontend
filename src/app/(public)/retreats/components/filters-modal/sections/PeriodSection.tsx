"use client";

import React from "react";

import Calendar from "@/app/(public)/retreats/components/filters-modal/components/FilterCalendar";
import FilterItem from "@/app/(public)/retreats/components/filters-modal/components/FilterItem";
import { PeriodSets } from "@/app/(public)/retreats/components/filters-modal/data";
import { formatDateRange } from "@/app/(public)/retreats/components/filters-modal/helpers";

interface PeriodSectionProps {
  startDateFrom?: string | null;
  startDateTo?: string | null;
  onDateSelect: (from: string | null, to: string | null) => void;
}

export const PeriodSection = ({
  startDateFrom,
  startDateTo,
  onDateSelect,
}: PeriodSectionProps) => {
  // The URL, preset buttons and calendar all select the same date range.
  const selected = PeriodSets.find(
    (periodSet) => startDateFrom === periodSet.start_date && startDateTo === periodSet.end_date,
  );

  // Show custom filter when both dates are set and don't match existing period sets
  const showCustomFilter = startDateFrom && startDateTo && !selected;

  // Format custom filter title
  const customFilterTitle = showCustomFilter ? formatDateRange(startDateFrom, startDateTo) : "";

  return (
    <div className="mx-7 my-11">
      <p className="text-sub-descript-18 md:text-descr-under-big-head">Termin</p>
      <div className="flex flex-wrap gap-x-[12px] gap-y-4 mt-5">
        {/* 'Any time' default option */}
        <FilterItem
          key="any-time"
          title="Dowolny termin"
          isSelected={!startDateFrom && !startDateTo}
          onClick={() => onDateSelect(null, null)}
        />
        {PeriodSets.map((periodSet) => (
          <FilterItem
            key={periodSet.name}
            title={periodSet.name}
            isSelected={selected === periodSet}
            onClick={() =>
              selected === periodSet
                ? onDateSelect(null, null)
                : onDateSelect(periodSet.start_date, periodSet.end_date)
            }
          />
        ))}
        {showCustomFilter && (
          <FilterItem
            key="custom-period"
            title={customFilterTitle}
            isSelected={true}
            onClick={() => onDateSelect(null, null)}
          />
        )}
      </div>
      <div className="flex flex-col md:flex-row gap-4 mt-9 items-center md:justify-around">
        <Calendar
          startDateFrom={startDateFrom}
          startDateTo={startDateTo}
          onDateSelect={onDateSelect}
        />
      </div>
    </div>
  );
};

export default PeriodSection;
