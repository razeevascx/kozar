// Composition adapted from https://ui.razeev.com/r/card.json; standard card styling.
import type { ComponentProps } from "react";

export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`card ${className}`} {...props} />;
}
export function CardHeader({ className = "", ...props }: ComponentProps<"header">) {
  return <header className={`card-header ${className}`} {...props} />;
}
