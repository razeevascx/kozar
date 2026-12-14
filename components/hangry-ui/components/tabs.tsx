"use client";

import {
  createContext,
  useContext,
  useId,
  useState,
  useCallback,
  useMemo,
  type ComponentProps,
} from "react";
import { cn } from "cn";

interface TabsProps extends Omit<
  ComponentProps<"div">,
  "defaultValue" | "onChange"
> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  orientation?: "horizontal" | "vertical";
}

const TabsContext = createContext<{
  id: string;
  value?: string;
  orientation: "horizontal" | "vertical";
  variant: "default" | "line";
  select: (value: string) => void;
} | null>(null);

function useTabs() {
  const context = useContext(TabsContext);
  if (!context)
    throw new Error("Tabs components must be rendered inside Tabs.");
  return context;
}

export function Tabs({
  className,
  value,
  defaultValue,
  onValueChange,
  orientation = "horizontal",
  children,
  ...props
}: Readonly<TabsProps>) {
  const id = useId();
  const [selected, setSelected] = useState(defaultValue);
  const select = useCallback(
    (next: string) => {
      if (value === undefined) setSelected(next);
      onValueChange?.(next);
    },
    [value, onValueChange],
  );
  const context = useMemo(
    () => ({
      id,
      value: value ?? selected,
      orientation,
      variant: "default" as const,
      select,
    }),
    [id, value, selected, orientation, select],
  );
  return (
    <TabsContext.Provider value={context}>
      <div
        {...props}
        data-slot="tabs"
        data-orientation={orientation}
        className={cn(
          "group/tabs flex w-full gap-2 data-[orientation=horizontal]:flex-col",
          className,
        )}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}

function tabsListVariants({
  variant = "default",
}: { variant?: "default" | "line" } = {}) {
  return cn(
    "group/tabs-list inline-flex w-fit items-center justify-center text-muted-foreground group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col",
    variant === "line"
      ? "gap-1 bg-transparent"
      : "rounded-md bg-muted dark:bg-[#131313] p-0.5",
  );
}

export function TabsList({
  className,
  variant = "default",
  onKeyDown,
  ...props
}: ComponentProps<"div"> & { variant?: "default" | "line" }) {
  const tabs = useTabs();
  const { orientation } = tabs;
  const contextValue = useMemo(() => ({ ...tabs, variant }), [tabs, variant]);
  return (
    <TabsContext.Provider value={contextValue}>
      <div
        {...props}
        role="tablist"
        tabIndex={0}
        aria-orientation={orientation}
        data-slot="tabs-list"
        data-variant={variant}
        className={cn(tabsListVariants({ variant }), className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          const triggers = [
            ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
              '[role="tab"]:not(:disabled)',
            ),
          ].filter(
            (tab) => tab.closest('[role="tablist"]') === event.currentTarget,
          );
          const index = triggers.indexOf(event.target as HTMLButtonElement);
          if (index < 0) return;
          const forward =
            orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
          const backward =
            orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
          let next: HTMLButtonElement | undefined;
          if (event.key === "Home") next = triggers[0];
          else if (event.key === "End") next = triggers.at(-1);
          else if (event.key === forward)
            next = triggers[(index + 1) % triggers.length];
          else if (event.key === backward)
            next = triggers[(index - 1 + triggers.length) % triggers.length];
          if (!next) return;
          event.preventDefault();
          next.focus();
          next.click();
        }}
      />
    </TabsContext.Provider>
  );
}

export function TabsTrigger({
  className,
  value,
  disabled,
  onClick,
  ...props
}: Omit<ComponentProps<"button">, "value"> & { value: string }) {
  const tabs = useTabs();
  const active = !disabled && tabs.value === value;
  const key = encodeURIComponent(value);
  return (
    <button
      {...props}
      type="button"
      role="tab"
      id={`${tabs.id}-tab-${key}`}
      aria-controls={`${tabs.id}-panel-${key}`}
      aria-selected={active}
      disabled={disabled}
      tabIndex={active || (tabs.value === undefined && !disabled) ? 0 : -1}
      data-slot="tabs-trigger"
      data-active={active ? "" : undefined}
      className={cn(
        "relative inline-flex min-h-8 items-center justify-center gap-1.5 rounded-md border-2 border-transparent text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        tabs.variant === "line"
          ? "flex-none px-3 pt-1 pb-2.5 after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-0 group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 data-active:bg-transparent data-active:text-foreground data-active:after:opacity-100"
          : "flex-1 px-3 py-1 data-active:bg-secondary/15 data-active:text-foreground dark:data-active:bg-[#282727]",
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented && !disabled) tabs.select(value);
      }}
    />
  );
}

export function TabsContent({
  className,
  value,
  ...props
}: ComponentProps<"div"> & { value: string }) {
  const tabs = useTabs();
  const key = encodeURIComponent(value);
  return (
    <div
      {...props}
      role="tabpanel"
      id={`${tabs.id}-panel-${key}`}
      aria-labelledby={`${tabs.id}-tab-${key}`}
      hidden={tabs.value !== value}
      tabIndex={0}
      data-slot="tabs-content"
      className={cn(
        "min-w-0 flex-1 rounded-md focus-visible:outline-2 focus-visible:outline-ring",
        "typography-body",
        className,
      )}
    />
  );
}
