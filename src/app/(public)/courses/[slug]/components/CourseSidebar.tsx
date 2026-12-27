"use client";

import { CreditCard, Receipt } from "lucide-react";
import React, { useState } from "react";

import { OfferAvailability } from "@/app/(public)/retreats/[slug]/components/OfferAvailability";
import { ReservationModal } from "@/app/(public)/retreats/[slug]/components/ReservationModal";
import { Button } from "@/components/ui/button";
import { getCurrencySymbol } from "@/lib/currency";
import { offerFacts } from "@/lib/offerFacts";

import { BALANCE_METHOD_SHORT, formatPolishDate } from "../helpers";
import { CourseEventDetail } from "../types";
import { CourseBottomBar } from "./CourseBottomBar";

interface CourseSidebarProps {
  event: CourseEventDetail;
}

export const CourseSidebar: React.FC<CourseSidebarProps> = ({ event }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const canInquire = event.price != null && event.can_inquire !== false;

  const currency = getCurrencySymbol(event.currency);
  const hasDates = !!event.start_date;

  return (
    <>
      <div className="hidden lg:block sticky top-[100px] self-start border border-gray-200 rounded-2xl shadow-sm p-5 space-y-4 lg:mt-[56px]">
        {event.price != null && (
          <div>
            <p className="text-3xl font-bold text-gray-900">
              {offerFacts(event).price?.toLocaleString("pl-PL")} {currency}
            </p>
            {event.deposit_amount != null && (
              <p className="text-sm text-gray-500 mt-1">
                zadatek {event.deposit_amount.toLocaleString("pl-PL")} {currency}
              </p>
            )}
            {event.balance_payment_methods && event.balance_payment_methods.length > 0 && (
              <div className="flex items-start gap-2 text-sm text-gray-500 mt-1.5">
                <Receipt className="w-4 h-4 shrink-0 mt-0.5 text-gray-400" />
                <span>
                  Pozostała kwota:{" "}
                  {event.balance_payment_methods
                    .map((m) => BALANCE_METHOD_SHORT[m] ?? m)
                    .join(" lub ")}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Dates — border-t replaces the standalone <hr> to avoid double space-y gap */}
        {hasDates && (
          <div
            className={
              event.price != null ? "border-t border-gray-200 pt-4 space-y-2" : "space-y-2"
            }
          >
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Początek</span>
              <span className="text-gray-900 font-medium">
                {formatPolishDate(event.start_date!)}
              </span>
            </div>
            {event.end_date && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Koniec</span>
                <span className="text-gray-900 font-medium">
                  {formatPolishDate(event.end_date)}
                </span>
              </div>
            )}
            {event.enrollment_closes && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Zapisy do</span>
                <span className="text-gray-900 font-medium">
                  {formatPolishDate(event.enrollment_closes)}
                </span>
              </div>
            )}
          </div>
        )}

        <OfferAvailability event={event} />
        {canInquire && (
          <Button variant="cta" size="cta" className="w-full" onClick={() => setIsModalOpen(true)}>
            {event.can_contact_organizer === false ? "Kontakt" : "Zapytaj o miejsce"}
          </Button>
        )}

        {/* Payment terms */}
        {event.payment_terms && (
          <div className="flex items-start gap-2 text-xs text-gray-500">
            <CreditCard className="w-3.5 h-3.5 shrink-0 mt-0.5 text-gray-400" />
            <span>{event.payment_terms}</span>
          </div>
        )}
      </div>

      {canInquire && (
        <>
          <CourseBottomBar event={event} onAsk={() => setIsModalOpen(true)} />
          <ReservationModal
            event={event}
            isOpen={isModalOpen}
            onOpenChange={setIsModalOpen}
            project="courses"
          />
        </>
      )}
    </>
  );
};
