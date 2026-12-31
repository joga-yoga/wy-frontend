import { ArrowRight, ChevronDown } from "lucide-react";
import Link from "next/link";

import { StepScreen } from "./GuideImages";
import type { HelpLink, Question } from "./guides";

export function TextLink({ link }: { link: HelpLink }) {
  return (
    <Link
      href={link.href}
      prefetch={false}
      className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#306b49] underline-offset-4 hover:underline"
    >
      {link.label}
      <ArrowRight aria-hidden className="size-4 shrink-0" />
    </Link>
  );
}

export function Questions({ items }: { items: Question[] }) {
  return (
    <div className="divide-y divide-zinc-200 border-y border-zinc-200">
      {items.map(({ question, answer, link, screen }, index) => (
        <details className="group" key={question} open={index === 0}>
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-[18px] font-medium leading-snug text-zinc-800 hover:text-[#306b49] focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
            {question}
            <ChevronDown
              aria-hidden
              className="size-5 shrink-0 text-zinc-500 group-open:rotate-180"
            />
          </summary>
          <div className="max-w-[65ch] pb-5 text-[17px] leading-relaxed text-zinc-600">
            <p>{answer}</p>
            {screen && (
              <div className="mb-2 mt-4 max-w-[410px]">
                <StepScreen name={screen} />
              </div>
            )}
            {link && <TextLink link={link} />}
          </div>
        </details>
      ))}
    </div>
  );
}
