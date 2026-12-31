import { ArrowRight, CalendarDays, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { demo, guides } from "@/components/help/guides";
import { TextLink } from "@/components/help/Questions";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  project: "workshops",
  path: "/pomoc",
  title: "Centrum pomocy i FAQ | joga.yoga",
  description:
    "Jak dodać studio, przejąć profil instruktora lub prowadzić własne zapisy w trybie Solo? Pomoc dla nauczycieli, organizatorów i uczestników zajęć jogi.",
});

const profiles = [
  { topic: "studio", title: "Prowadzę studio", action: "Dodaj studio lub przejmij profil" },
  { topic: "instructor", title: "Uczę jogi", action: "Dodaj lub przejmij swój profil" },
  { topic: "solo", title: "Prowadzę zajęcia solo", action: "Włącz zapisy na swoje zajęcia" },
] as const;
const sections = [
  { title: "Organizuję wydarzenia i wyjazdy", items: [guides.events, guides.retreats] },
  { title: "Szukam zajęć lub wyjazdu", items: [guides.workshopsGuest, guides.retreatsGuest] },
];

export default function HelpPage() {
  return (
    <main className="mx-auto max-w-6xl bg-white px-5 py-9 text-zinc-800 md:px-8 md:py-16">
      <h1 className="text-balance text-[36px] font-semibold leading-[1.1] tracking-tight md:text-5xl">
        W czym możemy pomóc?
      </h1>
      <div className="mt-7 grid gap-3 md:mt-10 md:grid-cols-3 md:gap-4">
        {profiles.map(({ topic, title, action }) => (
          <Link
            className="group flex items-center gap-3 rounded-2xl border border-zinc-200 p-4 transition-colors hover:border-zinc-400 hover:bg-zinc-50 focus-visible:outline-offset-4 md:max-lg:flex-wrap md:max-lg:content-start md:max-lg:px-3 lg:py-5 xl:px-5"
            key={topic}
            href={guides[topic].path}
            prefetch={false}
          >
            <span aria-hidden className="relative shrink-0">
              <Image
                src={
                  topic === "studio"
                    ? "/images/logo/logo-studio.png"
                    : "/images/logo/logo-solo-instructor.png"
                }
                alt=""
                width={36}
                height={36}
                className="size-9 object-contain"
              />
              {topic === "solo" && (
                <CalendarDays className="absolute -right-1 -bottom-1 size-5 rounded bg-white p-0.5 text-[#306b49]" />
              )}
            </span>
            <div className="flex-1 md:max-lg:order-last md:max-lg:basis-full">
              <h2 className="text-lg font-semibold leading-tight tracking-tight min-[360px]:text-xl">
                {title}
              </h2>
              <p className="mt-1 text-balance text-base leading-5 text-zinc-600 md:max-xl:text-[15px]">
                {action}
              </p>
            </div>
            <ChevronRight
              aria-hidden
              className="ml-auto size-4 shrink-0 text-zinc-400 group-hover:text-zinc-700"
            />
          </Link>
        ))}
      </div>
      <div className="mt-10 grid gap-8 md:mt-14 md:grid-cols-2 lg:gap-12">
        {sections.map(({ title, items }) => (
          <section key={title}>
            <h2 className="mb-3 text-2xl font-semibold tracking-tight">{title}</h2>
            <ul className="divide-y divide-zinc-200 border-y border-zinc-200">
              {items.map(({ heading, path }) => (
                <li key={path}>
                  <Link
                    href={path}
                    prefetch={false}
                    className="flex items-center justify-between gap-3 py-4 text-lg font-medium hover:text-[#306b49]"
                  >
                    {heading}
                    <ArrowRight aria-hidden className="size-5 shrink-0 text-zinc-500" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap justify-between gap-x-6 text-[17px]">
        <TextLink link={demo} />
        <TextLink link={{ label: "Napisz do nas", href: "/contact" }} />
      </div>
    </main>
  );
}
