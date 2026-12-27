import { Hind_Siliguri } from "next/font/google";

const hindSiliguri = Hind_Siliguri({
  // Preload the base alphabet. Latin Extended is still fetched by unicode-range.
  subsets: ["latin"],
  variable: "--font-hind-siliguri",
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const fonts = {
  hindSiliguri,
};
