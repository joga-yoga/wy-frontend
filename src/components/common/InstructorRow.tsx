import { ChevronRight } from "lucide-react";

import { DetailPageLink } from "@/components/navigation/DetailPageLink";
import { cn } from "@/lib/utils";

import { HashedAvatar } from "./HashedAvatar";

export interface InstructorRowData {
  id: string;
  name: string;
  slug?: string | null;
  image_id?: string | null;
  short_bio?: string | null;
}

/** Keep the name alongside the portrait and give the introduction a full row on phones. */
export function InstructorRow({
  instructor,
  previousName,
  bioClassName,
}: {
  instructor: InstructorRowData;
  previousName?: string | null;
  bioClassName?: string;
}) {
  const href = instructor.slug ? `/instruktor/${instructor.slug}` : null;

  const row = (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 wrap-anywhere">
      <HashedAvatar
        seed={instructor.id}
        name={instructor.name}
        imageId={instructor.image_id}
        size={56}
      />
      <div>
        {previousName && <p className="text-sm text-gray-500 line-through">{previousName}</p>}
        <p className="text-item-title text-[#222222]">{instructor.name}</p>
      </div>
      {href && <ChevronRight className="size-5 text-gray-500" />}
      {instructor.short_bio && (
        <p className={cn("col-span-full text-reading text-gray-700 md:col-start-2", bioClassName)}>
          {instructor.short_bio}
        </p>
      )}
    </div>
  );

  return href ? <DetailPageLink href={href}>{row}</DetailPageLink> : row;
}
