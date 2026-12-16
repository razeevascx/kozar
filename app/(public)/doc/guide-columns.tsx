import type { ReactNode } from "react";

type SectionLink = { id: string; title: string };

export function GuideColumns({
  topics,
  children,
}: Readonly<{
  topics: readonly (SectionLink & { sections?: readonly SectionLink[] })[];
  children: ReactNode;
}>) {
  return (
    <div className="-mx-4 grid grid-cols-1 sm:-mx-6 md:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-t border-border md:border-r">
        <nav
          aria-label="On this page"
          className="px-4 py-5 sm:px-6 md:sticky md:top-20 md:max-h-[calc(100dvh-5rem)] md:overflow-y-auto"
        >
          <h2 className="text-sm font-semibold">On this page</h2>
          <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
            {topics.map(({ id, title, sections }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="block py-1.5 hover:text-accent focus-visible:text-accent"
                >
                  {title}
                </a>
                {sections !== undefined && (
                  <ul className="my-1 ml-1 flex flex-wrap gap-x-4 border-l border-border pl-4 md:flex-col">
                    {sections.map((group) => (
                      <li key={group.id}>
                        <a
                          href={`#${group.id}`}
                          className="block py-1.5 hover:text-accent focus-visible:text-accent"
                        >
                          {group.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="min-w-0 px-4 sm:px-6">{children}</div>
    </div>
  );
}
