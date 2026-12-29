"use client";

import { SelectionChip } from "@/components/ui/selection-chip";

import type { Destination } from "../../destinations";
import { FilterItem } from "../components/FilterItem";

interface CountriesSectionProps {
  selectedDestination: string | null;
  onDestinationSelect: (value: string) => void;
  destinations: Destination[];
}

export const CountriesSection = ({
  selectedDestination,
  onDestinationSelect,
  destinations,
}: CountriesSectionProps) => {
  if (!destinations.length) return null;

  return (
    <div className="mx-7 my-11">
      <p className="text-sub-descript-18 md:text-descr-under-big-head">Kierunek wyjazdu</p>
      <div className="flex flex-wrap gap-x-3 gap-y-4 mt-5">
        {destinations.map(({ code, value, label, Icon }) =>
          Icon ? (
            <SelectionChip
              key={value}
              icon={<Icon className="stroke-[4px]" />}
              selected={selectedDestination === value}
              onClick={() => onDestinationSelect(value)}
            >
              {label}
            </SelectionChip>
          ) : (
            <FilterItem
              key={value}
              countryCode={code}
              title={label}
              isSelected={selectedDestination === value}
              onClick={() => onDestinationSelect(value)}
            />
          ),
        )}
      </div>
    </div>
  );
};

export default CountriesSection;
