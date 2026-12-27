"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import type { RefObject } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper/types";

import { WyImage } from "@/components/custom/WyImage";

export interface PhotoGalleryZoomProps {
  swiperRef: RefObject<SwiperType | null>;
  images: string[];
  alt: string;
  zoomedIndex: number;
  setZoomedIndex: (index: number) => void;
}

export default function PhotoGalleryZoom({
  swiperRef,
  images,
  alt,
  zoomedIndex,
  setZoomedIndex,
}: PhotoGalleryZoomProps) {
  return (
    <div className="relative flex min-h-0 flex-1 items-center" data-base-ui-swipe-ignore="">
      <Swiper
        initialSlide={zoomedIndex}
        onSwiper={(s) => (swiperRef.current = s)}
        onSlideChange={(s) => setZoomedIndex(s.activeIndex)}
        className="h-full w-full"
      >
        {images.map((image, i) => (
          <SwiperSlide key={`${image}-${i}`} className="flex items-center justify-center">
            <motion.div
              className="relative h-full w-full"
              animate={{
                scale: i === zoomedIndex ? 1 : 0.94,
                opacity: i === zoomedIndex ? 1 : 0.6,
              }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            >
              <WyImage
                src={image}
                alt={`${alt} ${i + 1}`}
                fill
                className="object-contain"
                sizes="100vw"
              />
            </motion.div>
          </SwiperSlide>
        ))}
      </Swiper>
      {zoomedIndex > 0 && (
        <button
          type="button"
          onClick={() => swiperRef.current?.slidePrev()}
          aria-label="Poprzednie zdjęcie"
          className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white p-2 shadow-md"
        >
          <ChevronLeft className="h-5 w-5 text-gray-700" />
        </button>
      )}
      {zoomedIndex < images.length - 1 && (
        <button
          type="button"
          onClick={() => swiperRef.current?.slideNext()}
          aria-label="Następne zdjęcie"
          className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white p-2 shadow-md"
        >
          <ChevronRight className="h-5 w-5 text-gray-700" />
        </button>
      )}
    </div>
  );
}
