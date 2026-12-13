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
      <h2 className="max-w-sm text-4xl font-semibold tracking-tight text-balance lg:text-5xl">
        Frequently asked questions
      </h2>
      <div className="divide-y divide-border border-y border-border">
        {questions.map(([question, answer]) => (
          <details key={question} name="faq" className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-base font-medium sm:text-lg [&::-webkit-details-marker]:hidden">
              {question}
              <span
                aria-hidden="true"
                className="text-2xl font-normal text-muted-foreground group-open:rotate-45 group-open:text-accent"
              >
                +
              </span>
            </summary>
            <p className="max-w-prose pr-6 pb-6 text-base leading-7 text-muted-foreground">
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
      <section className="flex flex-col items-center gap-7 py-20 text-center sm:py-28 lg:py-32 [&_h1]:text-[clamp(1.85rem,8.5vw,6rem)] [&_h1]:leading-[1.03] [&_h1]:font-semibold [&_h1]:tracking-[-0.065em] [&_p]:max-w-lg [&_p]:text-base [&_p]:leading-relaxed [&_p]:text-balance [&_p]:text-muted-foreground sm:[&_p]:text-lg [&_span]:text-accent">
        <h1>
          All your MCP tools.
          <br />
          <span>One gateway.</span>
        </h1>
        <p>
          Connect your servers to Kozar once. Use the same URL in every AI
          client, even when you add new tools.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <Link className={primaryLink} href="/dashboard/connections">
            Connect a server
          </Link>
          <a
            className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium hover:bg-muted"
            href="#how-it-works"
          >
            How it works
          </a>
        </div>
      </section>

      <section id="how-it-works" className={sectionLayout}>
        <div>
          <h2>Switch clients without repeating setup.</h2>
          <p>
            Kozar keeps your server connections in a personal workspace. You
            control which servers each client can access.
          </p>
          <Link
            className="inline-block font-medium underline underline-offset-4"
            href="/dashboard/connections"
          >
            Browse your connected tools
          </Link>
        </div>
        <figure
          aria-label="AI clients connect to Kozar, which connects to your MCP servers"
          className="rounded-2xl border border-border bg-muted/50 px-3 py-5 shadow-sm sm:p-6"
        >
          <div className="flex items-center justify-center">
            {[1, 2].map((client) => (
              <div
                key={client}
                className="flex items-center first:after:h-px first:after:w-9 first:after:bg-border"
              >
                <span className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-3 text-xs sm:px-4">
                  <span className="grid size-6 place-items-center rounded bg-muted text-[10px] font-semibold">
                    AI
                  </span>
                  AI client
                </span>
              </div>
            ))}
          </div>
          <div className="mx-auto h-8 w-px bg-border" />
          <div className="mx-auto flex w-55 items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
            <Logo alt="" />
            <div>
              <strong className="block text-xl leading-tight tracking-tight">
                kozar.
              </strong>
              <span className="text-xs text-muted-foreground">
                Your MCP gateway
              </span>
            </div>
            <span className="ml-auto size-1.5 rounded-full bg-muted-foreground" />
          </div>
          <div className="mx-auto h-8 w-px bg-border" />
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {["Code & projects", "Knowledge", "Your tools"].map((name) => (
              <div
                key={name}
                className="flex flex-col items-center rounded-lg border border-border bg-card px-1 py-4 text-center text-[11px] sm:text-xs"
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
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map(([title, body], index) => (
            <li key={title} className="border-t border-border pt-5">
              <span
                aria-hidden="true"
                className="font-mono text-sm text-muted-foreground"
              >
                0{index + 1}
              </span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">
                {title}
              </h3>
              <p className="mt-2 text-base leading-7 text-muted-foreground">
                {body}
              </p>
            </li>
          ))}
        </ol>
      </section>
      {/* eslint-disable-next-line react/jsx-pascal-case -- FAQ is an acronym */}
      <FAQ />
    </>
  );
}
