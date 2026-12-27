"use client";

import "swiper/css";

import { PhotoGalleryDrawer } from "./PhotoGalleryDrawer";
import { PhotoGalleryGridPreview } from "./PhotoGalleryGridPreview";
import { PhotoGallerySwiperPreview } from "./PhotoGallerySwiperPreview";
import PhotoGalleryZoom from "./PhotoGalleryZoom";
import { type GalleryProps, usePhotoGallery } from "./usePhotoGallery";

export function PhotoGallery({
  images: rawImages,
  alt,
  variant = "swiper",
  className,
}: GalleryProps & { variant?: "swiper" | "grid" }) {
  const drawer = usePhotoGallery(rawImages);
  const { images } = drawer;
  const openDrawer = () => drawer.onOpenChange(true);

  return (
    <>
      {variant === "grid" ? (
        <PhotoGalleryGridPreview
          images={images}
          alt={alt}
          className={className}
          onOpen={openDrawer}
        />
      ) : (
        <PhotoGallerySwiperPreview
          images={images}
          alt={alt}
          className={className}
          onOpen={openDrawer}
        />
      )}

      {images.length > 0 && <PhotoGalleryDrawer {...drawer} alt={alt} Zoom={PhotoGalleryZoom} />}
    </>
  );
}
