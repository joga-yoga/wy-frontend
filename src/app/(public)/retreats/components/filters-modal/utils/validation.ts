import { setDestination } from "../../destinations";
import type { FiltersState } from "../hooks/useFiltersState";

export const buildFilterUrl = (
  filters: FiltersState,
  serverPriceMin: number | null = null,
  serverPriceMax: number | null = null,
  current?: Pick<URLSearchParams, "get">,
): string => {
  const params = new URLSearchParams();
  for (const key of ["search", "sortBy", "sortOrder"]) {
    const value = current?.get(key);
    if (value) params.set(key, value);
  }
  setDestination(params, filters.selectedDestination);

  if (filters.startDateFrom) {
    params.append("start_date_from", filters.startDateFrom);
  }

  if (filters.startDateTo) {
    params.append("start_date_to", filters.startDateTo);
  }

  // Only add price parameters if they differ from server values
  if (filters.priceMin !== null && filters.priceMin !== serverPriceMin) {
    params.append("price_min", filters.priceMin.toString());
  }

  if (filters.priceMax !== null && filters.priceMax !== serverPriceMax) {
    params.append("price_max", filters.priceMax.toString());
  }

  if (filters.selectedLanguageCode) {
    params.append("language", filters.selectedLanguageCode);
  }

  return params.toString() ? `/wyjazdy?${params.toString()}` : "/wyjazdy";
};

export const validatePriceRange = (min: number | null, max: number | null): boolean => {
  if (min === null || max === null) return true;
  return max >= min;
};
