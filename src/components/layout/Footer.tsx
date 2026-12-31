"use client";
import { useParams, usePathname } from "next/navigation";
import React from "react";
import { IoLogoFacebook, IoLogoInstagram } from "react-icons/io5";

import { PublicLink } from "@/components/navigation/PublicLink";
import { COOKIE_SETTINGS_OPEN_EVENT } from "@/lib/cookieConsent";
import { cn } from "@/lib/utils";

import { Separator } from "../ui/separator";

const COPYRIGHT_YEAR = 2026;

type FooterSectionDef = {
  title: string;
  links: { label: string; href: string; isExternal?: boolean }[];
};

/** Links to the public catalogues in every footer variant.
 *
 * Both are indexable and in the sitemap, and the footer is the one place every page links
 * from, so it is what keeps them from being crawler-only. The section goes in every branch
 * rather than only `main` because `project` is derived from the pathname, and everything that
 * is not a retreat or the two `dodaj` pages resolves to `workshops` — including `/studia` and
 * `/instruktorzy` themselves, which would otherwise be the pages missing the link to each other.
 *
 * The heading is a bare neutral label; the links name the destination with the phrase people
 * search for ("studia jogi"), which is also the anchor text Google reads. */
const DIRECTORY_SECTION: FooterSectionDef = {
  title: "Katalog",
  links: [
    { label: "Studia jogi", href: "/studia" },
    { label: "Instruktorzy jogi", href: "/instruktorzy" },
    { label: "Wydarzenia i warsztaty jogowe", href: "/wydarzenia" },
    { label: "Wyjazdy jogowe i retrity", href: "/wyjazdy" },
  ],
};

const HOME_AREAS: FooterSectionDef = {
  title: "Miasta i style",
  links: [
    { label: "Warszawa", href: "/warszawa/studia" },
    { label: "Kraków", href: "/krakow/studia" },
    { label: "Wrocław", href: "/wroclaw/studia" },
    { label: "Hatha joga", href: "/studia/hatha" },
    { label: "Hatha joga w Krakowie", href: "/krakow/studia/hatha" },
  ],
};

const ABOUT_SECTION: FooterSectionDef = {
  title: "O nas",
  links: [
    { label: "Blog", href: "/blog" },
    { label: "Kontakt", href: "/contact" },
  ],
};

function buildFooterSections(
  prefix: string,
  project: "main" | "retreats" | "workshops",
  isHome: boolean,
): FooterSectionDef[] {
  const help = {
    title: "Pomoc",
    links: [
      { label: "Centrum pomocy", href: "/pomoc" },
      { label: "Studio jogi", href: "/pomoc/studio" },
      { label: "Profil instruktora", href: "/pomoc/instruktor" },
      { label: "Solo Instruktor", href: "/pomoc/solo" },
      { label: "FAQ dla organizatorów", href: prefix + "/faq/organizers" },
      {
        label: "FAQ dla uczestników",
        href: prefix + "/faq/travelers",
      },
    ],
  };
  if (project === "main") return [DIRECTORY_SECTION, help, ABOUT_SECTION];
  return isHome
    ? [DIRECTORY_SECTION, HOME_AREAS, help, ABOUT_SECTION]
    : [help, DIRECTORY_SECTION, ABOUT_SECTION];
}

const FooterSection = ({ title, links, isHome }: FooterSectionDef & { isHome: boolean }) => {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <h3 className="text-footer-links font-bold text-gray-600">{title}</h3>
      {/* A 19px line with 6px of tap space on each side keeps the original 31px link rhythm. */}
      <ul className="-my-1.5 flex flex-col">
        {links.map((link) => (
          <li className="text-footer-links text-gray-600 hover:underline" key={link.label}>
            <PublicLink
              href={link.href}
              className="block w-fit max-w-full py-1.5 wrap-anywhere"
              prefetch={
                isHome || link.href === "/blog" || link.href.startsWith("/pomoc")
                  ? false
                  : undefined
              }
              target={link.isExternal ? "_blank" : undefined}
              rel={link.isExternal ? "noopener noreferrer" : undefined}
            >
              {link.label}
            </PublicLink>
          </li>
        ))}
      </ul>
    </div>
  );
};

export const LogoFooter = ({ className }: { className?: string }) => {
  return (
    <div className={cn("flex flex-col items-center gap-2 md:gap-3", className)}>
      <p
        className={`flex items-center text-[min(1.25rem,10vw)] leading-7 font-semibold text-gray-600`}
      >
        joga
        <span
          className={cn(
            "inline-block rounded-md leading-[100%] pl-[2px] pt-[2px] pb-[4px] pr-[6px] bg-gray-600 text-white",
          )}
        >
          .yoga
        </span>
      </p>
    </div>
  );
};

const FooterBottom = ({ onOpenCookieSettings }: { onOpenCookieSettings: () => void }) => {
  return (
    <>
      <div className="flex w-full md:justify-start mb-6 md:mb-6">
        <LogoFooter />
      </div>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-footer-links text-gray-600 order-2 md:order-1">
          <span className="w-full text-sm/4 md:w-auto">{`© ${COPYRIGHT_YEAR} All Rights Reserved`}</span>
          <span aria-hidden="true" className="hidden md:block">
            ·
          </span>
          <PublicLink href="/policy" className="hover:underline">
            Prywatność
          </PublicLink>
          <span aria-hidden="true">·</span>
          <PublicLink href="/terms" className="hover:underline">
            Warunki
          </PublicLink>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            className="text-left hover:text-gray-700 hover:underline"
            onClick={onOpenCookieSettings}
          >
            Ustawienia plików cookie
          </button>
        </div>
        <div className="flex items-center gap-5 order-1 md:order-2">
          <PublicLink
            href="https://www.facebook.com/groups/wyjazdyjogowe"
            className="text-gray-800 duration-200 hover:text-gray-600"
            target="_blank"
            rel="noopener noreferrer nofollow"
            aria-label="Facebook"
          >
            <IoLogoFacebook className="h-6 w-6" />
          </PublicLink>
          <PublicLink
            href="https://www.instagram.com/wyjazdy.yoga/"
            className="text-gray-800 duration-200 hover:text-gray-600"
            target="_blank"
            rel="noopener noreferrer nofollow"
            aria-label="Instagram"
          >
            <IoLogoInstagram className="h-6 w-6" />
          </PublicLink>
        </div>
      </div>
    </>
  );
};

// The prerendered homepage and the browser can see different pathnames.
// Let the page select its link tree before hydration.
export const Footer: React.FC<{ isHome?: boolean }> = ({ isHome = false }) => {
  const params = useParams();
  const pathname = usePathname();
  const isInstructorDraftTechnicalPage =
    pathname.startsWith("/instruktor/dodaj/preview/") ||
    pathname.startsWith("/instruktor/dodaj/claim/") ||
    pathname.startsWith("/instructor/dodaj/preview/") ||
    pathname.startsWith("/instructor/dodaj/claim/");
  const isCtaPage =
    pathname === "/wyjazdy/dodaj" ||
    pathname === "/retreats/dodaj" ||
    pathname === "/wydarzenia/dodaj" ||
    pathname === "/workshops/dodaj" ||
    pathname === "/instruktor/dodaj" ||
    pathname === "/instructor/dodaj";
  const isEventPage = !!params.slug && !isCtaPage;
  const project: "main" | "retreats" | "workshops" =
    pathname === "/instruktor/dodaj" || pathname === "/instructor/dodaj"
      ? "main"
      : pathname.startsWith("/wyjazdy") || pathname.startsWith("/retreats")
        ? "retreats"
        : "workshops";
  const sectionPrefix = project === "retreats" ? "/wyjazdy" : "/wydarzenia";
  const sections = buildFooterSections(sectionPrefix, project, isHome);

  const handleOpenCookieSettings = () => {
    window.dispatchEvent(new CustomEvent(COOKIE_SETTINGS_OPEN_EVENT));
  };

  if (isInstructorDraftTechnicalPage) {
    return null;
  }

  return (
    <>
      <footer className="@container w-full wrap-anywhere bg-gray-100">
        <div
          className={cn(
            "mx-auto pt-10 pb-[100px] md:pb-10",
            isHome ? "max-w-[1440px] px-[min(8.5vw,32px)] lg:px-20" : "container-wy px-5 md:px-8",
            isEventPage && "pb-[160px] md:pb-[160px]",
          )}
        >
          <div
            className={
              isHome
                ? "grid grid-cols-1 gap-x-5 gap-y-7 @[19rem]:grid-cols-2 md:grid-cols-[1.2fr_1fr_1fr_0.65fr] lg:gap-x-10"
                : "flex flex-col md:flex-row md:items-start md:justify-start gap-10 md:gap-20"
            }
          >
            {sections.map((section) => (
              <FooterSection key={section.title} {...section} isHome={isHome} />
            ))}
          </div>
          <Separator className="my-6" />
          <FooterBottom onOpenCookieSettings={handleOpenCookieSettings} />
        </div>
      </footer>
    </>
  );
};
