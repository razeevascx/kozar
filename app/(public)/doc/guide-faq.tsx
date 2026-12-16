import type { ComponentProps } from "react";
import { FaqItems } from "../faq-items";

export function GuideFaq({ questions }: ComponentProps<typeof FaqItems>) {
  return (
    <section
      id="faq"
      className="-mx-4 scroll-mt-32 border-t border-border sm:-mx-6"
    >
      <h2 className="px-4 py-5 text-2xl font-semibold tracking-tight sm:px-6">
        Frequently asked questions
      </h2>
      <div className="divide-y divide-border border-t border-border [&_details[open]_svg]:rotate-45 [&_p]:max-w-2xl [&_p]:px-4 [&_p]:pb-5 [&_p]:text-sm [&_p]:leading-6 [&_p]:text-muted-foreground sm:[&_p]:px-6 [&_summary]:flex [&_summary]:cursor-pointer [&_summary]:items-center [&_summary]:justify-between [&_summary]:gap-5 [&_summary]:px-4 [&_summary]:py-5 [&_summary]:text-base [&_summary]:font-medium sm:[&_summary]:px-6 [&_summary::-webkit-details-marker]:hidden [&_svg]:shrink-0 motion-safe:[&_svg]:transition-transform">
        <FaqItems questions={questions} />
      </div>
    </section>
  );
}
