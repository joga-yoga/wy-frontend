"use client";

import { Button } from "@/components/ui/button";
import { getCurrencySymbol } from "@/lib/currency";
import { offerFacts } from "@/lib/offerFacts";
import { cn } from "@/lib/utils";

import type { EventDetail } from "../types";

interface OfferBottomBarProps {
  event: EventDetail;
  onAsk: () => void;
  showOnDesktop: boolean;
}

export function OfferBottomBar({ event, onAsk, showOnDesktop }: OfferBottomBarProps) {
  const { price } = offerFacts(event);
  const currency = getCurrencySymbol(event.currency);
  const deposit = event.deposit_amount;

  return (
    <div
      data-toast-anchor=""
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-50",
        !showOnDesktop && "lg:hidden",
      )}
    >
      <div className="mx-auto lg:max-w-5xl lg:pr-8 xl:max-w-6xl">
        <div className="pointer-events-auto border-t border-gray-100 bg-white shadow-[0_-4px_16px_0_rgba(0,0,0,0.06)] lg:ml-auto lg:w-[400px] lg:rounded-t-[20px] lg:border-x">
          <div className="container-wy mx-auto flex flex-wrap items-center justify-between gap-2 px-4 py-3 wrap-anywhere">
            <div className="min-w-0">
              {price != null ? (
                <p className="text-xl font-bold leading-tight">
                  {price.toLocaleString("pl-PL")} {currency}
                </p>
              ) : (
                <p className="text-reading">Cena niepodana</p>
              )}
              {deposit != null && deposit > 0 && (
                <p className="text-sm text-gray-600">
                  zadatek {deposit.toLocaleString("pl-PL")} {currency}
                </p>
              )}
            </div>
            <Button
              variant="cta"
              size="cta"
              className="h-auto min-h-12 py-1 max-w-full whitespace-normal text-base lg:text-base"
              onClick={onAsk}
            >
              Zapytaj o miejsce
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
