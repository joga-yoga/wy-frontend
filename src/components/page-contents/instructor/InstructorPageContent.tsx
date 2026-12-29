"use client";

import { useMemo } from "react";

import type { InstructorPublicSchedulePreviewResponse } from "@/app/(public)/instructor/[slug]/schedule/types";
import type { StudioCardData } from "@/components/common/StudioCard";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import type { InstructorDetails } from "@/types/instructor";

import { InstructorClaim } from "./components/InstructorClaim";
import { buildInstructorProfileViewModel } from "./components/viewModel";
import { InstructorProfileContent } from "./InstructorProfileContent";

interface InstructorPageContentProps {
  data: InstructorDetails;
  claimContact: string;
  schedulePreview?: InstructorPublicSchedulePreviewResponse | null;
  studios?: StudioCardData[];
}

export function InstructorPageContent({
  data,
  claimContact,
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
            <Dialog>
              <DialogTrigger render={<Button variant="green" size="cta" className="mt-4 w-full" />}>
                Zarządzaj profilem
              </DialogTrigger>
              <DialogContent
                closeLabel="Zamknij"
                className="max-h-[90dvh] overflow-y-auto rounded-2xl sm:max-w-sm"
              >
                <InstructorClaim key={slug} slug={slug} contact={claimContact} inDialog />
              </DialogContent>
            </Dialog>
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
