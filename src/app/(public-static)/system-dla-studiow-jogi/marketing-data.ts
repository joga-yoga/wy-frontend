export type ScheduleAudience = "studio" | "participant";

export const scheduleContent: Record<
  ScheduleAudience,
  { tabLabel: string; heading: string; description: string; image: string; imageAlt: string }
> = {
  studio: {
    tabLabel: "Dla studia",
    heading: "Grafik i zapisy w jednym miejscu",
    description: "Dzisiejsze zajęcia, liczba zapisów i wolne miejsca są widoczne od razu",
    image: "/images/marketing/studios/studio-owner-view.webp",
    imageAlt: "Widok grafiku i zapisów w systemie studia",
  },
  participant: {
    tabLabel: "Dla uczestnika",
    heading: "Pełna informacja o zajęciach przed zapisem",
    description: "Ważne szczegóły zajęć są widoczne od razu",
    image: "/images/marketing/studios/reservation.webp",
    imageAlt: "Widok szczegółów zajęć i rezerwacji w telefonie",
  },
};
