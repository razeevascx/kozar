import { ConsentRedirect } from "@/components/auth/consent-redirect";
import Link from "next/link";
import { primaryLink } from "@/components/public-site";
import { Icon } from "@/components/ui/icon";
import Logo from "@/components/ui/Logo";

const sectionLayout =
  "grid items-center gap-10 border-t border-border py-16 md:grid-cols-2 lg:gap-24 lg:py-24 [&_h2]:text-balance [&_h2]:text-4xl lg:[&_h2]:text-5xl [&_h2]:leading-tight [&_h2]:font-semibold [&_h2]:tracking-[-0.045em] [&>div:first-child>p]:mt-5 [&>div:first-child>p]:text-base [&>div:first-child>p]:leading-7 [&>div:first-child>p]:text-muted-foreground [&_a]:mt-6";
const steps = [
  [
    "Connect a server",
    "Enter a remote MCP server URL. If it requires access, sign in with OAuth or add an API key.",
  ],
  [
    "Add Kozar to your AI client",
    "Copy your gateway URL into the client’s remote MCP settings. Sign in with Clerk and approve your client.",
  ],
  [
    "Choose a tool",
    "Open Connections to see what’s available. Ask your AI client to use a tool by name.",
  ],
];

const questions = [
  [
    "Which AI clients can I use?",
    "Use an MCP client that supports remote Streamable HTTP connections with OAuth or a bearer token. Copy the endpoint from your Gateway page into its MCP settings.",
  ],
  [
    "Can I connect a server running on my laptop?",
    "Kozar accepts public HTTPS endpoints. Localhost addresses, private networks and local stdio commands aren’t supported.",
  ],
  [
    "Do I need to sign in to each server?",
    "Yes, if the server requires it. Authorize each server in Connections once, then sign in to Kozar from your AI clients. You may need to reconnect if a provider revokes access.",
  ],
  [
    "Can I choose which tools a client sees?",
    "Choose which servers each client can access and whether it can list or run tools. Review the tools in Connections before granting a new client access.",
  ],
  [
    "Where are my API keys stored?",
    "Kozar encrypts upstream API keys and OAuth credentials before saving them in the database. Your AI clients authenticate with Kozar and never need those server keys.",
  ],
  [
    "How do I disconnect a client?",
    "Withdraw its OAuth authorization in Clerk or revoke its token on the Gateway page. To stop sharing a server with every client, remove it from Connections.",
  ],
];

function FAQ() {
  return (
    <section
      id="faq"
      className="grid items-start gap-10 border-t border-border py-16 md:grid-cols-[2fr_3fr] lg:py-24"
    >
      <div className="space-y-4">
        <h2 className="max-w-sm text-4xl font-semibold tracking-tight text-balance lg:text-5xl">
          Frequently asked questions
        </h2>
        <p className="max-w-sm text-base leading-7 text-muted-foreground">
          Everything you need to know about connecting remote MCP servers and
          managing client access.
        </p>
      </div>
      <div className="divide-y divide-border rounded-2xl border border-border bg-card px-5 sm:px-6">
        {questions.map(([question, answer]) => (
          <details key={question} name="faq" className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-base font-medium sm:text-lg [&::-webkit-details-marker]:hidden">
              {question}
              <span
                aria-hidden="true"
                className="text-2xl font-normal text-muted-foreground transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-open:rotate-45 group-open:text-accent"
              >
                +
              </span>
            </summary>
            <p className="max-w-prose pr-6 pb-5 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
              {answer}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <ConsentRedirect />
      <section className="flex flex-col items-center gap-7 py-20 text-center sm:py-28 lg:py-32">
        <h1 className="max-w-4xl text-[clamp(2.25rem,7vw,5.25rem)] leading-[1.03] font-semibold tracking-[-0.055em] text-balance">
          Connect every MCP server once.{" "}
          <span className="text-accent">Use it everywhere.</span>
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-balance text-muted-foreground sm:text-lg">
          Kozar unifies your remote MCP servers behind a single personal
          gateway. Configure OAuth and API keys once, then point every AI client
          to one URL.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            className={`${primaryLink} transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]`}
            href="/dashboard/connections"
          >
            Connect a server
          </Link>
          <a
            className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] [@media(hover:hover)]:hover:bg-muted"
            href="#how-it-works"
          >
            See how it works
          </a>
        </div>
      </section>

      <section id="features" className="border-t border-border py-16 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="text-4xl font-semibold tracking-tight text-balance lg:text-5xl">
            Centralized control for every integration.
          </h2>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Eliminate duplicate MCP setups across desktop and web clients while
            keeping credentials and permissions under your control.
          </p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold tracking-tight">
              Unified gateway endpoint
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Add a new remote MCP server once in Kozar and it becomes available
              to every connected AI client automatically.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold tracking-tight">
              Server-side credential vault
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Upstream API keys and OAuth tokens are encrypted at rest on the
              server and never exposed to downstream clients.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <h3 className="text-lg font-semibold tracking-tight">
              Granular client permissions
            </h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Scope each AI client to specific servers, with separate controls
              for listing tools and executing actions.
            </p>
          </div>
        </div>
      </section>

      <section id="how-it-works" className={sectionLayout}>
        <div>
          <h2>One endpoint for every AI client.</h2>
          <p>
            Stop copying API keys and server URLs into every new tool. Kozar
            routes requests from your clients to your authorized servers with
            isolated health checks.
          </p>
          <Link
            className="inline-block font-medium underline underline-offset-4"
            href="/dashboard/connections"
          >
            Open Connections
          </Link>
        </div>
        <figure
          aria-label="AI clients connect to Kozar, which connects to your MCP servers"
          className="rounded-2xl border border-border bg-muted/40 p-5 sm:p-7"
        >
          <div className="grid grid-cols-2 gap-3">
            {["Cursor", "Claude"].map((client) => (
              <div
                key={client}
                className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs font-medium"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted text-[10px] font-semibold">
                  AI
                </span>
                {client}
              </div>
            ))}
          </div>
          <div className="mx-auto h-7 w-px bg-border" />
          <div className="mx-auto flex max-w-xs items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
            <Logo alt="" />
            <div>
              <strong className="block text-lg leading-tight tracking-tight">
                kozar.
              </strong>
              <span className="text-xs text-muted-foreground">
                Your MCP gateway
              </span>
            </div>
            <span
              className="ml-auto size-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
          </div>
          <div className="mx-auto h-7 w-px bg-border" />
          <div className="grid grid-cols-3 gap-2.5">
            {["Code & projects", "Knowledge", "Your tools"].map((name) => (
              <div
                key={name}
                className="flex flex-col items-center rounded-xl border border-border bg-card px-2 py-4 text-center text-[11px] sm:text-xs"
              >
                <Icon name="server" />
                <span className="mt-2 font-medium">{name}</span>
                <small className="text-muted-foreground">MCP server</small>
              </div>
            ))}
          </div>
        </figure>
      </section>

      <section id="setup" className="border-t border-border py-16 lg:py-24">
        <h2 className="text-4xl font-semibold tracking-tight text-balance lg:text-5xl">
          From setup to your first tool call
        </h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map(([title, body], index) => (
            <li
              key={title}
              className="rounded-2xl border border-border bg-card p-6"
            >
              <span
                aria-hidden="true"
                className="font-mono text-xs font-medium text-muted-foreground"
              >
                0{index + 1}
              </span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {body}
              </p>
            </li>
          ))}
        </ol>
      </section>
      {/* eslint-disable-next-line react/jsx-pascal-case -- FAQ is an acronym */}
      <FAQ />
      <section className="border-t border-border py-16 lg:py-24">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-border bg-muted/40 p-8 sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Start with one gateway URL
            </h2>
            <p className="text-sm leading-6 text-muted-foreground sm:text-base">
              Connect your remote MCP servers once and use them across every AI
              client with centralized security.
            </p>
          </div>
          <Link
            className={`${primaryLink} transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]`}
            href="/dashboard/connections"
          >
            Get started
          </Link>
        </div>
      </section>
    </>
  );
}
