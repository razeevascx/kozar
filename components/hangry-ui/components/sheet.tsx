"use client";

import {
  memo,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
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

const defaultWidth = 560;
const minWidth = 352;
const widthStep = 16;

function subscribeToResize(update: () => void) {
  window.addEventListener("resize", update);
  return () => window.removeEventListener("resize", update);
}

function SheetHandle({
  side,
  width,
  resize,
}: Readonly<{
  side: "left" | "right";
  width: number;
  resize: (width: number) => void;
}>) {
  const maximum = useSyncExternalStore(
    subscribeToResize,
    () => Math.min(928, document.documentElement.clientWidth - 32),
    () => defaultWidth,
  );
  const start = useRef({ x: 0, width: 0 });
  if (maximum <= minWidth) return null;
  const current = Math.min(width, maximum);
  const direction = side === "right" ? -1 : 1;
  const setWidth = (value: number) =>
    resize(Math.max(minWidth, Math.min(value, maximum)));
  return (
    <div className="sticky top-1/2 z-10 h-0">
      {/* eslint-disable-next-line jsx-a11y/prefer-tag-over-role, jsx-a11y/no-noninteractive-element-interactions -- A focusable ARIA window splitter controls width with pointer and keyboard input. */}
      <div
        role="separator"
        aria-label="Resize sheet"
        aria-orientation="vertical"
        aria-valuemin={minWidth}
        aria-valuemax={maximum}
        aria-valuenow={Math.round(current)}
        aria-valuetext={Math.round(current) + " pixels"}
        tabIndex={0}
        title="Drag to resize"
        data-slot="sheet-handle"
        className={`absolute grid h-20 w-6 -translate-y-1/2 cursor-ew-resize touch-none place-items-center rounded-md text-muted-foreground/50 select-none hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring active:text-foreground ${side === "left" ? "right-0" : "left-0"}`}
        onPointerDown={(event) => {
          if (!event.isPrimary || event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          start.current = { x: event.clientX, width: current };
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          setWidth(
            start.current.width + direction * (event.clientX - start.current.x),
          );
        }}
        onKeyDown={(event) => {
          const widths: Record<string, number> = {
            ArrowLeft: current - direction * widthStep,
            ArrowRight: current + direction * widthStep,
            Home: minWidth,
            End: maximum,
          };
          if (!Object.hasOwn(widths, event.key)) return;
          event.preventDefault();
          setWidth(widths[event.key]);
        }}
      >
        <span className="h-10 w-1 rounded-full bg-current" />
      </div>
    </div>
  );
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
  const [width, setWidth] = useState(defaultWidth);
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
    left: "top-1/2 bottom-auto left-4 right-auto -translate-y-1/2 h-[calc(100dvh-2rem)] max-h-none max-w-[calc(100%-2rem)]",
    right:
      "top-1/2 bottom-auto right-4 left-auto -translate-y-1/2 h-[calc(100dvh-2rem)] max-h-none max-w-[calc(100%-2rem)]",
  }[side];
  const openSheet = () => {
    const sheet = dialog.current;
    if (!sheet || sheet.open) return;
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
    setWidth(defaultWidth);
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
        style={horizontal ? { width } : undefined}
        className={`fixed my-0 overflow-x-hidden overflow-y-auto rounded-md surface-raised p-0 text-card-foreground backdrop:bg-black/60 ${placement}`}
      >
        {horizontal ? (
          <SheetHandle side={side} width={width} resize={setWidth} />
        ) : null}
        <Card
          title=""
          description=""
          className={`relative max-w-none! rounded-[inherit]! border-0! ${horizontal ? "min-h-full" : ""}`}
        >
          <Button
            type="button"
            variant="ghost"
            data-button-variant="secondary"
            aria-label="Close sheet"
            onClick={() => void closeSheet()}
            className="absolute top-3 right-3 z-10 size-9 min-h-9! p-0!"
          >
            <X aria-hidden="true" size={18} />
          </Button>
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
