"use client";

import { memo, useState, type ComponentType, type SVGProps } from "react";
import {
  BashDark,
  Bun,
  CSSNew,
  HTML5,
  JSON as JsonIcon,
  JavaScript,
  NPM,
  PnpmDark,
  Python,
  ReactDark,
  TypeScript,
  Yarn,
} from "@ridemountainpig/svgl-react";
import { FileCode } from "lucide-react";
import { CopyFeedback } from "./copy-feedback.shared";
import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import bash from "highlight.js/lib/languages/bash";
import powershell from "highlight.js/lib/languages/powershell";
import css from "highlight.js/lib/languages/css";
import xml from "highlight.js/lib/languages/xml";
import python from "highlight.js/lib/languages/python";
import json from "highlight.js/lib/languages/json";
import { toast } from "./toast-store";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("bash", (api) => {
  const language = bash(api);
  // Bash leaves external commands, options and unquoted URLs unstyled.
  language.contains.unshift(
    { scope: "built_in", match: /\b(?:curl|kozar|sh)\b/ },
    { scope: "attr", match: /(?<=\s)--?[a-zA-Z][\w-]*/ },
    { scope: "string", match: /https?:\/\/[^\s"'|;&<>]+/ },
  );
  return language;
});
hljs.registerLanguage("powershell", powershell);
hljs.registerLanguage("css", css);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("python", python);
hljs.registerLanguage("json", json);

const commentStyle = { color: "var(--muted-foreground)" };

const managerIcons = { bun: Bun, npm: NPM, pnpm: PnpmDark, yarn: Yarn };
const languageIcons: Record<string, ComponentType<SVGProps<SVGSVGElement>>> = {
  javascript: JavaScript,
  js: JavaScript,
  typescript: TypeScript,
  ts: TypeScript,
  jsx: ReactDark,
  tsx: ReactDark,
  bash: BashDark,
  sh: BashDark,
  shell: BashDark,
  css: CSSNew,
  html: HTML5,
  xml: HTML5,
  json: JsonIcon,
  python: Python,
  py: Python,
};

type PackageManager = "bun" | "npm" | "pnpm" | "yarn";

interface CodeBlockProps {
  code?: string;
  language?: string;
  filename?: string;
  showLineNumbers?: boolean;
  commands?: Record<PackageManager, string>;
  packageManager?: PackageManager;
  onPackageManagerChange?: (manager: PackageManager) => void;
  className?: string;
}

function copyAriaLabel(filename: string) {
  return filename ? `Copy ${filename}` : "Copy code";
}

function copySuccessMessage(commands: unknown, language: string) {
  if (commands) return "Install command copied";
  return language === "text" ? "Text copied" : "Code copied";
}

function shouldShowLineNumbers(
  showLineNumbers: boolean | undefined,
  commands: unknown,
  language: string,
) {
  return (
    showLineNumbers ??
    (!commands &&
      !["text", "bash", "sh", "shell"].includes(language.toLowerCase()))
  );
}

export function CodeBlock({
  code = 'const greeting = "Hello, world!";\nconsole.log(greeting);',
  language = "javascript",
  filename = "",
  showLineNumbers,
  commands,
  packageManager,
  onPackageManagerChange,
  className = "",
}: Readonly<CodeBlockProps> = {}) {
  const [manager, setManager] = useState<"bun" | "npm" | "pnpm" | "yarn">(
    "bun",
  );
  const selectedManager = packageManager ?? manager;
  const displayedCode = commands ? commands[selectedManager] : code;
  const displayedLanguage = commands ? "bash" : language;
  const [copyResult, setCopyResult] = useState<{
    code: string;
    success: boolean;
  }>();
  const currentResult =
    copyResult?.code === displayedCode ? copyResult : undefined;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(displayedCode);
      setCopyResult({ code: displayedCode, success: true });
      toast.success(copySuccessMessage(commands, displayedLanguage));
    } catch {
      setCopyResult({ code: displayedCode, success: false });
      toast.error("Could not copy. Select the text and copy it manually.");
    }
  }

  const content = (
    <div className={commands ? undefined : "relative pr-12"}>
      {!commands && (
        <CodeBlockCopyButton
          label={copyAriaLabel(filename)}
          copied={currentResult?.success}
          onCopy={copyCode}
        />
      )}
      {!commands && filename ? (
        <div className="px-4 pt-4 [&+pre]:pt-0">
          <CodeLanguageLabel language={displayedLanguage} filename={filename} />
        </div>
      ) : null}
      <CodeBlockRenderer
        code={displayedCode}
        language={displayedLanguage}
        filename={filename}
        showLineNumbers={shouldShowLineNumbers(
          showLineNumbers,
          commands,
          language,
        )}
        packageManager={commands ? selectedManager : undefined}
      />
    </div>
  );

  return (
    <div
      className={`lazy-code-block relative w-full min-w-0 text-card-foreground ${className}`}
    >
      {commands ? (
        <Tabs
          value={selectedManager}
          onValueChange={(value) => {
            const next = value as keyof typeof managerIcons;
            setManager(next);
            onPackageManagerChange?.(next);
          }}
        >
          <CodeBlockHeader copied={currentResult?.success} onCopy={copyCode} />
          {(["bun", "npm", "pnpm", "yarn"] as const).map((option) => (
            <TabsContent
              key={option}
              value={option}
              className="overflow-hidden rounded-md surface-raised"
            >
              {selectedManager === option ? content : null}
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        <div className="overflow-hidden rounded-md surface-raised">
          {content}
        </div>
      )}
      <output
        className={
          currentResult && !currentResult.success
            ? "block border-t-2 border-border px-4 py-2 text-xs text-muted-foreground"
            : "sr-only"
        }
      >
        {copyStatusText(currentResult)}
      </output>
    </div>
  );
}

function copyStatusText(result: { success: boolean } | undefined) {
  if (!result) return "";
  return result.success
    ? "Code copied to clipboard."
    : "Could not copy. Select the code and copy it manually.";
}

function CodeBlockCopyButton({
  label,
  copied,
  onCopy,
}: Readonly<{ label: string; copied?: boolean; onCopy: () => void }>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={copied ? "Copied!" : "Copy code"}
      onClick={onCopy}
      className="absolute top-2 right-2 inline-flex size-9 items-center justify-center hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      <CopyFeedback copied={copied} />
    </button>
  );
}

function CodeBlockHeader({
  copied,
  onCopy,
}: Readonly<{ copied?: boolean; onCopy: () => void }>) {
  return (
    <div className="flex items-center justify-between gap-3">
      <PackageManagerTabs />
      <button
        type="button"
        aria-label="Copy code"
        title={copied ? "Copied!" : "Copy code"}
        onClick={onCopy}
        className="ml-auto inline-flex size-9 shrink-0 items-center justify-center hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      >
        <CopyFeedback copied={copied} />
      </button>
    </div>
  );
}

const CodeBlockRenderer = memo(function CodeBlockRenderer({
  code,
  language,
  filename,
  showLineNumbers,
  packageManager,
}: Readonly<{
  code: string;
  language: string;
  filename: string;
  showLineNumbers: boolean;
  packageManager?: string;
}>) {
  const languageId =
    (
      {
        js: "javascript",
        ts: "typescript",
        tsx: "typescript",
        jsx: "javascript",
        sh: "bash",
        shell: "bash",
        html: "markup",
        xml: "markup",
        py: "python",
      } as Record<string, string>
    )[language.toLowerCase()] ?? language.toLowerCase();
  const highlighted = hljs.getLanguage(languageId)
    ? hljs.highlight(code, { language: languageId }).value
    : null;

  return (
    <pre
      tabIndex={0}
      aria-label={(() => {
        if (filename) return `Code from ${filename}`;
        if (packageManager) return `${packageManager} installation command`;
        return `${language || "Plain text"} code`;
      })()}
      className="flex max-w-full scrollbar-none gap-4 overflow-x-auto p-4 font-mono text-sm leading-6 focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-scrollbar]:hidden"
    >
      {showLineNumbers ? (
        <span
          aria-hidden="true"
          className="shrink-0 text-right text-muted-foreground select-none"
        >
          {code
            .split("\n")
            .map((_, index) => index + 1)
            .join("\n")}
        </span>
      ) : null}
      {highlighted === null ? (
        <code className="font-mono wrap-anywhere whitespace-pre-wrap">
          {code}
        </code>
      ) : (
        <code
          className="hljs min-w-max font-mono [&_.hljs-built\_in]:text-emerald-700 dark:[&_.hljs-built\_in]:text-emerald-300 [&_.hljs-type]:text-violet-700 dark:[&_.hljs-type]:text-violet-300 [&_.hljs-attr]:text-violet-700 dark:[&_.hljs-attr]:text-violet-300 [&_.hljs-comment]:text-muted-foreground [&_.hljs-keyword]:text-emerald-700 dark:[&_.hljs-keyword]:text-emerald-300 [&_.hljs-punctuation]:text-muted-foreground [&_.hljs-string]:text-blue-700 dark:[&_.hljs-string]:text-sky-300"
          // eslint-disable-next-line react/no-danger -- hljs-highlighted HTML
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
      )}
    </pre>
  );
});

const PackageManagerTabs = memo(function PackageManagerTabs() {
  return (
    <TabsList variant="line" aria-label="Package manager">
      {(["bun", "npm", "pnpm", "yarn"] as const).map((option) => {
        const ManagerIcon = managerIcons[option];
        return (
          <TabsTrigger key={option} value={option}>
            <ManagerIcon
              width={16}
              height={16}
              aria-hidden="true"
              focusable="false"
              className="shrink-0"
            />
            {option}
          </TabsTrigger>
        );
      })}
    </TabsList>
  );
});

const CodeLanguageLabel = memo(function CodeLanguageLabel({
  language,
  filename,
}: {
  language: string;
  filename: string;
}) {
  const LanguageIcon = languageIcons[language.toLowerCase()] ?? FileCode;
  return (
    <span
      className="flex min-w-0 items-center gap-2 font-mono text-sm leading-6"
      style={commentStyle}
    >
      <span aria-hidden="true">&#47;&#47;</span>
      <LanguageIcon
        width={16}
        height={16}
        aria-hidden="true"
        focusable="false"
        className="shrink-0"
      />
      <span className="truncate">{filename || language || "Code"}</span>
    </span>
  );
});
