"use client";

import "swiper/css";

import { lazy, memo, Suspense, useCallback } from "react";

import { WyImage } from "@/components/custom/WyImage";

import { PhotoGalleryDrawer } from "./PhotoGalleryDrawer";
import { PhotoGalleryGridPreview } from "./PhotoGalleryGridPreview";
import type { PhotoGalleryZoomProps } from "./PhotoGalleryZoom";
import { type GalleryProps, usePhotoGallery } from "./usePhotoGallery";

// Keep the already animated tiles mounted without rebuilding both responsive image grids on tap.
const Grid = memo(PhotoGalleryGridPreview);
const loadZoom = () => import("./PhotoGalleryZoom");
const Zoom = lazy(loadZoom);

function OfferZoom(props: PhotoGalleryZoomProps) {
  const { images, alt, zoomedIndex } = props;
  return (
    <Suspense
      fallback={
        <div className="relative min-h-0 flex-1" data-base-ui-swipe-ignore="">
          <WyImage
            src={images[zoomedIndex]}
            alt={alt + " " + (zoomedIndex + 1)}
            fill
            className="object-contain"
            sizes="100vw"
          />
        </div>
      }
    >
      <Zoom {...props} />
    </Suspense>
  );
}

// Opening the grid is synchronous. Only zooming a photo needs Swiper.
export function OfferPhotoGallery({ images, alt, className }: GalleryProps) {
  const drawer = usePhotoGallery(images);
  const { onOpenChange } = drawer;
  const openDrawer = useCallback(() => {
    onOpenChange(true);
    void loadZoom().catch(() => undefined);
  }, [onOpenChange]);

  if (!drawer.images.length) return null;

  return (
    <>
      <Grid
        images={drawer.images}
        alt={alt}
        className={className}
        onOpen={openDrawer}
        prioritizeCover
      />
      <PhotoGalleryDrawer {...drawer} alt={alt} Zoom={OfferZoom} />
    </>
  );
}
