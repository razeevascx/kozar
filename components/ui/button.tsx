// Adapted from https://ui.razeev.com/r/button.json.
import Link from "next/link";
import type { ComponentProps } from "react";

type ButtonProps = {
  variant?: "primary" | "secondary" | "ghost" | "destructive";
} & (
  | (ComponentProps<"button"> & { href?: never })
  | (ComponentProps<"a"> & { href: string })
);

const variants = {
  primary:
    "bg-[var(--workspace-primary,var(--foreground))] text-[color:var(--workspace-ink,var(--background))] hover:brightness-95",
  secondary: "border-2 border-border bg-background hover:bg-muted",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  destructive: "bg-red-700 text-white hover:bg-red-800",
};

export function Button({
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonProps) {
  const classes = `inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${variants[variant]} ${className}`;
  if (props.href !== undefined)
    return (
      <Link data-button-variant={variant} className={classes} {...props}>
        {children}
      </Link>
    );
  return (
    <button
      type="button"
      data-button-variant={variant}
      className={classes}
      {...props}
    >
      {children}
    </button>
  );
}
