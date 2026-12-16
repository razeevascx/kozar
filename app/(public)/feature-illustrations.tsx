import Logo from "@/components/ui/Logo";
import {
  CircleCheck,
  ClockAlert,
  KeyRound,
  Link2,
  ShieldCheck,
} from "lucide-react";
import {
  ClaudeAI,
  CursorLight,
  Figma,
  GitHubLight,
  Notion,
} from "@ridemountainpig/svgl-react";
import { siteOrigin } from "@/lib/public-pages";
import styles from "./feature-illustrations.module.css";

export function GatewayIllustration() {
  return (
    <>
      <div className={styles.apps}>
        <GitHubLight />
        <Notion />
        <Figma />
      </div>
      <svg
        width="168"
        height="36"
        viewBox="0 0 168 36"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M22 0 C22 26 84 10 84 36 M84 0 V36 M146 0 C146 26 84 10 84 36" />
      </svg>
      <div className={styles.row}>
        <Link2 size={16} className="text-accent" />
        <code>{new URL(siteOrigin).host}/mcp</code>
      </div>
    </>
  );
}

export function CredentialsIllustration() {
  return (
    <>
      <div className={styles.shield}>
        <ShieldCheck size={36} strokeWidth={1.7} />
      </div>
      <div className={styles.row}>
        <KeyRound size={18} className="text-accent" />
        <span className={styles.secret}>••••••••••••</span>
      </div>
    </>
  );
}

export function AccessIllustration() {
  return (
    <>
      <div className={styles.row}>
        <ClaudeAI className={styles.client} /> Claude
        <span className={styles.permission}>Run tools</span>
      </div>
      <div className={styles.row}>
        <CursorLight className={styles.client} /> Cursor
        <span className={styles.permission}>List only</span>
      </div>
    </>
  );
}

export function ConnectionIllustration() {
  return (
    <>
      <div className={styles.connection}>
        <GitHubLight />
        <svg
          className={styles.connector}
          width="88"
          height="16"
          aria-hidden="true"
        >
          <path d="M0 8 H88" stroke="currentColor" strokeWidth="2" />
        </svg>
        <Logo alt="" />
      </div>
      <div className={styles.row}>
        <CircleCheck size={16} className="text-emerald-500" />
        Connected
        <span className={styles.permission}>12 tools</span>
      </div>
    </>
  );
}

export function ToolLogIllustration() {
  return [
    { tool: "list_issues", result: "142 ms", success: true },
    { tool: "get_file", result: "Timed out", success: false },
    { tool: "search", result: "86 ms", success: true },
  ].map(({ tool, result, success }) => (
    <div key={tool} className={styles.row}>
      {success ? (
        <CircleCheck size={16} className="text-emerald-500" />
      ) : (
        <ClockAlert size={16} className="text-amber-500" />
      )}
      <code>{tool}</code>
      <span className="ml-auto text-xs text-muted-foreground">{result}</span>
    </div>
  ));
}
