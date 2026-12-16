import { publicMetadata } from "@/lib/public-pages";
import Link from "next/link";
import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";

export const metadata = publicMetadata("/doc");

const topics = [
  ["remote", "Connect an app"],
  ["access", "Manage access"],
  ["local", "Local servers"],

  ["sync", "Dashboard sync"],
  ["help", "Troubleshooting"],
] as const;

export default function Documentation() {
  return (
    <motion.div
      {...entry()}
      className="grid gap-8 py-10 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-14 md:py-16"
    >
      <nav
        aria-label="On this page"
        className="flex flex-wrap gap-x-5 gap-y-2 self-start text-sm text-muted-foreground md:sticky md:top-28 md:flex-col md:gap-4"
      >
        {topics.map(([id, label]) => (
          <a className="hover:text-foreground" key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
      </nav>
      <article className="max-w-2xl min-w-0 space-y-10 text-base leading-7 text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_code]:text-sm [&_code]:text-foreground [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:border [&_pre]:border-border [&_pre]:bg-muted [&_pre]:p-4 [&_section]:scroll-mt-32 [&_section]:space-y-4 [&_section]:border-t [&_section]:border-border [&_section]:pt-8">
        <header className="space-y-4">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Kozar documentation
          </h1>
          <p>
            Connect an app to Kozar, then choose which AI assistants can use it.
            You can set up remote servers entirely in your browser.
          </p>
        </header>
        <section id="remote">
          <h2>Connect an app</h2>
          <ol className="list-decimal space-y-3 pl-5">
            <li>
              Sign in and open{" "}
              <Link href="/dashboard/connections" prefetch={false}>
                Connections
              </Link>
              . Choose an app or enter the MCP URL your provider gave you.
            </li>
            <li>
              Follow the provider’s sign-in prompts or enter its API key. Check
              that the server shows <strong>Connected</strong>, then select the
              tool count to see what’s available.
            </li>
            <li>
              Open{" "}
              <Link href="/dashboard/agents" prefetch={false}>
                Agents
              </Link>{" "}
              and choose your AI assistant. Follow its setup instructions. If it
              asks for a remote MCP URL, paste the address below.
            </li>
          </ol>
          <pre>
            <code>https://kozar.razeev.com/mcp</code>
          </pre>
          <p>
            When Kozar asks for permission, review the assistant’s name and
            choose the servers it can access. Return to your assistant and ask
            it to list your connected servers.
          </p>
        </section>
        <section id="access">
          <h2>Manage access</h2>
          <p>
            Open{" "}
            <Link href="/dashboard/agents" prefetch={false}>
              Agents
            </Link>{" "}
            to change which servers an assistant can see and whether it can run
            tools. You can give each assistant different permissions.
          </p>
          <p>
            To change a remote server for all your assistants, open{" "}
            <Link href="/dashboard/connections" prefetch={false}>
              Connections
            </Link>{" "}
            and select <strong>Manage</strong> on its card.
          </p>
        </section>
        <LocalServerDocs />
        <section id="help">
          <h2>Troubleshooting</h2>
          <h3 className="font-semibold text-foreground">
            My assistant can’t find a tool
          </h3>
          <p>
            Check that the server is connected and the tool appears on its card.
            In Agents, check that your assistant has access to that server. Then
            refresh the tool list in your assistant.
          </p>
          <h3 className="font-semibold text-foreground">
            My local server says “CLI offline”
          </h3>
          <p>
            Kozar hasn’t received an update for 90 seconds. The server may still
            be running. Restart sync on the computer where you saved the server
            and wait for the dashboard to refresh.
          </p>
        </section>
      </article>
    </motion.div>
  );
}

function LocalServerDocs() {
  return (
    <>
      <section id="local">
        <h2>Local servers</h2>
        <p>
          Local servers run on your computer.{" "}
          <a href="https://github.com/razeevascx/kozar/releases/tag/kozar-cli-v0.1.1">
            Download Kozar CLI
          </a>{" "}
          for your operating system. Choose <code>darwin</code> for macOS,{" "}
          <code>windows</code> for Windows or <code>linux</code> for Linux.
        </p>
        <details className="space-y-4">
          <summary className="cursor-pointer font-medium text-foreground">
            Install the CLI and add a server
          </summary>
          <p>
            Choose <code>arm64</code> for Apple silicon or another Arm device,
            or <code>amd64</code> for Intel and AMD computers. Extract the
            archive and move <code>kozar</code> or <code>kozar.exe</code> into a
            folder on your PATH. Open a terminal and run{" "}
            <code>kozar version</code> to check the installation.
          </p>
          <p>
            For a server that’s already running, replace the example address
            with the one your server provides. You can use any saved name in
            place of <code>demo</code>.
          </p>
          <pre>
            <code>{`kozar add demo http://127.0.0.1:3001/mcp
kozar --server demo test
kozar --server demo tools`}</code>
          </pre>
          <p>
            If your server provides a launch command instead, put that command
            after <code>--</code>. Only use commands you trust.
          </p>
          <pre>
            <code>kozar add files -- /path/to/server</code>
          </pre>
          <p>
            To use the saved server in a desktop assistant, choose a local MCP
            connection (stdio). Set the command to the location of your Kozar
            executable and the arguments to <code>--server demo serve</code>.
            Replace <code>demo</code> with your saved name.
          </p>
        </details>
      </section>
      <section id="sync">
        <h2>Dashboard sync</h2>
        <p>
          Sync is optional. It shows local servers in Overview and Connections.
          Your tools still run on your computer. Sync shares server names and
          connection types and keeps local commands, URLs and credentials on
          your device.
        </p>
        <details className="space-y-4">
          <summary className="cursor-pointer font-medium text-foreground">
            Show servers saved in the CLI
          </summary>
          <p>
            Open{" "}
            <Link href="/dashboard/agents" prefetch={false}>
              Agents
            </Link>
            , choose Custom AI and generate a gateway token. Use a different
            token for each computer.
          </p>
          <p>
            Set the <code>KOZAR_TOKEN</code> environment variable to your token,
            then run <code>kozar sync</code>. Leave the terminal open for
            updates every 30 seconds.
          </p>
          <p>
            Press Ctrl+C to stop syncing. Run <code>kozar sync clear</code> to
            remove this computer’s listings from the dashboard. Your saved
            servers stay on your computer.
          </p>
        </details>
      </section>
    </>
  );
}
