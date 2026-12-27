"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";

import { isOfferDetailPath } from "@/lib/navigation-origin";

// Streaming can briefly bring even the footer into view while the offer loads.
// Keep real anchors and Next navigation without competing with the photo grid.
export function PublicLink(props: ComponentProps<typeof Link>) {
  const pathname = usePathname();
  return <Link {...props} prefetch={isOfferDetailPath(pathname) ? false : props.prefetch} />;
}
