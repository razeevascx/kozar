"use client";

import { memo, useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useAnimationControls, useReducedMotion } from "motion/react";
import * as m from "motion/react-client";
import { Button } from "./button";
import { Card } from "./card";

interface SheetProps {
  panelId?: string;
  side?: "top" | "right" | "bottom" | "left";
  triggerLabel?: ReactNode;
  triggerClassName?: string;
  title?: string;
  description?: string;
  children?: ReactNode;
  className?: string;
}

function useSheetTrigger(panelId?: string) {
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!panelId) return;
    const revealTarget = () => {
      const url = new URL(location.href);
      const fromQuery = url.searchParams.get("panel") === panelId;
      if (!fromQuery && url.hash !== "#" + panelId) return;
      trigger.current?.click();
      const target = document.getElementById(panelId);
      if (target && target.closest("dialog[open]")) {
        target.scrollIntoView({ block: "start", behavior: "instant" });
      }
      if (fromQuery) url.searchParams.delete("panel");
      if (url.hash === "#" + panelId) url.hash = "";
      history.replaceState(history.state, "", url);
    };
    revealTarget();
    window.addEventListener("hashchange", revealTarget);
    return () => window.removeEventListener("hashchange", revealTarget);
  }, [panelId]);

  return trigger;
}

export const Sheet = memo(function Sheet({
  panelId,
  side = "bottom",
  triggerLabel = "Open sheet",
  triggerClassName,
  title = "Make yourself at home",
  description = "A little space for your next action. Press Escape or close to return.",
  children,
  className = "",
}: SheetProps = {}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useSheetTrigger(panelId);
  const id = useId();
  const animation = useAnimationControls();
  const reducedMotion = useReducedMotion();
  const closing = useRef(false);

  const horizontal = side === "left" || side === "right";
  const translate = (value: string | number) =>
    horizontal ? { x: value, y: 0 } : { x: 0, y: value };
  const offset =
    side === "left" || side === "top"
      ? "calc(-100% - var(--spacing) * 4)"
      : "calc(100% + var(--spacing) * 4)";
  const placement = {
    bottom:
      "inset-x-0 bottom-4 top-auto mx-auto max-h-[85dvh] w-full sm:max-w-xl",
    top: "inset-x-0 top-4 bottom-auto mx-auto max-h-[85dvh] w-full sm:max-w-xl",
    left: "top-1/2 bottom-auto left-4 right-auto -translate-y-1/2 max-h-[calc(100dvh-var(--spacing)*8)] w-[calc(100%-var(--spacing)*8)] sm:max-w-md",
    right:
      "top-1/2 bottom-auto right-4 left-auto -translate-y-1/2 max-h-[calc(100dvh-var(--spacing)*8)] w-[calc(100%-var(--spacing)*8)] sm:max-w-md",
  }[side];
  const expandedWidth = horizontal ? "calc(100% - var(--spacing) * 8)" : "100%";
  const expandedHeight = horizontal
    ? "calc(100dvh - var(--spacing) * 8)"
    : "auto";

  const openSheet = () => {
    const sheet = dialog.current;
    if (!sheet || sheet.open) return;
    sheet.style.width = expandedWidth;
    sheet.style.height = expandedHeight;
    sheet.showModal();
    sheet.scrollTop = 0;
    animation.set({ ...translate(reducedMotion ? 0 : offset), opacity: 0 });
    void animation.start({
      ...translate(0),
      opacity: 1,
      transition: { duration: reducedMotion ? 0 : 0.25, ease: "easeOut" },
    });
  };

  const closeSheet = async () => {
    const sheet = dialog.current;
    if (!sheet?.open || closing.current) return;
    closing.current = true;
    await animation.start({
      ...translate(reducedMotion ? 0 : offset),
      opacity: 0,
      transition: { duration: reducedMotion ? 0 : 0.18, ease: "easeIn" },
    });
    sheet.close();
    closing.current = false;
  };

  return (
    <div className={className}>
      <button
        type="button"
        ref={trigger}
        aria-haspopup="dialog"
        className={triggerClassName}
        onClick={() => openSheet()}
      >
        {triggerLabel}
      </button>
      <m.dialog
        ref={(node) => {
          dialog.current = node;
          node?.setAttribute("closedby", "any");
        }}
        initial={{ ...translate(offset), opacity: 0 }}
        animate={animation}
        onCancel={(event) => {
          event.preventDefault();
          void closeSheet();
        }}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
        data-side={side}
        className={`fixed my-0 max-w-none overflow-x-hidden overflow-y-auto rounded-md surface-raised p-0 text-card-foreground backdrop:bg-black/60 ${placement}`}
      >
        {horizontal ? (
          <div
            aria-hidden="true"
            data-slot="sheet-handle"
            className={`pointer-events-none absolute top-1/2 z-10 h-10 w-1 -translate-y-1/2 bg-muted-foreground/40 ${side === "left" ? "right-2" : "left-2"}`}
          />
        ) : null}
        <Card
          title=""
          description=""
          className={`relative max-w-none! border-0! ${horizontal ? "min-h-full" : ""}`}
        >
          <div className="absolute top-3 right-3 z-10">
            <Button
              type="button"
              variant="ghost"
              aria-label="Close sheet"
              onClick={() => void closeSheet()}
              className="size-11 p-0!"
            >
              <X aria-hidden="true" size={24} />
            </Button>
          </div>
          {!horizontal && (
            <div
              aria-hidden="true"
              data-slot="sheet-handle"
              className="mx-auto mb-6 h-1 w-10 bg-muted-foreground/40"
            />
          )}
          <div className="min-w-0">
            <h2 id={`${id}-title`} className="pr-12 typography-section-title">
              {title}
            </h2>
            <p id={`${id}-description`} className="mt-3 typography-body">
              {description}
            </p>
            {children ? <div className="mt-6">{children}</div> : null}
          </div>
        </Card>
      </m.dialog>
    </div>
  );
});
