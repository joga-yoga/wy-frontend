import { Language, PeriodSet, Price } from "./types";

export const languages: Language[] = [
  {
    language_code: "PL",
    language_name: "Polski",
  },
  {
    language_code: "EN",
    language_name: "Angelski",
  },
];

export const prices: Price[] = [
  { min_price: 0, max_price: 1000 },
  { min_price: 1001, max_price: 2000 },
  { min_price: 2001, max_price: 4000 },
];

// Ferie spans all three Polish school breaks. The May and Christmas presets
// include the adjacent travel weekends, as in the previous season.
export const PeriodSets: PeriodSet[] = [
  {
    start_date: "2027-01-18",
    end_date: "2027-02-28",
    name: "Ferie 2027",
  },
  {
    start_date: "2027-03-28",
    end_date: "2027-03-29",
    name: "Wielkanoc 2027",
  },
  {
    start_date: "2027-04-24",
    end_date: "2027-05-09",
    name: "Majówka 2027",
  },
  {
    start_date: "2027-05-15",
    end_date: "2027-05-30",
    name: "Zielone Święta 2027",
  },
  {
    start_date: "2027-12-24",
    end_date: "2028-01-02",
    name: "Wigilia 2027",
  },
];
