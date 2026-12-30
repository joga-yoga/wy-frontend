import { useEffect, useState } from "react";

import { axiosInstance } from "@/lib/axiosInstance";

import { cityOptions } from "../../cities";

interface FilterResponse {
  cities: { name: string }[];
  price_min: number | null;
  price_max: number | null;
  tags: string[];
}

export interface WorkshopsFilterInitialData {
  cities: ReturnType<typeof cityOptions>;
  price_min: number;
  price_max: number;
  tags: string[];
}

export const useFilterInitialData = () => {
  const [data, setData] = useState<WorkshopsFilterInitialData | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    axiosInstance
      .get<FilterResponse>("/workshops/public/filters", {
        params: { include_course_cities: true },
        signal: controller.signal,
      })
      .then(({ data }) => {
        setData({
          cities: cityOptions(data.cities ?? []),
          price_min: data.price_min ?? 0,
          price_max: data.price_max ?? 0,
          tags: data.tags ?? [],
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted) console.error("Failed to load workshop filters", error);
      });
    return () => controller.abort();
  }, []);

  return data;
};
