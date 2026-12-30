"use client";

import { SelectionChip } from "@/components/ui/selection-chip";

import type { WorkshopsFilterInitialData } from "../hooks/useFilterInitialData";

interface CitiesSectionProps {
  initialData: WorkshopsFilterInitialData | null | undefined;
  selectedCityName: string | null;
  onSelect: (cityName: string) => void;
}

const CitiesSection = ({ initialData, selectedCityName, onSelect }: CitiesSectionProps) => {
  const cities = initialData?.cities || [];

  if (!cities.length) return null;

  return (
    <div className="mx-7 my-11">
      <p className="text-sub-descript-18 md:text-descr-under-big-head">Miasto</p>
      <div className="flex flex-wrap gap-x-[12px] gap-y-4 mt-5">
        {cities.map(({ name, Icon }) => (
          <SelectionChip
            key={name}
            selected={selectedCityName === name}
            onClick={() => onSelect(name)}
            icon={
              Icon && (
                // The toolbar SVGs include a caption below y=62. Crop it out beside the label.
                <Icon
                  viewBox="0 -14 75 75"
                  overflow="hidden"
                  className="-translate-y-0.5 stroke-current stroke-[1.5px]"
                  strokeLinejoin="round"
                />
              )
            }
          >
            {name}
          </SelectionChip>
        ))}
      </div>
    </div>
  );
};

export default CitiesSection;
