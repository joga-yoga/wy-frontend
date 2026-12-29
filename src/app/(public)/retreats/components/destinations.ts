import BaliIcon from "@/components/icons/countries/BaliIcon";
import FranceIcon from "@/components/icons/countries/FranceIcon";
import GreeceIcon from "@/components/icons/countries/GreeceIcon";
import IndiaIcon from "@/components/icons/countries/IndiaIcon";
import ItalyIcon from "@/components/icons/countries/ItalyIcon";
import PolandIcon from "@/components/icons/countries/PolandIcon";
import PortugalIcon from "@/components/icons/countries/PortugalIcon";
import SpainIcon from "@/components/icons/countries/SpainIcon";
import SrilankaIcon from "@/components/icons/countries/SrilankaIcon";
import ThailandIcon from "@/components/icons/countries/ThailandIcon";

import type { Location } from "../types";
import type { FilterInitialData } from "./filters-modal/hooks/useFilterInitialData";

const countries = [
  { code: "PL", value: "Poland", label: "Polska", Icon: PolandIcon },
  { code: "IN", value: "India", label: "Indie", Icon: IndiaIcon },
  { code: "IT", value: "Italy", label: "Włochy", Icon: ItalyIcon },
  { code: "ES", value: "Spain", label: "Hiszpania", Icon: SpainIcon },
  { code: "PT", value: "Portugal", label: "Portugalia", Icon: PortugalIcon },
  { code: "TH", value: "Thailand", label: "Tajlandia", Icon: ThailandIcon },
  { code: "LK", value: "Sri Lanka", label: "Sri Lanka", Icon: SrilankaIcon },
  { code: "ID", value: "Indonesia", label: "Indonezja", Icon: null },
];
const bali = { code: "ID", value: "Bali", label: "Bali", Icon: BaliIcon };
// Keep code-based URLs and the API order of these destinations after Bali.
const greece = { code: "GR", value: "GR", label: "Grecja", Icon: GreeceIcon };
const france = { code: "FR", value: "FR", label: "Francja", Icon: FranceIcon };
export type Destination = (typeof countries)[number];

function countryFor(name: string, code?: string | null) {
  const key = (code?.trim() || name.trim()).toLowerCase();
  if (["gr", "greece", "grecja"].includes(key)) return greece;
  if (["fr", "france", "francja"].includes(key)) return france;
  return countries.find(({ code, value, label }) =>
    [code, value, label].some((alias) => alias.toLowerCase() === key),
  );
}

const countryNames = new Intl.DisplayNames("pl", { type: "region", fallback: "none" });

// Only destinations with a custom outline belong on the quick filter bar.
export function mapDestinations(items: Destination[]) {
  return items.filter((item) => item.Icon !== null);
}

export function destinations(data: FilterInitialData | null): Destination[] {
  if (!data) return [];
  const available = new Map<string, Destination>();
  for (const { name, country_code } of data.countries) {
    const code = country_code?.trim().toUpperCase() || "";
    const item = countryFor(name, code) ?? {
      code,
      value: code || name,
      label: /^[A-Z]{2}$/.test(code) ? (countryNames.of(code) ?? name) : name,
      Icon: null,
    };
    available.set(item.code || item.value, item);
  }
  const options = countries.filter(({ code }) => available.delete(code));
  if (data.state_provinces.some(({ name }) => name === "Bali")) options.push(bali);
  return [...options, ...available.values()];
}

export function selectedDestination(params: Pick<URLSearchParams, "get">) {
  const region = params.get("state_province");
  const country = params.get("country");
  if ((region || country)?.trim().toLowerCase() === "bali") return bali.value;
  return country ? (countryFor(country)?.value ?? country) : null;
}

export function setDestination(params: URLSearchParams, value: string | null) {
  for (const key of ["country", "countries", "state_province", "state_provinces", "skip"]) {
    params.delete(key);
  }
  if (value) params.set(value === bali.value ? "state_province" : "country", value);
}

export function destinationLabel(
  location: Pick<Location, "country" | "country_code" | "state_province" | "city"> | null,
) {
  if (!location) return "";
  const country = countryFor(location.country || "", location.country_code);
  const region = location.state_province?.trim().toLowerCase();
  if (
    country?.code === "ID" &&
    (region === "bali" ||
      region === "id-ba" ||
      (!region && ["ubud", "candidasa"].includes(location.city?.trim().toLowerCase() || "")))
  ) {
    return bali.label;
  }
  return country?.label ?? location.country ?? "";
}
