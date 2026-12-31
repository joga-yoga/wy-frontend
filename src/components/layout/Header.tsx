"use client";
import { ChevronLeft, LogOut } from "lucide-react";
import { LayoutGroup, motion, useScroll, useTransform } from "motion/react";
import { usePathname } from "next/navigation";
import React from "react";
import { IoChevronBack, IoPersonOutline } from "react-icons/io5";

import { LinkWithBlocker } from "@/app/account/partner/components/EventForm/block-navigation/link";
import { HashedAvatar } from "@/components/common/HashedAvatar";
import { BookmarkButton } from "@/components/custom/BookmarkButton";
import { PublicLink } from "@/components/navigation/PublicLink";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useEventsFilter } from "@/context/EventsFilterContext";
import { type NavigationOriginRecord, readNavigationOrigin } from "@/lib/navigation-origin";
import { personInitials, personLabel } from "@/lib/personDisplay";
import { cn } from "@/lib/utils";

import CustomPlusIconMobile from "../icons/CustomPlusIconMobile";
import LogoBlackIcon from "../icons/LogoBlackIcon";
import { LogoFooter } from "./Footer";

// Transition matching Airbnb's cubic-bezier(0.2, 0, 0, 1)
const INDICATOR_TRANSITION = { duration: 0.5, ease: [0.2, 0, 0, 1] as const };
const TAB_ACTIVE_COLOR = "#222222";
const TAB_INACTIVE_COLOR = "#717171";
const TAB_INTERACTION_TRANSITION = { duration: 0.3, ease: [0.2, 0, 0, 1] as const };
const TAB_ICON_VARIANTS = {
  rest: { scale: 1 },
  hover: { scale: 1.16 },
  tap: { scale: 1.04 },
};
const TAB_COMPACT_SCROLL_DISTANCE = 120;
const getTabLabelVariants = (isActive: boolean) => ({
  rest: { color: isActive ? TAB_ACTIVE_COLOR : TAB_INACTIVE_COLOR },
  hover: { color: TAB_ACTIVE_COLOR },
  tap: { color: TAB_ACTIVE_COLOR },
});

interface ProfileHeaderProps {
  isSticky?: boolean;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({ isSticky = true }) => {
  const { user, signOut } = useAuth();
  const pathname = usePathname();
  const logoHref = pathname === "/account/partner" ? "/" : "/account/partner";

  return (
    <header
      className={cn("w-full text-primary border-b bg-background", isSticky && "sticky top-0 z-40")}
    >
      <div className="w-full px-3 md:px-4 md:pl-[22px] h-16 flex items-center justify-between">
        <LinkWithBlocker
          href={logoHref}
          className="flex items-center justify-center w-[40px] h-[40px]"
        >
          <LogoBlackIcon className="h-full w-full" />
        </LinkWithBlocker>

        <div className="flex items-center gap-4">
          {user && (
            <LinkWithBlocker href="/account/partner/profile">
              <span className="text-sm font-medium cursor-pointer hover:underline">
                {user.email}
              </span>
            </LinkWithBlocker>
          )}
          <Button
            variant="ghost"
            size="icon"
            aria-label="Log out"
            className="hover:bg-gray-700 hover:text-white"
            onClick={signOut}
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
};

/**
 * @param force  Render even on a route that normally suppresses the site header.
 *
 * The suppression list below is pathname-based, which cannot tell a **managed** studio's page
 * (own hero, own overlay header) from an **unclaimed directory** listing's page (no hero, and
 * so no header at all until this existed). That distinction is resolved on the server, so the
 * page that knows passes `force` rather than the header guessing.
 */
export const PublicHeader = ({ force = false }: { force?: boolean } = {}) => {
  const { user } = useAuth();
  const { isBookmarksActive, toggleBookmarksView } = useEventsFilter();
  const pathname = usePathname();

  // The server can see the internal route while the browser sees its Polish URL.
  // Both must render the same tabs, active indicator and catalogue actions.
  const [, section, subpage] = pathname.split("/");
  const isWyjazdy = section === "wyjazdy" || section === "retreats";
  const isWorkshops = section === "wydarzenia" || section === "workshops";
  const isWydarzenia = isWorkshops || section === "kursy" || section === "courses";
  const isCataloguePage = !subpage && (isWorkshops || isWyjazdy);
  const isHelpPage = section === "pomoc" || ((isWorkshops || isWyjazdy) && subpage === "faq");
  const isStudioMarketingPage = pathname === "/system-dla-studiow-jogi";
  // A studio page draws its own overlay header on its hero image, so the site header would
  // be a second one. True of a **managed** studio's page and its schedule and class leaves;
  // not true of the directory pages, which have no hero (the source carries no images) and
  // were rendering with no header at all.
  //
  // The claimed-vs-directory distinction is resolved on the server, so it cannot be made
  // from the pathname here. Those pages pass `force` instead.
  const isStudioPage = pathname.startsWith("/studio/");
  const isCtaPage =
    pathname === "/wyjazdy/dodaj" ||
    pathname === "/retreats/dodaj" ||
    pathname === "/wydarzenia/dodaj" ||
    pathname === "/workshops/dodaj" ||
    pathname.startsWith("/instruktor/dodaj") ||
    pathname.startsWith("/instructor/dodaj");
  const isInstructorScheduleOrClassesPage =
    pathname.startsWith("/instruktor/") &&
    (pathname.includes("/grafik") || pathname.includes("/zajecia"));

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  // Public pages lead into B2C (spec-b2b §2/§7) — the mode is derivable from the
  // route, and the pinned switch inside /account is how a partner reaches B2B from
  // here, not this icon directly.
  // No `?next=`: logging in from the header always lands on /account. Sending the user
  // back to the public page they clicked from defeats the point of the click.
  const accountHref = mounted && user ? "/account" : "/account/login";
  const createHref = isStudioMarketingPage
    ? "/studio/dodaj"
    : isWyjazdy
      ? "/wyjazdy/dodaj"
      : "/wydarzenia/dodaj";
  const { scrollY } = useScroll();
  const compactProgress = useTransform(scrollY, [0, TAB_COMPACT_SCROLL_DISTANCE], [0, 1]);
  const tabIconOpacity = useTransform(compactProgress, [0, 0.5], [1, 0]);
  const tabIconScale = useTransform(compactProgress, [0, 0.5], [1, 0]);
  const mobileTabIconHeight = useTransform(compactProgress, [0, 1], [36, 0]);
  const mobileTabIconMarginBottom = useTransform(compactProgress, [0, 1], [0, -2]);

  const [navigationOrigin, setNavigationOrigin] = React.useState<NavigationOriginRecord | null>(
    null,
  );
  React.useEffect(() => {
    setNavigationOrigin(readNavigationOrigin(pathname));
  }, [pathname]);
  const storedOrigin = navigationOrigin?.target === pathname ? navigationOrigin.origin : null;
  if (
    !force &&
    (pathname === "/" || isStudioPage || isCtaPage || isInstructorScheduleOrClassesPage)
  ) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background @container">
      <div className="container mx-auto px-[min(5vw,20px)] md:px-8 h-[64px] md:h-20 relative flex items-stretch">
        <PublicLink
          href="/"
          aria-label="Strona główna"
          className="hidden md:flex items-center shrink-0 self-center"
        >
          <LogoFooter />
        </PublicLink>

        {/* Mobile: back button with a trusted origin, logo otherwise */}
        <PublicLink
          href={storedOrigin ?? "/"}
          aria-label={storedOrigin ? "Wróć" : "Strona główna"}
          className="flex md:hidden items-center shrink-0 self-center"
          data-testid="public-header-mobile-navigation"
        >
          {storedOrigin ? (
            <div className="h-10 w-10 bg-gray-100 rounded-full text-black flex items-center justify-center hover:bg-gray-200 duration-200">
              <IoChevronBack className="h-6 w-6 ml-[-2px]" />
            </div>
          ) : (
            <LogoFooter />
          )}
        </PublicLink>

        {/* Center: Airbnb-style flat tabs with sliding underline — absolutely centered on desktop */}
        <div className="hidden sm:flex absolute inset-y-0 left-1/2 -translate-x-1/2 items-center gap-[35px]">
          <LayoutGroup id="public-header-desktop-tabs">
            <PublicLink
              href="/wydarzenia"
              aria-current={isCataloguePage && isWydarzenia ? "page" : undefined}
              className="relative h-full"
            >
              <motion.span
                initial="rest"
                animate="rest"
                whileHover={isWydarzenia ? undefined : "hover"}
                whileTap={isWydarzenia ? undefined : "tap"}
                className="flex items-center gap-1.5 h-full"
              >
                <motion.span
                  variants={TAB_ICON_VARIANTS}
                  transition={TAB_INTERACTION_TRANSITION}
                  aria-hidden="true"
                >
                  <img
                    src="/images/logo/logo-workshops.png"
                    className={cn("w-7 h-7", isHelpPage && "grayscale")}
                    alt=""
                  />
                </motion.span>
                <motion.span
                  variants={getTabLabelVariants(isWydarzenia)}
                  transition={TAB_INTERACTION_TRANSITION}
                  className="text-md font-medium whitespace-nowrap"
                >
                  Wydarzenia
                </motion.span>
              </motion.span>
              {isWydarzenia && (
                <motion.span
                  layoutId="underline"
                  initial={false}
                  transition={INDICATOR_TRANSITION}
                  aria-hidden="true"
                  className="absolute bottom-[18px] inset-x-0 h-[3px] bg-[#222222] rounded-[1.5px]"
                />
              )}
            </PublicLink>
            <PublicLink
              href="/wyjazdy"
              aria-current={isCataloguePage && isWyjazdy ? "page" : undefined}
              className="relative h-full"
            >
              <motion.span
                initial="rest"
                animate="rest"
                whileHover={isWyjazdy ? undefined : "hover"}
                whileTap={isWyjazdy ? undefined : "tap"}
                className="flex items-center gap-1.5 h-full"
              >
                <motion.span
                  variants={TAB_ICON_VARIANTS}
                  transition={TAB_INTERACTION_TRANSITION}
                  aria-hidden="true"
                >
                  <img
                    src="/images/logo/logo-retreats.png"
                    className={cn("w-7 h-7", isHelpPage && "grayscale")}
                    alt=""
                  />
                </motion.span>
                <motion.span
                  variants={getTabLabelVariants(isWyjazdy)}
                  transition={TAB_INTERACTION_TRANSITION}
                  className="text-md font-medium whitespace-nowrap"
                >
                  Wyjazdy
                </motion.span>
              </motion.span>
              {isWyjazdy && (
                <motion.span
                  layoutId="underline"
                  initial={false}
                  transition={INDICATOR_TRANSITION}
                  aria-hidden="true"
                  className="absolute bottom-[18px] inset-x-0 h-[3px] bg-[#222222] rounded-[1.5px]"
                />
              )}
            </PublicLink>
          </LayoutGroup>
        </div>

        {/* Right Section: Actions & Profile */}
        <div className="ml-auto flex items-center gap-[min(3vw,12px)] self-center">
          <PublicLink
            href={createHref}
            passHref
            className={cn(
              isStudioMarketingPage
                ? "hidden"
                : isCataloguePage
                  ? "hidden @[20rem]:max-sm:inline-block lg:inline-block"
                  : "hidden md:inline-block",
            )}
          >
            <button className="text-md py-2.5 hover:underline">
              <p className="text-black font-medium">
                {isWyjazdy ? "Dodaj wyjazd" : "Dodaj wydarzenie"}
              </p>
            </button>
          </PublicLink>
          <PublicLink
            href={createHref}
            passHref
            aria-label={
              isStudioMarketingPage
                ? "Dodaj lub potwierdź studio"
                : isWyjazdy
                  ? "Dodaj wyjazd"
                  : "Dodaj wydarzenie"
            }
            className={cn(
              "group relative size-[40px] shrink-0 items-center justify-center text-black",
              isStudioMarketingPage
                ? "inline-flex"
                : isCataloguePage
                  ? "inline-flex @[20rem]:max-sm:hidden lg:hidden"
                  : "md:hidden",
            )}
          >
            <CustomPlusIconMobile className="size-[40px]" />
          </PublicLink>

          {isCataloguePage && (
            <BookmarkButton
              isActive={isBookmarksActive}
              label={isBookmarksActive ? "Pokaż wszystkie" : "Pokaż zapisane"}
              toggleHandler={toggleBookmarksView}
              size="large"
              className="hidden md:flex"
            />
          )}

          <PublicLink href={accountHref} passHref className="flex items-center justify-center">
            {/* Partner is auth/back-office only (spec-b2b §6) — nothing public, including
                this header, renders from it. A signed-in visitor gets their own B2C avatar;
                anonymous visitors keep the generic icon.

                The `mounted` guard is load-bearing: auth state is client-only, so rendering
                the avatar during SSR would reintroduce the hydration mismatch this guard
                exists to prevent. Both branches must agree on the server and first client
                render, which they do — `mounted` is false for both. */}
            <button aria-label="Account">
              {/* `user.email` is typed as required but is genuinely absent in the window
                  between decoding the JWT and `refreshUser()` landing (and for any token
                  minted without an email claim). Falling through to the generic icon there
                  is both correct-looking and keeps a missing field from throwing inside the
                  layout — this header renders on every public page. */}
              {mounted && user && (user.name || user.email) ? (
                <div className="rounded-full transition-opacity duration-200 hover:opacity-80">
                  <HashedAvatar
                    seed={user.id}
                    name={personLabel(user.name, user.email ?? "").primary}
                    initialsOverride={personInitials(user.name, user.email ?? "")}
                    imageId={user.image_id}
                    size={40}
                  />
                </div>
              ) : (
                <div className="size-[40px] bg-gray-100 rounded-full text-black flex items-center justify-center hover:bg-gray-200 duration-200">
                  <IoPersonOutline className="size-[24px]" />
                </div>
              )}
            </button>
          </PublicLink>
        </div>
      </div>

      {/* Mobile tab switcher — Airbnb-style: large emoji icon above text label */}
      {isCataloguePage && (
        <div className="sm:hidden flex justify-around gap-2 border-t border-gray-100 px-2 @[20rem]:px-[40px]">
          <LayoutGroup id="public-header-mobile-tabs">
            <PublicLink
              href="/wydarzenia"
              aria-current={isCataloguePage && isWydarzenia ? "page" : undefined}
              className="min-w-[68px]"
            >
              <motion.span
                initial="rest"
                animate="rest"
                whileHover={isWydarzenia ? undefined : "hover"}
                whileTap={isWydarzenia ? undefined : "tap"}
                className="flex flex-col items-center pt-2 pb-0 md:pb-4 gap-0"
              >
                <motion.span
                  style={{
                    height: mobileTabIconHeight,
                    marginBottom: mobileTabIconMarginBottom,
                    opacity: tabIconOpacity,
                    scale: tabIconScale,
                  }}
                  className="flex items-center justify-center overflow-hidden"
                >
                  <motion.span
                    variants={TAB_ICON_VARIANTS}
                    transition={TAB_INTERACTION_TRANSITION}
                    aria-hidden="true"
                  >
                    <img src="/images/logo/logo-workshops.png" className="w-9 h-9" alt="" />
                  </motion.span>
                </motion.span>
                {/* Underline is only as wide as the text label */}
                <span className="relative inline-block pb-[6px]">
                  <motion.span
                    variants={getTabLabelVariants(isWydarzenia)}
                    transition={TAB_INTERACTION_TRANSITION}
                    className="text-sm font-semibold"
                  >
                    Wydarzenia
                  </motion.span>
                  {isWydarzenia && (
                    <motion.span
                      layoutId="underline"
                      initial={false}
                      transition={INDICATOR_TRANSITION}
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-[3px] bg-[#222222] rounded-t-[1.5px]"
                    />
                  )}
                </span>
              </motion.span>
            </PublicLink>
            <PublicLink
              href="/wyjazdy"
              aria-current={isCataloguePage && isWyjazdy ? "page" : undefined}
              className="min-w-[68px]"
            >
              <motion.span
                initial="rest"
                animate="rest"
                whileHover={isWyjazdy ? undefined : "hover"}
                whileTap={isWyjazdy ? undefined : "tap"}
                className="flex flex-col items-center pt-2 pb-0 md:pb-4 gap-0"
              >
                <motion.span
                  style={{
                    height: mobileTabIconHeight,
                    marginBottom: mobileTabIconMarginBottom,
                    opacity: tabIconOpacity,
                    scale: tabIconScale,
                  }}
                  className="flex items-center justify-center overflow-hidden"
                >
                  <motion.span
                    variants={TAB_ICON_VARIANTS}
                    transition={TAB_INTERACTION_TRANSITION}
                    aria-hidden="true"
                  >
                    <img src="/images/logo/logo-retreats.png" className="w-9 h-9" alt="" />
                  </motion.span>
                </motion.span>
                {/* Underline is only as wide as the text label */}
                <span className="relative inline-block pb-[6px]">
                  <motion.span
                    variants={getTabLabelVariants(isWyjazdy)}
                    transition={TAB_INTERACTION_TRANSITION}
                    className="text-sm font-semibold"
                  >
                    Wyjazdy
                  </motion.span>
                  {isWyjazdy && (
                    <motion.span
                      layoutId="underline"
                      initial={false}
                      transition={INDICATOR_TRANSITION}
                      aria-hidden="true"
                      className="absolute bottom-0 inset-x-0 h-[3px] bg-[#222222] rounded-t-[1.5px]"
                    />
                  )}
                </span>
              </motion.span>
            </PublicLink>
          </LayoutGroup>
        </div>
      )}
    </header>
  );
};
