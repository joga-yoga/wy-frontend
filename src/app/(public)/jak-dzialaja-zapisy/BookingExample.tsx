"use client";

import { Check, ChevronDown, MessageCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const lesson = {
  when: "Wtorek, 18.00",
  name: "Joga od podstaw",
  booked: 7,
  capacity: 10,
};

const modes = { booking: "Zapisy online", contact: "Tylko kontakt" } as const;

export function BookingExample() {
  const [mode, setMode] = useState<keyof typeof modes>("booking");
  const [tried, setTried] = useState(false);
  const contact = mode === "contact";
  const confirmed = tried && !contact;
  const count = lesson.booked + Number(confirmed);

  return (
    <div className="mt-5 md:mt-8">
      <fieldset className="flex w-full rounded-full bg-gray-100 p-1 sm:w-fit">
        <legend className="sr-only">Sposób zapisu</legend>
        {(["booking", "contact"] as const).map((option) => (
          <label key={option} className="flex-1 cursor-pointer sm:flex-auto">
            <input
              type="radio"
              name="mode"
              value={option}
              className="peer sr-only"
              checked={mode === option}
              onChange={() => {
                setMode(option);
                setTried(false);
              }}
            />
            <span className="flex min-h-10 items-center justify-center rounded-full px-2 font-medium text-gray-600 peer-checked:bg-white peer-checked:text-gray-900 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-gray-700 sm:px-7">
              {modes[option]}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="mt-6 grid items-start gap-5 md:grid-cols-[1fr_0.85fr] md:gap-10">
        <section aria-labelledby="student-view">
          <p className="text-base font-medium text-gray-600">{lesson.when}</p>
          <h2
            id="student-view"
            className="mt-1 text-[26px] leading-tight font-semibold tracking-tight"
          >
            Pierwszy raz na macie?
          </h2>
          <p className="mt-1 font-medium">{lesson.name} · 60 min · Ania · 40 zł</p>
          <p className="mt-3 text-base leading-snug text-gray-700">
            Nie musisz znać nazw pozycji. Pokażę Ci, od czego zacząć. Przyjdź 10 minut wcześniej.
          </p>
          <div className="mt-3 divide-y border-y" key={mode}>
            <LessonDetail
              title="Co zabrać?"
              answer="Wygodny strój i wodę. Matę znajdziesz na sali."
            />
            <LessonDetail
              title={contact ? "Kiedy miejsce jest pewne?" : "Jak odwołać udział?"}
              answer={
                contact
                  ? "Gdy organizator potwierdzi Twój udział."
                  : "Do wtorku do godz. 12.00. Po zapisie wybierz „Cofnij próbny zapis”."
              }
            />
          </div>
          <Button
            type="button"
            className="mt-4 w-full transition-none"
            size="cta"
            variant={tried ? "outline" : "green"}
            onClick={() => setTried(!tried)}
          >
            {tried
              ? contact
                ? "Zacznij od nowa"
                : "Cofnij próbny zapis"
              : contact
                ? "Zapytaj o miejsce"
                : "Wypróbuj zapis"}
          </Button>
          <div role="status" aria-atomic="true">
            {tried && (
              <div className="mt-3 flex items-start gap-2 text-base leading-snug">
                {contact ? (
                  <MessageCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
                ) : (
                  <Check className="mt-0.5 size-5 shrink-0 text-brand-green-700" aria-hidden />
                )}
                <p>
                  {contact ? (
                    "Miejsce nie jest jeszcze zarezerwowane. To tylko przykład pytania. Niczego nie wysyłamy."
                  ) : (
                    <>
                      Miejsce potwierdzone. <br />
                      {lesson.when}, sala na parterze.
                    </>
                  )}
                </p>
              </div>
            )}
          </div>
        </section>
        <section
          aria-labelledby="studio-view"
          className="rounded-2xl bg-brand-green-700/[0.07] p-4 md:p-7"
        >
          <h2 id="studio-view" className="text-base font-medium text-gray-600">
            Co widzi studio?
          </h2>
          <p className="mt-1 hidden text-2xl leading-tight font-semibold md:block">{lesson.name}</p>
          <p className="hidden text-gray-700 md:block">{lesson.when}</p>
          <div
            className="my-3 grid grid-cols-10 gap-1.5 md:my-7 md:grid-cols-5 md:gap-5"
            aria-hidden
          >
            {Array.from({ length: lesson.capacity }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "relative mx-auto flex aspect-[1/2] w-full max-w-9 items-center justify-center rounded border-[1.5px]",
                  i >= count
                    ? "border-dashed border-gray-400"
                    : "border-transparent bg-brand-green-700/35 before:absolute before:inset-x-0 before:top-1 before:h-px before:bg-white/70",
                  confirmed && i === lesson.booked && "bg-brand-green-700",
                )}
              >
                {confirmed && i === lesson.booked && (
                  <Check className="size-4 text-white md:size-5" />
                )}
              </span>
            ))}
          </div>
          <p
            aria-live="polite"
            aria-atomic="true"
            className="text-base font-medium md:border-t md:border-gray-300 md:pt-4 md:text-lg"
          >
            {count} osób na liście · {lesson.capacity - count} wolne miejsca
          </p>
          <p className="mt-1 text-base leading-snug text-gray-600">
            {contact
              ? "Samo pytanie nie zmienia listy."
              : confirmed
                ? "Po odwołaniu zapisu miejsce znów będzie wolne."
                : "Wybierz „Wypróbuj zapis” i zobacz, co się zmieni."}
          </p>
        </section>
      </div>
    </div>
  );
}

function LessonDetail({ title, answer }: { title: string; answer: string }) {
  return (
    <details className="group">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-medium [&::-webkit-details-marker]:hidden">
        {title} <ChevronDown className="size-4 group-open:rotate-180" aria-hidden />
      </summary>
      <p className="pb-3 text-gray-600">{answer}</p>
    </details>
  );
}
