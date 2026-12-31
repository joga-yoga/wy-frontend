import Image from "next/image";

import { cn } from "@/lib/utils";

import type { Topic } from "./guides";
import email from "./screens/email.webp";
import event from "./screens/event.webp";
import eventTypes from "./screens/event-types.webp";
import eventsDesktop from "./screens/events-desktop.webp";
import eventsMenu from "./screens/events-menu.webp";
import format from "./screens/format.webp";
import price from "./screens/price.webp";
import profile from "./screens/profile.webp";
import retreat from "./screens/retreat.webp";
import retreatCreate from "./screens/retreat-create.webp";
import retreatsDesktop from "./screens/retreats-desktop.webp";
import retreatsMenu from "./screens/retreats-menu.webp";
import soloChoice from "./screens/solo-choice.webp";
import soloTemplates from "./screens/solo-templates.webp";
import studio from "./screens/studio.webp";

// Each arrow uses the screenshot's own coordinate system, including on narrow screens.
const screens = {
  soloChoice: {
    src: soloChoice,
    alt: "Okno „Własny grafik zajęć” z przyciskiem „Wybieram Solo”.",
    arrow:
      "M373 109 C379 150 337 150 334 132 C331 116 358 124 342 140 Q332 154 288 160 M300 150 Q295 156 287 160 L303 165",
    style: "rounded-2xl",
  },
  soloTemplates: {
    src: soloTemplates,
    alt: "Pozycja „Szablony zajęć” w sekcji „Własne zajęcia” w menu.",
    arrow:
      "M370 16 Q359 48 320 35 C297 26 321 9 325 31 Q328 60 214 67 M228 57 Q222 63 213 67 L228 73",
    style: "",
  },
  studio: {
    src: studio,
    alt: "Wynik wyszukiwania studia z adresem i przyciskiem „To moje studio”.",
    arrow:
      "M315 30 C335 81 265 94 259 63 C255 42 295 52 274 82 C254 110 190 116 147 111 M164 101 Q151 108 146 111 Q156 119 165 123",
    style: "rounded-[3.2%/8.5%]",
  },
  profile: {
    src: profile,
    alt: "Przycisk „Zarządzaj profilem” pod pytaniem „To Twój profil?”.",
    arrow:
      "M379 15 Q362 39 333 31 C301 22 331 2 334 24 Q335 38 300 51 M309 39 Q304 46 299 51 L316 53",
    style: "rounded-2xl",
  },
  email: {
    src: email,
    alt: "Okno z częściowo ukrytym adresem, przyciskiem „Wyślij link” i opcją „Załóż konto”.",
    arrow:
      "M348 73 C365 119 325 133 304 113 C286 94 320 91 312 112 Q304 131 265 136 M279 125 Q271 133 264 136 L280 139",
    style: "rounded-[4.1%/5.4%]",
  },
  event: {
    src: event,
    alt: "Przykładowy link do warsztatu nad przyciskiem „Utwórz stronę wydarzenia”.",
    arrow: "M377 86 Q382 128 321 129 M335 120 Q326 127 320 129 L333 138",
    style: "",
  },
  eventTypes: {
    src: eventTypes,
    alt: "W panelu „Oferta” wybierz „Wydarzenie” na jedno spotkanie lub „Kurs” na cały cykl.",
    arrow:
      "M331 64 C317 17 229 16 127 28 M139 19 L126 28 L141 34 M331 89 C315 120 258 102 83 105 M96 97 L82 105 L96 112",
    style: "",
  },
  retreat: {
    src: retreat,
    alt: "Przykładowy adres strony wyjazdu i przycisk „Utwórz stronę z linku”.",
    arrow: "M340 59 Q351 100 284 106 M296 96 Q289 103 283 106 L297 113",
    style: "",
  },
  retreatCreate: {
    src: retreatCreate,
    alt: "Przycisk „Stwórz stronę wyjazdu od zera” pod nagłówkiem „Dodaj wyjazd jogowy”.",
    arrow:
      "M497 201 C509 235 471 248 462 229 C455 211 490 216 474 241 Q462 259 417 271 M430 258 Q424 266 416 271 L434 275",
    style: "",
  },
  eventsDesktop: {
    src: eventsDesktop,
    alt: "Na komputerze filtry wydarzeń otwiera pierwsza ikona na pasku, po lewej stronie kalendarza.",
    arrow: "M105 15 Q102 40 66 40 M77 32 Q73 37 65 40 L78 47",
    style: "rounded-2xl",
  },
  eventsMenu: {
    src: eventsMenu,
    alt: "Filtry wydarzeń na telefonie są pod środkową ikoną z postacią w pozycji lotosu.",
    arrow: "M148 17 Q162 42 185 33 M174 29 L186 33 L180 43",
    style: "rounded-2xl",
  },
  retreatsDesktop: {
    src: retreatsDesktop,
    alt: "Na komputerze filtry wyjazdów otwiera ikona suwaków po lewej stronie kalendarza.",
    arrow: "M105 15 Q102 40 66 40 M77 32 Q73 37 65 40 L78 47",
    style: "rounded-2xl",
  },
  retreatsMenu: {
    src: retreatsMenu,
    alt: "Filtry wyjazdów na telefonie są pod ikoną suwaków na środku paska.",
    arrow: "M148 17 Q162 42 190 33 M179 29 L191 33 L185 43",
    style: "rounded-2xl",
  },
  format: {
    src: format,
    alt: "Wybrana opcja „Online” w sekcji „Forma”.",
    arrow: "M208 6 Q203 34 153 36 M163 28 L152 36 L165 41",
    style: "",
  },
  price: {
    src: price,
    alt: "Wybrany przedział 1001–2000 zł w sekcji „Cena za jedną osobę”.",
    arrow: "M113 166 Q80 169 66 145 M67 157 L65 144 L78 149",
    style: "",
  },
};

function Screen({ name }: { name: keyof typeof screens }) {
  const { src, alt, arrow, style } = screens[name];
  return (
    <div className={cn("relative", style)}>
      <Image unoptimized src={src} alt={alt} className={cn("h-auto w-full", style)} />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full text-[#337650]"
        viewBox={`0 0 ${src.width / 2} ${src.height / 2}`}
        fill="none"
      >
        <path
          d={arrow}
          stroke="white"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={arrow}
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

const frame =
  "overflow-hidden rounded-2xl bg-white shadow-[0_6px_28px_rgba(27,54,43,0.08)] ring-1 ring-black/5";

export type StepScreenName = keyof typeof screens;

const desktopScreens: Partial<Record<StepScreenName, StepScreenName>> = {
  eventsMenu: "eventsDesktop",
  retreatsMenu: "retreatsDesktop",
};

export const stepScreens: Partial<Record<Topic, (StepScreenName | undefined)[]>> = {
  events: [undefined, "event"],
  workshopsGuest: ["eventsMenu", "format"],
  retreats: ["retreat"],
  retreatsGuest: ["retreatsMenu", "price"],
  instructor: [undefined, "profile", "email"],
  solo: ["soloChoice", undefined, "soloTemplates"],
};

export function StepScreen({ name }: { name: StepScreenName }) {
  return (
    <div
      className={cn(
        frame,
        name === "event" && "pb-[6%]",
        name === "format" && "p-[7%]",
        name === "price" && "p-[7%] pb-0",
        (name === "retreat" || name === "retreatCreate") && "p-[6%]",
      )}
    >
      <Screen name={name} />
    </div>
  );
}

export function GuideImages({ topic }: { topic: Topic }) {
  const steps = stepScreens[topic];
  return (
    <div className={cn("mx-auto w-full max-w-[410px] space-y-4", steps && "hidden md:block")}>
      {topic === "studio" && (
        <div className={frame}>
          <Screen name="studio" />
        </div>
      )}
      {steps?.map((name) => name && <StepScreen key={name} name={desktopScreens[name] ?? name} />)}
    </div>
  );
}
