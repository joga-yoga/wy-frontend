"use client";

import Link from "next/link";
import { useMemo } from "react";

import type { InstructorPublicSchedulePreviewResponse } from "@/app/(public)/instructor/[slug]/schedule/types";
import type { StudioCardData } from "@/components/common/StudioCard";
import { Button } from "@/components/ui/button";
import type { InstructorDetails } from "@/types/instructor";

import { buildInstructorProfileViewModel } from "./components/viewModel";
import { InstructorProfileContent } from "./InstructorProfileContent";

interface InstructorPageContentProps {
  data: InstructorDetails;
  schedulePreview?: InstructorPublicSchedulePreviewResponse | null;
  studios?: StudioCardData[];
}

export function InstructorPageContent({
  data,
  schedulePreview,
  studios = [],
}: InstructorPageContentProps) {
  const profile = useMemo(() => buildInstructorProfileViewModel(data), [data]);
  const { is_published: isPublished, is_listed, is_claimed, slug } = data.instructor;

  return (
    <InstructorProfileContent
      data={data}
      profile={profile}
      hideBottomAction={!isPublished || data.can_inquire === false}
      schedulePreview={schedulePreview}
      studios={studios}
      ownerAction={
        isPublished && is_listed && is_claimed === false && slug ? (
          <footer className="px-4 py-6 md:px-8">
            <p className="text-m-descript text-gray-700">To Twój profil?</p>
            <Button variant="green" size="cta" className="mt-4 w-full" asChild>
              <Link href={`/instruktor/${encodeURIComponent(slug)}/przejmij`} prefetch={false}>
                Zarządzaj profilem
              </Link>
            </Button>
          </footer>
        ) : undefined
      }
      notice={
        !isPublished ? (
          <div className="rounded-xl border border-border bg-muted px-4 py-3 text-sm italic leading-5 text-muted-foreground">
            Ten nauczyciel nie ma jeszcze publicznego profilu na joga.yoga.
          </div>
        ) : undefined
      }
    />
  );
}
