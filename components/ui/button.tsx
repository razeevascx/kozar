// Adapted from https://ui.razeev.com/r/button.json.
import type { ComponentProps } from "react";

type ButtonProps = {
  variant?: "primary" | "secondary" | "ghost" | "destructive";
} & ((ComponentProps<"button"> & { href?: never }) | (ComponentProps<"a"> & { href: string }));

export function Button({ variant = "primary", className = "", children, ...props }: ButtonProps) {
  const classes = `button button-${variant} ${className}`;
  if (props.href !== undefined) return <a className={classes} {...props}>{children}</a>;
  return <button type="button" className={classes} {...props}>{children}</button>;
}
