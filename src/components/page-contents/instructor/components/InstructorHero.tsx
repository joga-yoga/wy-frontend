"use client";

import { WyImage } from "@/components/custom/WyImage";

import { getInitials } from "./helpers";
import type { InstructorProfileViewModel } from "./viewModel";

type InstructorHeroProps = {
  hero: InstructorProfileViewModel["hero"];
};

export function InstructorHero({ hero }: InstructorHeroProps) {
  const initials = getInitials(hero.name);

  return (
    <section
      data-testid="instructor-hero"
      className="px-[18px] pb-3 pt-[18px] md:px-8 md:pb-6 md:pt-8"
    >
      <div
        data-testid="instructor-hero-card"
        className="grid w-full grid-cols-[min(23vw,104px)_minmax(0,1fr)] items-center gap-x-3 gap-y-4 rounded-[22px] bg-white p-4 shadow-[0_18px_42px_rgba(0,0,0,0.08)] md:min-h-[260px] md:grid-cols-[196px_minmax(0,1fr)] md:gap-x-8 lg:gap-x-10 md:rounded-[30px] md:p-8"
      >
        <div className="flex items-center justify-center">
          <div
            data-testid="instructor-hero-avatar"
            className="relative aspect-square w-full overflow-hidden rounded-full bg-[#F7F7F7] md:h-[190px] md:w-[190px]"
          >
            {hero.imageId ? (
              <WyImage
                src={hero.imageId}
                alt={hero.name}
                fill
                className="object-cover"
                sizes="(min-width: 768px) 190px, min(23vw, 104px)"
                priority
              />
            ) : (
              <span className="absolute inset-0 flex items-center justify-center text-[28px] font-semibold text-[#92400E] md:text-[52px]">
                {initials}
              </span>
            )}
          </div>
        </div>

        <div
          data-testid="instructor-hero-info"
          className="contents md:flex md:min-w-0 md:max-w-[620px] md:flex-col md:justify-center md:self-stretch"
        >
          <h1
            data-testid="instructor-hero-name"
            className="wrap-anywhere text-page-title text-[#222222] md:text-[36px] md:leading-[1.1] xl:text-[54px] xl:leading-[58px]"
          >
            {hero.name}
          </h1>

          {hero.shortBio && (
            <p
              data-testid="instructor-hero-short-bio"
              className="col-span-full wrap-anywhere text-reading text-gray-700 md:mt-5 md:max-w-[560px] md:text-descr-under-big-head md:leading-[30px]"
            >
              {hero.shortBio}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
