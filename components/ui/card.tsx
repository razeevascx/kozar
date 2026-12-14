// Composition adapted from https://ui.razeev.com/r/card.json; standard card styling.
import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";
import type { ComponentProps } from "react";

const cardStyles =
  "min-w-0 overflow-hidden rounded-md border-2 border-border bg-card text-card-foreground";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`${cardStyles} ${className}`} {...props} />;
}

export function MotionCard({
  className = "",
  entryDelay = 0,
  ...props
}: ComponentProps<typeof motion.section> & { entryDelay?: number }) {
  return (
    <motion.section
      {...entry(entryDelay)}
      className={`${cardStyles} ${className}`}
      {...props}
    />
  );
}

export function CardHeader({
  className = "",
  ...props
}: ComponentProps<"header">) {
  return (
    <header
      className={`flex flex-wrap items-center justify-between gap-4 border-b-2 border-border p-5 sm:p-6 [&_h2]:text-lg [&_h2]:font-semibold [&_p]:mt-1 [&_p]:text-sm [&_p]:text-muted-foreground ${className}`}
      {...props}
    />
  );
}
