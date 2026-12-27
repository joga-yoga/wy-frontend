import { Hind_Siliguri } from "next/font/google";

const hindSiliguri = Hind_Siliguri({
  subsets: ["latin", "latin-ext"],
  variable: "--font-hind-siliguri",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  // Avoid preloading all five weights in both Latin subsets on every page.
  preload: false,
});

export const fonts = {
  hindSiliguri,
};
