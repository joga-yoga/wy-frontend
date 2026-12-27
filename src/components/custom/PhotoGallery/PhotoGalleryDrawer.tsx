"use client";

import { ChevronLeft, X } from "lucide-react";
import { motion } from "motion/react";
import { type ComponentType, type KeyboardEvent, useMemo, useRef, useState } from "react";
import type { Swiper as SwiperType } from "swiper/types";

import { DynamicCloudinaryImage } from "@/components/custom/DynamicCloudinaryImage";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import useWindowWidth from "@/hooks/useWindowWidth";

import type { PhotoGalleryZoomProps } from "./PhotoGalleryZoom";
import { gridContainerVariants, gridTileVariants } from "./variants";

function useMasonryColumns(imageCount: number) {
  const windowWidth = useWindowWidth();

  return useMemo(() => {
    if (imageCount === 0) return 0;
    let responsive = 1;
    if (windowWidth > 1920) responsive = 5;
    else if (windowWidth > 1200) responsive = 4;
    else if (windowWidth > 950) responsive = 3;
    else if (windowWidth > 768) responsive = 2;
    return Math.min(responsive, imageCount);
  }, [windowWidth, imageCount]);
}

export function PhotoGalleryDrawer({
  images,
  alt,
  open,
  onOpenChange,
  Zoom,
}: {
  Zoom: ComponentType<PhotoGalleryZoomProps>;
  images: string[];
  alt: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [view, setView] = useState<"grid" | "zoomed">("grid");
  const [zoomedIndex, setZoomedIndex] = useState(0);
  const columns = useMasonryColumns(images.length);
  const swiperRef = useRef<SwiperType | null>(null);

  // Base UI stops arrow keys at the dialog before Swiper's document listener runs.
  function navigateZoom(event: KeyboardEvent) {
    const swiper = swiperRef.current;
    if (view !== "zoomed" || !swiper || swiper.destroyed || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowRight" || event.key === "PageDown") swiper.slideNext();
    else if (event.key === "ArrowLeft" || event.key === "PageUp") swiper.slidePrev();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  function handleOpenChange(next: boolean) {
    if (!next) setView("grid");
    onOpenChange(next);
  }

  return (
    <Drawer open={open} onOpenChange={handleOpenChange} snapPoints={[1]} showSwipeHandle>
      <DrawerContent onKeyDownCapture={navigateZoom}>
        <DrawerTitle className="sr-only">Zdjęcia</DrawerTitle>
        <div className="flex items-center justify-between border-b px-4 py-3">
          {view === "zoomed" ? (
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-label="Wróć do siatki zdjęć"
              className="text-gray-900"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          ) : (
            <div className="w-6" />
          )}
          <span className="text-sm font-semibold text-gray-900">
            {view === "grid" ? `Zdjęcia · ${images.length}` : `${zoomedIndex + 1}/${images.length}`}
          </span>
          <DrawerClose aria-label="Zamknij" className="text-gray-900">
            <X className="h-6 w-6" />
          </DrawerClose>
        </div>

        {view === "grid" ? (
          <div className="flex-1 overflow-y-auto p-2">
            <motion.div
              className="flex flex-row gap-1.5"
              variants={gridContainerVariants}
              initial="hidden"
              animate="show"
            >
              {Array.from({ length: columns }).map((_, columnIndex) => (
                <div key={columnIndex} className="flex flex-1 flex-col gap-1.5">
                  {images.map((image, i) =>
                    i % columns === columnIndex ? (
                      <motion.button
                        key={`${image}-${i}`}
                        type="button"
                        onClick={() => {
                          setZoomedIndex(i);
                          setView("zoomed");
                        }}
                        variants={gridTileVariants}
                        whileTap={{ scale: 0.95 }}
                        className="relative w-full overflow-hidden rounded-lg bg-gray-100"
                      >
                        <DynamicCloudinaryImage
                          imageId={image}
                          alt={`${alt} ${i + 1}`}
                          width={0}
                          height={0}
                          sizes="33vw"
                          className="rounded-lg"
                        />
                      </motion.button>
                    ) : null,
                  )}
                </div>
              ))}
            </motion.div>
          </div>
        ) : (
          <Zoom
            swiperRef={swiperRef}
            images={images}
            alt={alt}
            zoomedIndex={zoomedIndex}
            setZoomedIndex={setZoomedIndex}
          />
        )}
      </DrawerContent>
    </Drawer>
  );
}
