import {
  AppleLight,
  Linux,
  NPM as Npm,
  Windows,
} from "@ridemountainpig/svgl-react";
import { GuideHeader, GuideCode } from "../guide";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/hangry-ui/components/tabs";
import { siteOrigin } from "@/lib/public-pages";

const origin =
  process.env.NODE_ENV === "development" ? "http://localhost:3000" : siteOrigin;

const installers = [
  {
    id: "unix",
    tab: (
      <>
        <AppleLight aria-hidden="true" className="dark:invert" />
        macOS / <Linux aria-hidden="true" />
        Linux
      </>
    ),
    language: "bash",
    command: `curl -fsSL ${origin}/install.sh | sh`,
  },
  {
    id: "windows",
    tab: (
      <>
        <Windows aria-hidden="true" />
        Windows
      </>
    ),
    language: "powershell",
    command: `irm '${origin}/install.ps1' | iex`,
  },
  {
    id: "npm",
    tab: (
      <>
        <Npm aria-hidden="true" />
        npm
      </>
    ),
    language: "bash",
    command: "npm install -g @razeev.ascx/kozar",
  },
] as const;

export function CliSetup() {
  return (
    <GuideHeader
      label="Install Kozar CLI"
      title={
        <>
          Your MCP tools,{" "}
          <span className="text-accent">right in the terminal.</span>
        </>
      }
      description={
        <>
          Test a local server, inspect a tool’s inputs and run it from your
          shell. Already installed Kozar?{" "}
          <a
            className="text-foreground underline underline-offset-4"
            href="#commands"
          >
            Jump to the command reference
          </a>
          .
        </>
      }
    >
      <Tabs defaultValue="unix" className="max-w-2xl items-start gap-3">
        <TabsList
          aria-label="Installation method"
          className="max-sm:grid max-sm:w-full max-sm:grid-cols-[auto_1fr]"
        >
          {installers.map(({ id, tab }) => (
            <TabsTrigger
              key={id}
              value={id}
              className="max-sm:last:col-span-2 max-sm:gap-1 max-sm:px-1.5 max-sm:text-xs"
            >
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>
        {installers.map(({ id, command, language }) => (
          <TabsContent key={id} value={id} className="w-full">
            <GuideCode command={command} language={language} />
            {id === "npm" && (
              <p className="mt-2 text-sm text-muted-foreground">
                Requires Node.js 20 or later.
              </p>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </GuideHeader>
  );
}
