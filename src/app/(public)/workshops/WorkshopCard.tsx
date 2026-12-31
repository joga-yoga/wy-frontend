"use client";

import "swiper/css";
import "swiper/css/pagination";

import { ArrowLeft, ArrowRight, ImageOff } from "lucide-react";
import React, { useRef, useState } from "react";
import { Swiper, SwiperClass, SwiperSlide } from "swiper/react";

import { PREDEFINED_TAGS } from "@/components/custom/TagsSelect";
import { WyImage } from "@/components/custom/WyImage";
import CustomOnlineIcon from "@/components/icons/CustomOnlineIcon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getCurrencySymbol } from "@/lib/currency";
import { formatDateStartWithTimeCompact } from "@/lib/formatDateRange";
import { renderShortLocation } from "@/lib/renderLocation";
import { cn } from "@/lib/utils";

import { Event } from "../retreats/types";
import { EventCardHeader, EventTypeBadge } from "./components/EventCardMeta";

interface WorkshopCardProps {
  event: Event;
  className?: string;
  showType?: boolean;
}

export const WorkshopCard: React.FC<WorkshopCardProps> = ({ event, className, showType }) => {
  const displayLocationTitle = renderShortLocation(event.location);

  const [hidePrev, setHidePrev] = useState(true);
  const [hideNext, setHideNext] = useState(!(event.image_ids && event.image_ids.length > 1));

  const updateNavVisibility = (swiper: SwiperClass) => {
    setHidePrev(swiper.isBeginning);
    setHideNext(swiper.isEnd);
  };

  const swiperRef = useRef<SwiperClass | null>(null);
  const changePhoto = (event: React.MouseEvent<HTMLButtonElement>, direction: "prev" | "next") => {
    // Handle the control before the card link and the document-level navigation indicator.
    event.preventDefault();
    event.stopPropagation();
    if (direction === "next") swiperRef.current?.slideNext();
    else swiperRef.current?.slidePrev();
  };

  return (
    <div
      className={cn(
        "box-border flex flex-col items-start p-5 md:p-[22px] gap-4 md:gap-[22px] w-full md:bg-white md:border-[4px] md:border-gray-50 md:shadow-[0px_8px_16px_8px_#FAFAFA] md:rounded-[22px]",
        className,
      )}
    >
      <EventCardHeader id={event.id} date={formatDateStartWithTimeCompact(event.start_date)} />
      <div className="flex flex-col items-start md:items-center p-0 gap-6 w-full self-stretch">
        <div className="flex flex-col gap-[12px] w-full flex-shrink-0">
          <div className="relative w-full h-[220px] md:h-[300px] rounded-[11px] overflow-hidden">
            {event.image_ids && event.image_ids.length > 0 ? (
              <Swiper
                spaceBetween={0}
                slidesPerView={1}
                pagination={false}
                className="h-full w-full"
                loop={false}
                onSwiper={(swiper) => {
                  swiperRef.current = swiper;
                  updateNavVisibility(swiper);
                }}
                onSlideChange={updateNavVisibility}
              >
                {event.image_ids.map((imageId) => (
                  <SwiperSlide key={imageId} className="h-full w-full">
                    <div className="relative h-full w-full">
                      <WyImage
                        src={imageId}
                        alt={event.title || "Event image"}
                        fill
                        sizes="(max-width: 768px) 100vw, 420px"
                        className="object-cover"
                      />
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            ) : (
              <div className="relative h-full w-full bg-gray-100 flex items-center justify-center">
                <ImageOff className="w-16 h-16 text-gray-400" />
              </div>
            )}
            {showType && <EventTypeBadge kind="workshop" />}
            {event.image_ids && event.image_ids.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Poprzednie zdjęcie"
                  disabled={hidePrev}
                  onClickCapture={(event) => changePhoto(event, "prev")}
                  className={`absolute top-1/2 left-3 -translate-y-1/2 z-10 bg-white rounded-full p-1 md:p-2 shadow-md hover:bg-gray-100 transition-opacity duration-300 ${hidePrev ? "opacity-0" : "opacity-100"}`}
                >
                  <ArrowLeft className="h-6 w-6 md:h-6 md:w-6 text-gray-700" />
                </button>
                <button
                  type="button"
                  aria-label="Następne zdjęcie"
                  disabled={hideNext}
                  onClickCapture={(event) => changePhoto(event, "next")}
                  className={`absolute top-1/2 right-3 -translate-y-1/2 z-10 bg-white rounded-full p-1 md:p-2 shadow-md hover:bg-gray-100 transition-opacity duration-300 ${hideNext ? "opacity-0" : "opacity-100"}`}
                >
                  <ArrowRight className="h-6 w-6 md:h-6 md:w-6 text-gray-700" />
                </button>
              </>
            )}
          </div>
          <div className="flex flex-row justify-between items-center w-full">
            <p className="text-sub-descript-18 md:text-descr-under-big-head text-gray-500">
              {displayLocationTitle ? `${displayLocationTitle}` : null}
            </p>
            {event.is_online ? (
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <CustomOnlineIcon className="h-6 w-6 md:h-8 md:w-8 text-gray-500" />
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p>Transmisja wydarzenia na żywo</p>
                </TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-[20px] w-full">
          <div className="flex flex-col items-start gap-2 md:gap-3 w-full">
            <h2 className="self-stretch wrap-anywhere text-section-title text-gray-800 md:line-clamp-2 md:text-h-middle">
              {event.title || "Tytuł Wyjazdu"}
            </h2>
            <p className="self-stretch line-clamp-4 wrap-anywhere text-reading text-gray-700 md:line-clamp-5 md:text-descrip-under-header">
              {event.description || "Brak opisu."}
            </p>
          </div>
          {/* <div className="flex-grow"></div> */}
          <div className="flex flex-row justify-between items-center w-full">
            {event.tags && event.tags.length > 0 && (
              <div className="flex flex-row justify-start items-center w-full gap-2">
                {event.tags.slice(0, 3).map((tag) => {
                  const Icon = PREDEFINED_TAGS.find((t) => t.id === tag)?.icon || null;
                  const label = PREDEFINED_TAGS.find((t) => t.id === tag)?.label || null;
                  if (!Icon) return null;

                  return (
                    <Tooltip key={tag} delayDuration={0}>
                      <TooltipTrigger asChild>
                        <Icon
                          key={tag}
                          className={cn("h-6 w-6 md:h-8 md:w-8 flex-shrink-0 text-gray-600")}
                        />
                      </TooltipTrigger>
                      <TooltipContent side="bottom">
                        <p>{label}</p>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            )}
            {event?.price && event?.price > 0 ? (
              <div className="flex flex-col justify-center items-end w-full self-stretch gap-0">
                <div className="flex flex-row justify-end items-center w-full">
                  <span className="text-sub-descript-18 md:text-middle-header-22 text-right text-gray-700 flex-grow">
                    {`od ${event.price} ${getCurrencySymbol(event.currency)} / osobę`}
                  </span>
                </div>
                {/* {event.price !== null && event.start_date && (
              <div className="flex flex-row justify-end items-center w-full h-[22px]">
                <span className="text-reading text-gray-600 md:text-sub-descript-18 text-right flex-grow">
                  {calculatePricePerDay(event.price, event.start_date, event.end_date)}
                </span>
              </div>
            )} */}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
