import Link from "next/link";
import type { ReactNode } from "react";
import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";
import { CodeBlock } from "@/components/hangry-ui/components/code-block";

// Match the terminal banner in kozar-cli/commands.go.
const banner = `░██     ░██
░██    ░██
░██   ░██    ░███████  ░█████████  ░██████   ░██░████
░███████    ░██    ░██      ░███        ░██  ░███
░██   ░██   ░██    ░██    ░███     ░███████  ░██
░██    ░██  ░██    ░██  ░███      ░██   ░██  ░██
░██     ░██  ░███████  ░█████████  ░█████░██ ░██`;

export function GuideCode({
  command,
  language = "bash",
  compact = false,
}: Readonly<{
  command: string;
  language?: "bash" | "powershell" | "json" | "text";
  compact?: boolean;
}>) {
  return (
    <CodeBlock
      code={command}
      language={language}
      showLineNumbers={false}
      className={`rounded-md border border-border bg-muted [&_code]:min-w-0 [&_code]:wrap-anywhere [&_code]:whitespace-pre-wrap ${compact ? "w-fit! max-w-full [&_button]:top-1 [&_pre]:px-3 [&_pre]:py-2.5" : ""}`}
    />
  );
}

export function GuideHeader({
  label,
  title,
  description,
  children,
}: Readonly<{
  label: string;
  title: ReactNode;
  description: ReactNode;
  children?: ReactNode;
}>) {
  return (
    <motion.div
      {...entry()}
      className="@container w-full space-y-4 pt-8 pb-4 sm:space-y-6"
    >
      <h1 className="flex pt-8 pb-12 sm:pt-16 sm:pb-18">
        <span className="sr-only">{label}</span>
        <span
          aria-hidden="true"
          className="inline-block bg-linear-to-b from-[#729efe] to-[#365ce6] bg-clip-text text-left font-mono text-[min(3cqw,2rem)] leading-none tracking-normal whitespace-pre text-transparent"
        >
          {banner}
        </span>
      </h1>
      <hr className="-mx-4 border-border sm:-mx-6" />
      <div className="max-w-2xl space-y-2">
        <h2 className="text-xl font-semibold tracking-tight text-balance sm:text-3xl">
          {title}
        </h2>
        <p className="text-base leading-7 text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      {children != null && (
        <>
          <hr className="-mx-4 border-border sm:-mx-6" />
          {children}
        </>
      )}
    </motion.div>
  );
}

type Step = {
  href?: string;
  id?: string;
  title: string;
  description: ReactNode;
  command?: string;
  language?: "bash" | "json" | "text";
  content?: ReactNode;
};

export function GuideSteps({
  id,
  title,
  action,
  steps,
  twoColumns = false,
}: Readonly<{
  id?: string;
  title: string;
  action?: ReactNode;
  steps: readonly Step[];
  twoColumns?: boolean;
}>) {
  return (
    <section
      id={id}
      className="-mx-4 scroll-mt-32 border-t border-border sm:-mx-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-5 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      <div
        className={
          twoColumns
            ? "divide-y divide-border border-t border-border md:grid md:grid-cols-2 md:divide-x md:divide-y-0"
            : "divide-y divide-border border-t border-border"
        }
      >
        {steps.map(
          (
            { id, href, title, description, command, language, content },
            index,
          ) => (
            <section
              key={title}
              id={id}
              className="relative scroll-mt-32 space-y-4 px-4 py-6 sm:px-6 md:py-8"
            >
              <div className="space-y-2">
                <h3 className="flex items-baseline gap-2 text-lg font-semibold tracking-tight">
                  <span className="font-mono text-sm text-accent">
                    {index + 1}.
                  </span>
                  {href ? (
                    <Link
                      href={href}
                      className="after:absolute after:inset-0 after:transition-shadow after:duration-200 hover:text-accent hover:after:shadow-[inset_0_0_0_1px_var(--accent),inset_0_0_18px_color-mix(in_srgb,var(--accent)_18%,transparent)] motion-reduce:after:transition-none focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring"
                    >
                      {title}
                    </Link>
                  ) : (
                    title
                  )}
                </h3>
                <p className="max-w-2xl text-sm leading-6 wrap-anywhere text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_code]:text-foreground">
                  {description}
                </p>
              </div>
              {command !== undefined && (
                <GuideCode command={command} language={language} compact />
              )}
              {content}
            </section>
          ),
        )}
      </div>
    </section>
  );
}
