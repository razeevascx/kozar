import { publicMetadata } from "@/lib/public-pages";
import Link from "next/link";
import { LegalPage } from "@/components/public-site";

export const metadata = publicMetadata("/privacy");

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <h2>Account and session data</h2>
      <p>
        Kozar uses Clerk to sign you in, manage sessions and issue gateway
        tokens. Clerk processes the sign-in details you provide and uses cookies
        to maintain your session. Kozar uses your Clerk user ID to find your
        workspace.
      </p>
      <h2>Saved connections</h2>
      <p>
        We store server names, URLs, authentication methods, connection status,
        tool counts and timestamps in Neon Postgres. Kozar encrypts upstream API
        keys and OAuth credentials before saving them. Server URLs are stored
        separately, so keep secrets out of URLs.
      </p>
      <h2>Tool requests</h2>
      <p>
        When a client lists tools, Kozar contacts connected servers. When a
        client calls a tool, Kozar forwards its arguments to the selected server
        and returns the result to the client. These messages can contain
        personal information. Kozar stores the last 50 tool calls per server,
        including the tool name, timestamps, duration, outcome, argument count
        and response types and counts. It does not save argument values or
        result contents.
      </p>
      <h2>Gateway activity</h2>
      <p>
        Kozar stores the OAuth client ID or gateway token ID, reported client
        name and version, first and last activity times, and request count per
        account in Neon Postgres to show your agent history.
      </p>
      <p>
        We report MCP activity to Clerk for analytics and auditing, including
        the tool name, caller identity, duration and outcome. Activity reports
        exclude tool arguments and results.
      </p>
      <h2>Browser preferences</h2>
      <p>
        Kozar saves your light or dark mode preference in local storage.
        Clearing site data removes that preference and may sign you out.
      </p>
      <h2>Retention and your controls</h2>
      <p>
        Saved connections remain in your workspace until removed. Removing a
        connection deletes its active database record and associated OAuth
        states. You can{" "}
        <Link prefetch={false} href="/dashboard/connections">
          remove connections
        </Link>{" "}
        and{" "}
        <Link prefetch={false} href="/dashboard/agents?panel=tokens">
          revoke tokens
        </Link>{" "}
        separately. External providers may retain their own copies of data under
        their policies.
      </p>
      <h2>Account details</h2>
      <p>
        Use the profile menu in your{" "}
        <Link prefetch={false} href="/dashboard">
          dashboard
        </Link>{" "}
        to review your account details. To withdraw a connected service’s
        authorization, review the app permissions in that service.
      </p>
    </LegalPage>
  );
}
