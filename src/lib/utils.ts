import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without the font-size group, combining a custom size with a text color drops the size.
const twMerge = extendTailwindMerge({
  extend: { theme: { text: ["reading", "item-title", "section-title", "page-title"] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
