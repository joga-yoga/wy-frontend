"use client";

import React, { useEffect, useRef, useState } from "react";

import { canAskAboutCourse, canAskOrganizer } from "@/lib/canAskOrganizer";

import type { EventDetail } from "../types";
import { OfferBottomBar } from "./OfferBottomBar";
import { ReservationBox } from "./ReservationBox";
import { ReservationModal } from "./ReservationModal";

interface EventReservationProps {
  event: EventDetail;
  project: "retreats" | "workshops" | "courses";
  sessions?: EventDetail["occurrences"];
}

export const EventReservation: React.FC<EventReservationProps> = ({ event, project, sessions }) => {
  const canInquire = project === "courses" ? canAskAboutCourse(event) : canAskOrganizer(event);
  const [showOnDesktop, setShowOnDesktop] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = buttonRef.current;
    if (!canInquire || !button || typeof IntersectionObserver === "undefined") return;

    // The mobile bar is always visible. On desktop it takes over from the inline button.
    const observer = new IntersectionObserver(
      ([entry]) => setShowOnDesktop(entry.intersectionRatio < 0.5),
      { threshold: 0.5, rootMargin: "-72px 0px 0px" },
    );
    observer.observe(button);
    return () => observer.disconnect();
  }, [canInquire]);

  const handleReserveClick = () => {
    setIsModalOpen(true);
  };

  return (
    <>
      <ReservationBox
        buttonRef={buttonRef}
        event={event}
        sessions={sessions}
        onReserveClick={canInquire ? handleReserveClick : undefined}
        project={project}
      />

      {canInquire && (
        <>
          <OfferBottomBar event={event} onAsk={handleReserveClick} showOnDesktop={showOnDesktop} />
          <ReservationModal
            event={event}
            isOpen={isModalOpen}
            onOpenChange={setIsModalOpen}
            project={project}
          />
        </>
      )}
    </>
  );
};
