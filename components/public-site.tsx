import type { ReactNode } from "react";

export function LegalPage({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <article className="mx-auto max-w-2xl py-16 text-base leading-7 text-muted-foreground sm:py-24 [&_a]:underline [&_a]:underline-offset-4 [&_h1]:mb-4 [&_h1]:text-4xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-foreground [&_h2]:mt-10 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground">
      <h1>{title}</h1>
      <p>Last updated December 12, 2026</p>
      {children}
    </article>
  );
}
