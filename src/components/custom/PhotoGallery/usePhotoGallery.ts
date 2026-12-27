import { useMemo, useState } from "react";

export interface GalleryProps {
  images: (string | null | undefined)[] | null | undefined;
  alt: string;
  className?: string;
}

function dedupeImages(images: (string | null | undefined)[] | null | undefined): string[] {
  return Array.from(new Set(images?.filter((image): image is string => Boolean(image)) ?? []));
}

export function usePhotoGallery(rawImages: GalleryProps["images"]) {
  const [open, onOpenChange] = useState(false);
  const images = useMemo(() => dedupeImages(rawImages), [rawImages]);
  return { images, open, onOpenChange };
}
