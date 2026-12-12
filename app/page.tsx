import Link from "next/link";
import { PublicSite, primaryLink } from "@/components/public-site";
import Logo from "@/components/ui/Logo";

const sectionLayout = "grid items-center gap-10 border-t border-border py-16 md:grid-cols-2 lg:gap-24 lg:py-24 [&_h2]:text-balance [&_h2]:text-4xl lg:[&_h2]:text-5xl [&_h2]:leading-tight [&_h2]:font-semibold [&_h2]:tracking-[-0.045em] [&>div:first-child>p]:mt-5 [&>div:first-child>p]:text-base [&>div:first-child>p]:leading-7 [&>div:first-child>p]:text-muted-foreground [&_a]:mt-6";
const nodes = "grid w-full auto-cols-fr grid-flow-col gap-2 text-center [&_span]:rounded-lg [&_span]:border [&_span]:border-border [&_span]:bg-card [&_span]:px-3 [&_span]:py-3 [&_span]:text-xs sm:[&_span]:px-5 sm:[&_span]:text-sm";

const steps = [
  ["Connect a server", "Enter a remote MCP server URL. If it requires access, sign in with OAuth or add an API key."],
  ["Add Kozar to your AI client", "Copy your gateway URL into the client’s remote MCP settings. Sign in or use a gateway token."],
  ["Choose a tool", "Open the tool library to see what’s available. Ask your AI client to use a tool by name."],
];

const questions = [
  ["Which AI clients can I use?", "Use an MCP client that supports remote Streamable HTTP connections and either OAuth or bearer tokens. Copy the endpoint from your Gateway page into its MCP settings."],
  ["Can I connect a server running on my laptop?", "Kozar accepts public HTTPS endpoints. Localhost addresses, private networks and local stdio commands aren’t supported."],
  ["Do I need to sign in to each server?", "Yes, if the server requires it. Authorize each server in Connections once, then sign in to Kozar from your AI clients. You may need to reconnect if a provider revokes access."],
  ["Can I choose which tools a client sees?", "Every authorized client can use all the tools exposed by your connected servers. Review your tool library before granting a new client access."],
  ["Where are my API keys stored?", "Kozar encrypts upstream API keys and OAuth credentials before saving them in the database. Your AI clients authenticate with Kozar and never need those server keys."],
  ["How do I disconnect a client?", "Revoke its token in Access tokens or withdraw its OAuth authorization. To stop sharing a server with every client, remove it from Connections."],
];

function FAQ() {
  return (
    <section id="faq" className="grid items-start gap-10 border-t border-border py-16 md:grid-cols-[2fr_3fr] lg:py-24">
      <h2 className="max-w-sm text-balance text-4xl font-semibold tracking-tight lg:text-5xl">Frequently asked questions</h2>
      <div className="divide-y divide-border border-y border-border">
        {questions.map(([question, answer]) => (
          <details key={question} name="faq" className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-5 text-base font-medium sm:text-lg [&::-webkit-details-marker]:hidden">
              {question}
              <span aria-hidden="true" className="text-2xl font-normal text-muted-foreground group-open:rotate-45 group-open:text-accent">+</span>
            </summary>
            <p className="max-w-prose pb-6 pr-6 text-base leading-7 text-muted-foreground">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <PublicSite>
      <section className="flex flex-col items-center gap-7 py-20 text-center sm:py-28 lg:py-32 [&_h1]:text-[clamp(1.85rem,8.5vw,6rem)] [&_h1]:leading-[1.03] [&_h1]:font-semibold [&_h1]:tracking-[-0.065em] [&_span]:text-accent [&_p]:max-w-lg [&_p]:text-balance [&_p]:text-base [&_p]:leading-relaxed [&_p]:text-muted-foreground sm:[&_p]:text-lg">
        <h1>All your MCP tools.<br /><span>One gateway.</span></h1>
        <p>Connect your servers to Kozar once. Use the same URL in every AI client, even when you add new tools.</p>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <Link className={primaryLink} href="/dashboard/connections">Connect a server</Link>
          <a className="inline-flex min-h-11 items-center rounded-full border border-border px-5 text-sm font-medium hover:bg-muted" href="#how-it-works">How it works</a>
        </div>
      </section>

      <section id="how-it-works" className={sectionLayout}>
        <div>
          <h2>Switch clients without repeating setup.</h2>
          <p>Kozar keeps your server connections in a personal workspace. Each connected AI client can use every tool in your library.</p>
          <Link className="inline-block font-medium underline underline-offset-4" href="/dashboard/library">Explore your tool library</Link>
        </div>
        <div className="flex flex-col items-center rounded-2xl border border-border bg-muted/50 px-4 py-10 sm:px-10" role="img" aria-label="An editor and a chat app share one Kozar gateway to reach code, docs and project servers.">
          <div className={nodes}><span>Code editor</span><span>Chat app</span></div>
          <svg aria-hidden="true" viewBox="0 0 120 20" preserveAspectRatio="none" className="h-14 w-full stroke-accent" fill="none">
            <path vectorEffect="non-scaling-stroke" d="M30 0V6Q30 10 34 10H86Q90 10 90 6V0 M60 10V20" />
          </svg>
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-6 py-3 shadow-sm">
            <Logo /><code>/api/mcp</code>
          </div>
          <svg aria-hidden="true" viewBox="0 0 120 20" preserveAspectRatio="none" className="h-14 w-full stroke-accent" fill="none">
            <path vectorEffect="non-scaling-stroke" d="M20 20V14Q20 10 24 10H96Q100 10 100 14V20 M60 0V20" />
          </svg>
          <div className={nodes}><span>Code</span><span>Docs</span><span>Projects</span></div>
        </div>
      </section>

      <section id="setup" className="border-t border-border py-16 lg:py-24">
        <h2 className="text-balance text-4xl font-semibold tracking-tight lg:text-5xl">From setup to your first tool call</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {steps.map(([title, body], index) => (
            <li key={title} className="border-t border-border pt-5">
              <span aria-hidden="true" className="font-mono text-sm text-muted-foreground">0{index + 1}</span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 text-base leading-7 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ol>
      </section>
      <FAQ />
    </PublicSite>
  );
}
