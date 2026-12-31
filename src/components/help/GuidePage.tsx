import { ArrowRight, ChevronRight } from "lucide-react";
import Link from "next/link";

import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";

import { GuideImages, StepScreen, type StepScreenName, stepScreens } from "./GuideImages";
import { guides, instructorActions, type Topic } from "./guides";
import { Questions, TextLink } from "./Questions";

export function guideMetadata(topic: Topic) {
  const { path, heading, description } = guides[topic];
  return buildPageMetadata({
    project: path.startsWith("/wyjazdy/") ? "retreats" : "workshops",
    path,
    title: heading + " | joga.yoga",
    description,
  });
}

function Step({ number, text, screen }: { number: number; text: string; screen?: StepScreenName }) {
  return (
    <li>
      <div className="flex items-start gap-3 text-[17px] leading-6 text-zinc-700 md:text-lg md:leading-7">
        <span
          aria-hidden
          className="mt-px grid size-6 shrink-0 place-items-center rounded-full border border-[#bad5c5] text-sm font-semibold text-[#306b49] md:size-7"
        >
          {number}
        </span>
        {text}
      </div>
      {screen && (
        <div className="mx-auto mt-3 max-w-[410px] md:hidden">
          <StepScreen name={screen} />
        </div>
      )}
    </li>
  );
}

export function GuidePage({ topic }: { topic: Topic }) {
  const guide = guides[topic];
  const { path, label, heading, steps, questions, action, related } = guide;
  const screens = stepScreens[topic];
  return (
    <main className="mx-auto w-full max-w-6xl bg-white px-5 pb-14 pt-5 text-zinc-800 md:px-8 md:pb-24 md:pt-8">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "joga.yoga", path: "/" },
          { name: "Pomoc", path: "/pomoc" },
          { name: label, path },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: questions.map(({ question, answer }) => ({
            "@type": "Question",
            name: question,
            acceptedAnswer: { "@type": "Answer", text: answer },
          })),
        }}
      />
      <nav
        aria-label="Ścieżka nawigacji"
        className="flex items-center gap-2 text-base text-zinc-500"
      >
        <Link
          href="/pomoc"
          prefetch={false}
          className="underline underline-offset-4 hover:text-zinc-900"
        >
          Pomoc
        </Link>
        <ChevronRight className="size-4" aria-hidden />
        <span aria-current="page">{label}</span>
      </nav>
      <div className="mt-7 grid items-center gap-8 md:mt-12 md:grid-cols-[1.25fr_1fr] md:gap-10 lg:gap-24">
        <div>
          <h1 className="text-balance text-[34px] font-semibold leading-[1.1] tracking-tight md:text-[42px] lg:text-[48px]">
            {heading}
          </h1>
          {"intro" in guide && (
            <p className="mt-4 text-lg leading-7 text-zinc-600">{guide.intro}</p>
          )}
          {topic === "instructor" && (
            <ol className="mt-6 space-y-5 md:hidden">
              {[steps[0], instructorActions.profile, instructorActions.email, steps[2]].map(
                (step, i) => (
                  <Step key={step} number={i + 1} text={step} screen={screens?.[i]} />
                ),
              )}
            </ol>
          )}
          <ol
            className={
              topic === "instructor"
                ? "hidden md:mt-8 md:block md:space-y-4"
                : "mt-6 space-y-4 md:mt-8"
            }
          >
            {steps.map((step, i) => (
              <Step
                key={step}
                number={i + 1}
                text={step}
                screen={topic === "instructor" ? undefined : screens?.[i]}
              />
            ))}
          </ol>
          <Link
            href={action.href}
            prefetch={false}
            className="mt-7 inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-zinc-800 px-6 py-3 text-base font-semibold text-white hover:bg-zinc-700"
          >
            {action.label}
            <ArrowRight className="size-5" aria-hidden />
          </Link>
        </div>
        <GuideImages topic={topic} />
      </div>
      <div className="mt-12 grid gap-10 md:mt-20 md:grid-cols-[2.4fr_1fr] lg:gap-20">
        <section aria-labelledby="questions">
          <h2
            className="mb-4 scroll-mt-24 text-2xl font-semibold tracking-tight md:text-[28px]"
            id="questions"
          >
            Pytania i odpowiedzi
          </h2>
          <Questions items={questions} />
        </section>
        <aside>
          <h2 className="mb-3 text-xl font-semibold">Zobacz też</h2>
          <ul>
            {related.map((link) => (
              <li key={link.href}>
                <TextLink link={link} />
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-zinc-200 pt-6 text-zinc-600">Masz inne pytanie?</p>
          <TextLink link={{ label: "Napisz do nas", href: "/contact" }} />
        </aside>
      </div>
    </main>
  );
}
