"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type BusinessMode = "studio" | "solo";

export const modeNotice =
  "Po zapisaniu tego wyboru drugi tryb prowadzenia zajęć wymaga osobnego konta z innym adresem e-mail.";

const copy = {
  studio: {
    title: "Zarządzanie studiem",
    label: "Wybieram Studio",
  },
  solo: {
    title: "Własny grafik zajęć",
    label: "Wybieram Solo",
  },
};

/** Setup navigation only. The original business operation still commits the mode. */
export function useBusinessModeConfirmation() {
  const [mode, setMode] = useState<BusinessMode | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const resolveRef = useRef<((confirmed: boolean) => void) | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(
    () => () => {
      resolveRef.current?.(false);
    },
    [],
  );

  function finish(confirmed: boolean) {
    const resolve = resolveRef.current;
    if (!resolve) return;
    resolveRef.current = null;
    setIsOpen(false);
    resolve(confirmed);
  }

  function confirmMode(mode: BusinessMode, trigger: HTMLElement): Promise<boolean> {
    if (resolveRef.current) return Promise.resolve(false);
    returnFocusRef.current = trigger;
    return new Promise<boolean>((resolve) => {
      resolveRef.current = resolve;
      setMode(mode);
      setIsOpen(true);
    });
  }

  const dialog = (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) finish(false);
      }}
    >
      <DialogContent
        closeLabel="Zamknij"
        className="sm:max-w-sm"
        finalFocus={() => (resolveRef.current ? false : returnFocusRef.current)}
      >
        <DialogHeader>
          <DialogTitle className="pr-6">{mode && copy[mode].title}</DialogTitle>
          <DialogDescription>
            Studio — zarządzam szkołą i jej grafikiem. Solo — prowadzę własne zapisy jako
            nauczyciel. {modeNotice}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => finish(false)}>
            Wróć
          </Button>
          <Button type="button" variant="green" onClick={() => finish(true)}>
            {mode && copy[mode].label}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
  return { confirmMode, dialog };
}
