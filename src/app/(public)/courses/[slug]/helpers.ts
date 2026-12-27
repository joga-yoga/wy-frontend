import { format, parseISO } from "date-fns";
import { pl } from "date-fns/locale";

export function formatPolishDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr.slice(0, 10)), "d MMMM yyyy", { locale: pl });
  } catch {
    return dateStr;
  }
}

export const BALANCE_METHOD_SHORT: Record<string, string> = {
  online: "online",
  cash: "gotówką",
  bank_transfer: "przelewem",
};
