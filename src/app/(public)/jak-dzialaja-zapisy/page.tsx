import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BookingExample } from "./BookingExample";

export const metadata: Metadata = {
  title: "Jak działają zapisy na zajęcia jogi? | joga.yoga",
  description:
    "Wypróbuj zapis na zajęcia i zobacz, kiedy miejsce w grupie jest potwierdzone. Bez zakładania konta.",
  alternates: { canonical: "/jak-dzialaja-zapisy" },
};

export default function BookingExamplePage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-5 pt-5 pb-12 text-gray-800 md:py-12">
      <h1 className="text-[32px] leading-[1.1] font-semibold tracking-tight md:text-[44px]">
        Jak działają zapisy?
      </h1>
      <p className="mt-2 text-base leading-snug text-gray-600 md:text-lg">
        To tylko przykład. Nie zajmiesz miejsca w prawdziwej grupie.
      </p>
      <BookingExample />
      <section className="mt-8 border-t pt-6 md:flex md:items-center md:justify-between">
        <h2 className="text-xl font-semibold">Jak wyglądałoby to u Ciebie?</h2>
        <div className="flex flex-wrap gap-x-6 text-base font-medium">
          <Link
            className="inline-flex min-h-11 items-center gap-1 hover:underline"
            href="/studio/dodaj"
            prefetch={false}
          >
            Odszukaj swoją szkołę <ArrowRight size={17} aria-hidden />
          </Link>
          <Link
            className="inline-flex min-h-11 items-center gap-1 hover:underline"
            href="/instruktor/dodaj"
            prefetch={false}
          >
            Uczę samodzielnie <ArrowRight size={17} aria-hidden />
          </Link>
        </div>
      </section>
    </main>
  );
}
