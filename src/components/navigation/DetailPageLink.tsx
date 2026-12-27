"use client";

import type { ComponentProps } from "react";

import { PublicLink } from "@/components/navigation/PublicLink";
import { writeNavigationOrigin } from "@/lib/navigation-origin";

type DetailPageLinkProps = Omit<ComponentProps<typeof PublicLink>, "href" | "onNavigate"> & {
  href: string;
};

export function DetailPageLink({ href, ...props }: DetailPageLinkProps) {
  const recordOrigin = () => {
    const target = new URL(href, window.location.origin).pathname;
    writeNavigationOrigin(target, window.location.pathname);
  };

  return <PublicLink {...props} href={href} onNavigate={recordOrigin} />;
}
