import Link from "next/link";
import { PublicSite, primaryLink } from "@/components/public-site";
import Logo from "@/components/ui/Logo";

const sectionLayout = "grid items-center gap-10 border-t border-border py-16 md:grid-cols-2 lg:gap-24 lg:py-24 [&_h2]:text-balance [&_h2]:text-4xl lg:[&_h2]:text-5xl [&_h2]:leading-tight [&_h2]:font-semibold [&_h2]:tracking-[-0.045em] [&>div:first-child>p]:mt-5 [&>div:first-child>p]:text-base [&>div:first-child>p]:leading-7 [&>div:first-child>p]:text-muted-foreground [&_a]:mt-6";
const nodes = "flex w-full items-center justify-center gap-2 sm:gap-4 [&_span]:rounded-lg [&_span]:border [&_span]:border-border [&_span]:bg-card [&_span]:px-3 [&_span]:py-3 [&_span]:text-xs sm:[&_span]:px-5 sm:[&_span]:text-sm";

const steps = [
  ["Connect a server", "Enter a remote MCP server URL. If it requires access, sign in with OAuth or add an API key."],
  ["Add Kozar to your AI client", "Copy your gateway URL into the client’s remote MCP settings. Sign in or use a gateway token."],
  ["Choose a tool", "Open the tool library to see what’s available. Ask your AI client to use a tool by name."],
];

export default function Home() {
  return (
    <PublicSite>
      <section className="flex flex-col items-center gap-7 py-20 text-center sm:py-32 lg:py-40 [&_h1]:text-[clamp(1.85rem,8.5vw,6rem)] [&_h1]:leading-[1.03] [&_h1]:font-semibold [&_h1]:tracking-[-0.065em] [&_span]:text-accent [&_p]:max-w-lg [&_p]:text-balance [&_p]:text-base [&_p]:leading-relaxed [&_p]:text-muted-foreground sm:[&_p]:text-lg">
        <h1>All your MCP tools.<br /><span>One gateway.</span></h1>
        <p>Connect your servers to Kozar once. Use the same URL in every AI client, even when you add new tools.</p>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <Link className={primaryLink} href="/dashboard/connections">Connect a server</Link>
          <a className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted" href="#how-it-works">How it works</a>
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
          <div className="relative my-10 flex items-center gap-3 rounded-xl border border-border bg-card px-6 py-3 shadow-sm before:absolute before:bottom-full before:left-1/2 before:h-10 before:border-l before:border-accent after:absolute after:top-full after:left-1/2 after:h-10 after:border-l after:border-accent"><Logo /><code>/api/mcp</code></div>
          <div className={nodes}><span>Code</span><span>Docs</span><span>Projects</span></div>
        </div>
      </section>

      <section id="setup" className={sectionLayout}>
        <div>
          <h2>Set up your gateway in three steps.</h2>
          <Link className={primaryLink} href="/dashboard">Get started</Link>
        </div>
        <ol className="divide-y divide-border [&_li]:flex [&_li]:gap-5 [&_li]:py-6 [&_li:first-child]:pt-0 [&_li:last-child]:pb-0 [&_span]:font-mono [&_span]:text-muted-foreground [&_h3]:text-lg [&_h3]:font-semibold [&_p]:mt-2 [&_p]:text-muted-foreground [&_p]:leading-relaxed">
          {steps.map(([title, body], index) => (
            <li key={title}>
              <span aria-hidden="true">0{index + 1}</span>
              <div><h3>{title}</h3><p>{body}</p></div>
            </li>
          ))}
        </ol>
      </section>
    </PublicSite>
  );
}
