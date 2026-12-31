import type { Metadata } from "next";

import { StudioMarketingPage } from "./StudioMarketingPage";

export const metadata: Metadata = {
  title: "System do prowadzenia studia jogi",
  description:
    "Grafik i zapisy dla studiów jogi i instruktorów. Prowadzisz własne grupy w wynajętej sali? Poznaj tryb Solo Instruktor na joga.yoga.",
  alternates: { canonical: "/system-dla-studiow-jogi" },
};

export default function ForStudiosPage() {
  return <StudioMarketingPage />;
}
