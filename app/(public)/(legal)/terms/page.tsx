import { publicMetadata } from "@/lib/public-pages";
import Link from "next/link";
import { LegalPage } from "@/components/public-site";

export const metadata = publicMetadata("/terms");

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <h2>Using Kozar</h2>
      <p>
        Kozar connects AI clients to remote MCP servers through a personal
        gateway. By using Kozar, you agree to these terms. Only connect accounts
        and servers you have permission to use.
      </p>
      <h2>Account access</h2>
      <p>
        Keep your login and gateway tokens private. Clients with permission to
        run tools can use every tool on the servers you allow. Review the
        permissions you grant, especially for tools that can change or delete
        data.
      </p>
      <h2>Acceptable use</h2>
      <p>
        Do not use Kozar to access someone else’s data without permission,
        bypass service limits, disrupt other users or violate applicable law.
      </p>
      <h2>Connected services</h2>
      <p>
        Your AI clients and MCP servers have their own terms and privacy
        practices. Their availability and permissions can change. Check
        important results and confirm actions before relying on them.
      </p>
      <h2>Stopping use</h2>
      <p>
        You can stop using Kozar at any time. Remove saved connections, revoke
        gateway tokens and disconnect clients. Revoke any remaining provider
        grants directly with the provider.
      </p>
      <h2>Changes and privacy</h2>
      <p>
        Updates to these terms will appear here with a revised date. Read our{" "}
        <Link href="/privacy">Privacy Policy</Link> for details about how Kozar
        handles data.
      </p>
    </LegalPage>
  );
}
