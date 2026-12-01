"use client";

import { ChevronUp, GripVertical, Plus, X } from "lucide-react";
import { type PointerEvent, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function PricingNotesEditor({
  value,
  onChange,
}: {
  value?: string;
  onChange: (value: string) => void;
}) {
  const sectionId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const items = value?.split("\n").filter((line) => line.trim()) ?? [];
  const [expanded, setExpanded] = useState<boolean>();
  const [draft, setDraft] = useState("");
  const [edit, setEdit] = useState<{ index: number; text: string } | null>(null);
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  const isExpanded = expanded ?? items.length > 0;

  function add() {
    const text = draft.trim();
    if (!text) return;
    onChange([...items, text].join("\n"));
    setDraft("");
  }

  function finishEdit() {
    if (!edit) return;
    const text = edit.text.trim();
    if (text && text !== items[edit.index]) {
      onChange(items.map((item, index) => (index === edit.index ? text : item)).join("\n"));
    }
    setEdit(null);
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= items.length) return;
    const reordered = [...items];
    const [item] = reordered.splice(from, 1);
    reordered.splice(to, 0, item);
    onChange(reordered.join("\n"));
    listRef.current?.querySelector<HTMLButtonElement>(`[data-note-index="${to}"] button`)?.focus();
  }

  function indexAtPointer(event: PointerEvent<HTMLButtonElement>) {
    const row = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest("[data-note-index]");
    return row && listRef.current?.contains(row)
      ? Number(row.getAttribute("data-note-index"))
      : null;
  }

  return (
    <div data-setup-field="pricing_notes">
      {isExpanded ? (
        <div id={sectionId} className="rounded-lg border bg-white p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">Uwagi do ceny</h3>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-expanded={true}
              aria-controls={sectionId}
              aria-label="Zwiń uwagi do ceny"
              onClick={() => setExpanded(false)}
            >
              <ChevronUp className="size-5" />
            </Button>
          </div>
          <ul ref={listRef} className="space-y-3">
            {items.map((item, index) => (
              <li
                key={index}
                data-note-index={index}
                className={cn(
                  "flex min-h-12 items-center gap-1 rounded-md border px-1 sm:gap-2 sm:px-2",
                  drag?.to === index && drag.from !== index && "border-brand-green",
                )}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 touch-none cursor-grab active:cursor-grabbing"
                  aria-label={`Przenieś uwagę ${index + 1} (strzałka w górę lub w dół)`}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                    event.preventDefault();
                    move(index, index + (event.key === "ArrowUp" ? -1 : 1));
                  }}
                  onPointerDown={(event) => {
                    if (event.button !== 0 || !event.isPrimary) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDrag({ from: index, to: index });
                  }}
                  onPointerMove={(event) => {
                    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                    const target = indexAtPointer(event);
                    if (target !== null) setDrag({ from: index, to: target });
                  }}
                  onPointerUp={(event) => {
                    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                    const target = indexAtPointer(event);
                    if (target !== null) move(index, target);
                    setDrag(null);
                  }}
                  onLostPointerCapture={() => setDrag(null)}
                >
                  <GripVertical className="size-5 text-muted-foreground" />
                </Button>
                {edit?.index === index ? (
                  <Input
                    autoFocus
                    aria-label={`Edytuj uwagę ${index + 1}`}
                    value={edit.text}
                    className="min-w-0 flex-1 text-base"
                    onChange={(event) => setEdit({ index, text: event.target.value })}
                    onBlur={finishEdit}
                    onKeyDown={(event) => {
                      if (event.nativeEvent.isComposing) return;
                      if (event.key === "Enter") {
                        event.preventDefault();
                        finishEdit();
                      } else if (event.key === "Escape") {
                        event.preventDefault();
                        setEdit(null);
                      }
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="min-w-0 flex-1 break-words py-2 text-left text-base leading-5"
                    onClick={() => setEdit({ index, text: item })}
                  >
                    {item}
                  </button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Usuń uwagę ${index + 1}`}
                  onClick={() =>
                    onChange(items.filter((_, position) => position !== index).join("\n"))
                  }
                >
                  <X className="size-5 text-muted-foreground" />
                </Button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center gap-2">
            <Input
              aria-label="Nowa uwaga do ceny"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault();
                add();
              }}
              placeholder="np. Pierwsze zajęcia gratis"
              className="h-12 min-w-0 rounded-md px-3 text-base focus-visible:ring-brand-green"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Dodaj uwagę"
              onClick={add}
            >
              <Plus className="size-5 text-b2b-green-text" />
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          variant="ghost"
          aria-expanded={false}
          className="h-auto min-h-12 w-full justify-between px-0 text-lg font-semibold"
          onClick={() => setExpanded(true)}
        >
          Uwagi do ceny
          <Plus className="size-5 text-b2b-green-text" />
        </Button>
      )}
    </div>
  );
}
