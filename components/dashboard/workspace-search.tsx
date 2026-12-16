"use client";
import { Button } from "@/components/hangry-ui/components/button";

// Command filtering and active-option behavior adapted from ui.razeev.com/r/command.json.
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CornerDownLeft,
  LayoutGrid,
  List,
  Search,
  Server,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { categories } from "@/lib/apps/catalog";
import { appAnchor } from "@/lib/apps/anchor";
import type { PublicConnection } from "@/lib/connections/types";
import { Icon } from "@/components/ui/icon";
import { logos } from "@/components/apps/logos";
import styles from "./toolbar-controls.module.css";
import { sections } from "./sections";
import { apiRequest } from "./api";

type Layout = "list" | "grid";
type Props = Readonly<{ onLayout: (value: Layout) => void }>;
type Command = { label: string; group: string; icon: React.ReactNode } & (
  { href: string } | { layout: Layout }
);

const pages: Command[] = sections.map(({ label, href, icon }) => ({
  label,
  href,
  icon: <Icon name={icon} />,
  group: "Page",
}));
const apps: Command[] = categories.flatMap(({ apps }) =>
  apps.map(({ name, logo }) => {
    const Mark = logos[logo];
    return {
      label: name,
      href: `/dashboard/apps#${appAnchor(name)}`,
      group: "App",
      icon: (
        <span className="grid size-6 place-items-center rounded-md bg-white">
          <Mark className="size-4" aria-hidden="true" />
        </span>
      ),
    };
  }),
);
const commands: Command[] = [
  ...pages,
  {
    label: "Access tokens",
    href: "/dashboard/agents?panel=tokens",
    group: "Custom AI",
    icon: <Icon name="key" />,
  },
  {
    label: "List view",
    layout: "list",
    group: "Layout",
    icon: <List size={17} />,
  },
  {
    label: "Grid view",
    layout: "grid",
    group: "Layout",
    icon: <LayoutGrid size={17} />,
  },
];

function isSearchShortcut(event: KeyboardEvent) {
  if (event.altKey || event.repeat || event.defaultPrevented) return false;
  if (event.metaKey || event.ctrlKey) return event.key.toLowerCase() === "k";
  if (event.key !== "/") return false;
  const target = event.target;
  return !(
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest("input, textarea, select, [role=textbox]"))
  );
}

export function WorkspaceSearch({ onLayout }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  function show() {
    dialog.current?.showModal();
    setOpen(true);
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (!isSearchShortcut(event)) return;
      if (document.querySelector("dialog[open]") && !dialog.current?.open)
        return;
      event.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else show();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-keyshortcuts="/ Meta+k Control+k"
        aria-label="Search workspace"
        onClick={show}
        className={`${styles.key} order-last col-span-full flex min-w-0 items-center gap-2 px-3 pr-2 text-sm @min-[640px]:order-none @min-[640px]:col-span-1 @min-[640px]:w-full @min-[640px]:max-w-xs @min-[640px]:justify-self-center`}
      >
        <Search size={16} />
        <span className="truncate">Search workspace</span>
        <kbd>/</kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Command palette"
        closedby="any"
        onClose={() => setOpen(false)}
        className="fixed inset-x-0 top-[12dvh] bottom-auto mx-auto my-0 w-[min(92vw,36rem)] overflow-hidden rounded-md border-2 border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      >
        {open ? (
          <Commands onLayout={onLayout} close={() => dialog.current?.close()} />
        ) : null}
      </dialog>
    </>
  );
}

function useConnectionCommands() {
  const [items, setItems] = useState<Command[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void apiRequest<{ connections: PublicConnection[] }>("/mcp/connections", {
      signal,
    })
      .then(({ connections }) => {
        if (signal.aborted) return;
        setItems(
          connections.map(({ id, name }) => ({
            label: name,
            href: `/dashboard/connections#server-${id}`,
            group: "Connection",
            icon: <Server size={17} />,
          })),
        );
        setState("ready");
      })
      .catch(() => {
        if (!signal.aborted) setState("failed");
      });
    return () => controller.abort();
  }, []);
  return { items, state };
}

function Commands({
  close,
  onLayout,
}: Props & Readonly<{ close: () => void }>) {
  const id = useId();
  const router = useRouter();
  const { items, state } = useConnectionCommands();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const words = query.toLowerCase().trim().split(/\s+/);
  const results = [...commands, ...items, ...apps].filter((item) => {
    const text = `${item.label} ${item.group}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const key = (item: Command) => ("href" in item ? item.href : item.layout);
  const index = Math.max(
    0,
    results.findIndex((item) => key(item) === active),
  );
  const selected = results[index];
  const selectedId = selected ? `${id}-${index}` : undefined;
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  function choose(item: Command) {
    close();
    if ("layout" in item) onLayout(item.layout);
    else if (
      item.href === "/dashboard/agents?panel=tokens" &&
      location.pathname === "/dashboard/agents"
    )
      location.hash = "tokens";
    else router.push(item.href);
  }
  return (
    <>
      <div className="flex items-center gap-3 border-b-2 border-border px-4 py-3">
        <Search size={18} className="text-muted-foreground" />
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-label="Search commands"
          aria-expanded="true"
          aria-controls={id}
          aria-activedescendant={selectedId}
          autoComplete="off"
          placeholder="Search pages, connections, apps…"
          className="min-w-0 flex-1 bg-transparent text-base! outline-none!"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(null);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || !selected) return;
            if (event.key === "Enter") {
              event.preventDefault();
              choose(selected);
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setActive(
                key(results[(index + step + results.length) % results.length]),
              );
            }
          }}
        />
        <Button
          type="button"
          onClick={close}
          variant="secondary"
          aria-label="Close command palette"
          className="size-8 min-h-8! p-0!"
        >
          <X size={16} />
        </Button>
      </div>
      {/* eslint-disable-next-line jsx-a11y/prefer-tag-over-role -- The combobox keeps focus in its input while navigating rich command results. */}
      <div
        id={id}
        data-control-track="commands"
        role="listbox"
        aria-label="Commands"
        className="max-h-[min(48dvh,24rem)] overflow-y-auto overscroll-contain p-2"
      >
        {results.map((item, i) => (
          // eslint-disable-next-line jsx-a11y/prefer-tag-over-role -- Each command supports icons, group text, and pointer activation.
          <button
            ref={
              i === index
                ? (node) => node?.scrollIntoView({ block: "nearest" })
                : undefined
            }
            type="button"
            tabIndex={-1}
            key={key(item)}
            role="option"
            id={`${id}-${i}`}
            aria-selected={i === index}
            onMouseMove={() => setActive(key(item))}
            onClick={() => choose(item)}
            className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm aria-selected:bg-muted"
          >
            <span className="grid size-6 shrink-0 place-items-center">
              {item.icon}
            </span>
            <span className="truncate">{item.label}</span>
            <span className="ml-auto text-xs text-muted-foreground">
              {item.group}
            </span>
          </button>
        ))}
      </div>
      {!results.length && state === "ready" && (
        <output className="block p-4 text-center">No matching commands</output>
      )}
      {state === "failed" && (
        <output className="block p-3 text-xs text-muted-foreground">
          Couldn’t load saved connections.
        </output>
      )}
      <div className="flex items-center gap-2 border-t-2 border-border px-5 py-3 text-xs text-muted-foreground">
        <ArrowUp size={13} />
        <ArrowDown size={13} /> Navigate{" "}
        <CornerDownLeft className="ml-3" size={13} /> Select{" "}
        <span className="ml-auto">Esc to close</span>
      </div>
    </>
  );
}
