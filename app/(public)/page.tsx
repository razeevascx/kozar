import { publicMetadata, siteOrigin } from "@/lib/public-pages";
import Link from "next/link";
import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";
import { Suspense } from "react";
import { Button } from "@/components/hangry-ui/components/button";

import {
  ArrowRight,
  Check,
  KeyRound,
  Layers,
  Plus,
  ShieldCheck,
} from "lucide-react";
import {
  ClaudeAI,
  CursorLight,
  OpenAILight,
  GitHubCopilotLight,
  WindsurfLight,
  GitHubLight,
  Notion,
  Figma,
} from "@ridemountainpig/svgl-react";
import { ConsentRedirect } from "@/components/auth/consent-entry";
import Logo from "@/components/ui/Logo";
import { ServerSearch } from "./server-search";
import styles from "./home.module.css";

export const metadata = publicMetadata("/");

const clients = [
  { name: "Claude", Mark: ClaudeAI },
  { name: "Cursor", Mark: CursorLight },
  { name: "ChatGPT", Mark: OpenAILight },
  { name: "Copilot", Mark: GitHubCopilotLight },
  { name: "Windsurf", Mark: WindsurfLight },
];
const features = [
  {
    Icon: Layers,
    title: "One gateway URL",
    body: "Add a server in Kozar and its tools become available to the clients you’ve authorized. Your client settings stay the same.",
  },
  {
    Icon: KeyRound,
    title: "Private credentials",
    body: "Sign in with OAuth or save an API key. Kozar encrypts server credentials and keeps them out of your AI clients.",
  },
  {
    Icon: ShieldCheck,
    title: "Access by client",
    body: "Choose which servers each client can reach and whether it can list tools or run them. Revoke access when you’re done.",
  },
];
const steps = [
  [
    "Connect a server",
    "Choose an app or enter a remote MCP server URL. Authorize it with your provider if needed.",
  ],
  [
    "Add Kozar to your client",
    "Copy your gateway URL into your AI client’s MCP settings. Sign in or use a gateway token.",
  ],
  [
    "Try a tool",
    "Ask your assistant to find a Notion page or list open GitHub issues. Check the activity log to see which tools ran.",
  ],
];
const questions = [
  [
    "Which AI clients can I use?",
    "Use an MCP client that supports remote Streamable HTTP connections with OAuth or a bearer token. Copy the gateway URL from Custom AI in Agents into its MCP settings.",
  ],
  [
    "Can I connect a server running on my laptop?",
    "Yes. Use the Kozar CLI for local stdio or HTTP servers. Tools run on your computer. The hosted gateway connects to public HTTPS servers.",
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
    "Withdraw its OAuth authorization in Clerk or revoke its token in Agents under Custom AI. To stop sharing a server with every client, remove it from Connections.",
  ],
];

function Hero() {
  return (
    <section className={styles.sky}>
      <div className={styles.glow}>
        <div className={styles.frame}>
          <div className="min-w-0 px-4 sm:px-6">
            <motion.h1 {...entry()}>
              Connect your tools once.
              <br />
              <span>Use them across AI.</span>
            </motion.h1>
            <motion.p {...entry(0.06)}>
              Bring your remote MCP servers to every AI client with one gateway
              URL. Kozar handles sign-in and access.
            </motion.p>
            <ServerSearch />
          </div>
        </div>
      </div>
      <motion.div {...entry(0.18)} className={styles.clients}>
        <p>
          Works with your
          <br /> favorite AI clients
        </p>
        {clients.map(({ Mark, name }) => (
          <div key={name}>
            <Mark aria-hidden="true" />
            {name}
          </div>
        ))}
      </motion.div>
    </section>
  );
}

function Gateway() {
  return (
    <section id="how-it-works" className={styles.night}>
      <div className={styles.split}>
        <div>
          <h2>
            Many clients.
            <br />
            <span>One connection.</span>
          </h2>
          <p>
            Switch from planning in Claude to coding in Cursor. Both can reach
            the same GitHub issues and Notion pages through Kozar.
          </p>
          <Button
            prefetch={false}
            href="/dashboard/connections"
            className="mt-7"
          >
            Open Connections <ArrowRight size={17} />
          </Button>
        </div>
        <figure
          className={styles.map}
          aria-label="Claude, Cursor and ChatGPT reach GitHub, Notion and Figma through Kozar"
        >
          <div>
            {clients.slice(0, 3).map(({ Mark, name }) => (
              <span key={name}>
                <Mark />
              </span>
            ))}
          </div>
          <div className={styles.bridge}>
            <Logo alt="" />
            kozar.
          </div>
          <div>
            {Object.entries({ GitHubLight, Notion, Figma }).map(
              ([name, Mark]) => (
                <span key={name}>
                  <Mark />
                </span>
              ),
            )}
          </div>
        </figure>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section id="features">
      <div className={styles.section}>
        <h2>Your tools, on your terms.</h2>
        <div className={styles.features}>
          {features.map(({ Icon, title, body }) => (
            <article key={title}>
              <Icon size={28} strokeWidth={1.6} className="text-accent" />
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Setup() {
  return (
    <section id="setup" className="bg-muted/60">
      <div className={styles.split}>
        <div>
          <h2>
            From sign-in to
            <br /> your first tool call.
          </h2>
          <ol>
            {steps.map(([title, body], i) => (
              <li key={title}>
                <span>0{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className={styles.preview}>
          <div className="flex items-center gap-3 border-b-2 border-border pb-5">
            <Logo alt="" />
            <strong>Connections</strong>
            <span className="ml-auto text-xs text-muted-foreground">
              Example
            </span>
          </div>
          {[
            { Mark: GitHubLight, name: "GitHub", auth: "API key" },
            { Mark: Notion, name: "Notion", auth: "OAuth" },
            { Mark: Figma, name: "Figma", auth: "OAuth" },
          ].map(({ Mark, name, auth }) => (
            <div
              key={name}
              className="flex items-center gap-3 border-b-2 border-border py-5"
            >
              <span className="rounded-md bg-white p-2">
                <Mark className="size-6" />
              </span>
              <div>
                <strong>{name}</strong>
                <div className="text-xs text-muted-foreground">{auth}</div>
              </div>
              <span className="ml-auto flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                <Check size={15} />
                Connected
              </span>
            </div>
          ))}
          <Button href="/apps" className="mt-5 w-full">
            <Plus size={17} />
            Browse apps
          </Button>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section id="faq">
      <div className={styles.split}>
        <div className="self-start">
          <h2>Frequently asked questions.</h2>
          <Link
            className="mt-4 inline-block underline underline-offset-4"
            href="/doc"
          >
            Read the MCP setup guide
          </Link>
        </div>
        <div>
          {questions.map(([question, answer]) => (
            <details key={question} name="faq">
              <summary>
                {question}
                <Plus size={20} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className={styles.home}>
      {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test_") ===
        true && (
        <Suspense fallback={null}>
          <ConsentRedirect />
        </Suspense>
      )}
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Kozar",
          url: siteOrigin + "/",
        })}
      </script>
      <Hero />
      <Gateway />
      <Features />
      <Setup />
      <Questions />
    </div>
  );
}
