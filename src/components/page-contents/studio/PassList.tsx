"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Drawer, DrawerClose, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import type { StudioPass } from "@/types/studio";

import { PassDetailBody, PassPriceHeader } from "./PassDetailBody";
import { discountPercent, formatMoney, LightPassTile, perEntry } from "./pricingHelpers";

interface PassListProps {
  hideDropIn?: boolean;
  passes: StudioPass[];
  dropInPrice?: number | null;
  currency?: string | null;
  /**
   * Whether these passes can actually be bought here. Defaults to true, so every existing
   * call site is unchanged.
   *
   * ⚠ **The public directory passes `false`, and it is not cosmetic.** A directory studio is
   * *unclaimed*: the pass was read off someone else's page, there is no such row in our
   * database, and the studio has no account here. Leaving the checkout button would give a
   * dead `/book/pass/{id}` link at best, and at worst offer to sell a pass on behalf of a
   * business that never agreed to sell one.
   */
  purchasable?: boolean;
}

/** Shared pass-card list + tappable detail drawer, used by both the studio page's
 * `Cennik` section and the session drawer's pricing row (T06). Canonical copy/limits
 * are the studio page's pre-existing ones: `hasDropIn ? 2 : 3` visible passes, "Pokaż
 * wszystkie karnety" show-more button with no count suffix. */
export function PassList({
  passes,
  dropInPrice,
  currency = "PLN",
  purchasable = true,
  hideDropIn = false,
}: PassListProps) {
  const router = useRouter();
  const hasDropIn = !hideDropIn && dropInPrice != null;
  const [selectedPass, setSelectedPass] = useState<StudioPass | null>(null);
  const [isPassOpen, setIsPassOpen] = useState(false);
  const [showDropIn, setShowDropIn] = useState(false);
  const [showAllPasses, setShowAllPasses] = useState(false);

  if (!hasDropIn && passes.length === 0) return null;

  const passLimit = hasDropIn ? 2 : 3;
  const visiblePasses = showAllPasses ? passes : passes.slice(0, passLimit);
  const hiddenPassCount = passes.length - passLimit;

  return (
    <>
      <div className="divide-y divide-gray-100">
        {hasDropIn && (
          <button
            type="button"
            onClick={() => setShowDropIn(true)}
            className="flex w-full items-center gap-4 py-3 text-left"
          >
            <LightPassTile sessionCount={1} durationDays={0} />
            <div className="min-w-0 flex-1">
              <h3 className="text-base font-semibold text-[#222222]">Pojedyncze wejście</h3>
              <p className="mt-0.5 text-sm text-[#717171]">Bez karnetu i karty sportowej</p>
            </div>
            <span className="shrink-0 text-lg font-semibold text-[#222222]">
              {formatMoney(dropInPrice, currency)}
            </span>
          </button>
        )}
        {visiblePasses.map((pass) => {
          const entryPrice = perEntry(pass);
          const discount =
            (pass.currency || currency) === currency ? discountPercent(pass, dropInPrice) : null;
          const subtitle = [
            pass.description,
            entryPrice != null
              ? `${formatMoney(entryPrice, pass.currency || currency)}/wejście`
              : null,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <button
              key={pass.id}
              type="button"
              onClick={() => {
                setSelectedPass(pass);
                setIsPassOpen(true);
              }}
              className="flex w-full items-center gap-4 py-3 text-left"
            >
              <LightPassTile
                sessionCount={pass.session_count}
                sessionCountUnknown={pass.session_count_unknown}
                durationDays={pass.duration_unknown ? 0 : pass.duration_days}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-[#222222]">{pass.name}</h3>
                  {discount != null && (
                    <span className="text-sm font-semibold text-emerald-600">−{discount}%</span>
                  )}
                </div>
                {subtitle && (
                  <p className="mt-0.5 text-sm leading-snug text-[#717171]">{subtitle}</p>
                )}
              </div>
              <span className="shrink-0 text-lg font-semibold text-[#222222]">
                {formatMoney(pass.price, pass.currency || currency)}
              </span>
            </button>
          );
        })}
      </div>
      {!showAllPasses && hiddenPassCount > 0 && (
        <Button
          variant="muted"
          className="mt-3 h-12 w-full rounded-xl"
          onClick={() => setShowAllPasses(true)}
        >
          Pokaż wszystkie karnety
        </Button>
      )}

      <Drawer open={isPassOpen} onOpenChange={setIsPassOpen} showSwipeHandle>
        <DrawerContent className="sm:mx-auto sm:max-w-lg">
          <div className="flex items-center justify-end px-4 pb-2 pt-2">
            <DrawerTitle className="sr-only">{selectedPass?.name ?? ""}</DrawerTitle>
            <DrawerClose
              aria-label="Zamknij"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-900 shadow-sm"
            >
              <X className="h-5 w-5" />
            </DrawerClose>
          </div>
          {selectedPass && (
            <div className="px-4 pb-6">
              <PassDetailBody
                pass={selectedPass}
                dropInPrice={(selectedPass.currency || currency) === currency ? dropInPrice : null}
                currency={currency}
              />
              {purchasable &&
                !selectedPass.duration_unknown &&
                !selectedPass.session_count_unknown && (
                  <Button
                    variant="green"
                    size="cta"
                    className="mt-5 w-full"
                    onClick={() => {
                      if (isPassOpen) router.push(`/book/pass/${selectedPass.id}`);
                    }}
                  >
                    Kup karnet ·{" "}
                    {formatMoney(selectedPass.price, selectedPass.currency || currency)}
                  </Button>
                )}
            </div>
          )}
        </DrawerContent>
      </Drawer>

      <Drawer open={showDropIn} onOpenChange={setShowDropIn} showSwipeHandle>
        <DrawerContent className="sm:mx-auto sm:max-w-lg">
          <div className="flex items-center justify-end px-4 pb-2 pt-2">
            <DrawerTitle className="sr-only">Pojedyncze wejście</DrawerTitle>
            <DrawerClose
              aria-label="Zamknij"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-900 shadow-sm"
            >
              <X className="h-5 w-5" />
            </DrawerClose>
          </div>
          <div className="px-4 pb-6">
            <PassPriceHeader
              title="Pojedyncze wejście"
              price={dropInPrice}
              currency={currency}
              sessionCount={1}
              durationDays={0}
            />
            <p className="mt-4 text-base leading-relaxed text-[#717171]">
              Cena za jedno wejście bez karnetu i bez karty sportowej.
            </p>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}

export function hasPassPricing(passes: StudioPass[], dropInPrice?: number | null): boolean {
  return dropInPrice != null || passes.length > 0;
}
