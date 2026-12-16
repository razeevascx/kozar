import { createElement } from "react";
import { Server, Terminal } from "lucide-react";
import { categories } from "@/lib/apps/catalog";
import { logos } from "@/components/apps/logos";

// These marks have dark strokes designed for a light background.
const monochromeMarks = new Set([
  logos.CalcomLight,
  logos.GitHubLight,
  logos.VercelLight,
  logos.Prisma,
  logos.Expo,
  logos.Perplexity,
  logos.Linear,
  logos.Granola,
]);

const appIcons = new Map(
  categories.flatMap(({ apps }) =>
    apps.map((app) => [new URL(app.url).href, logos[app.logo]] as const),
  ),
);

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/^mcp|mcp$/g, "");
}

const byName = new Map(
  categories.flatMap(({ apps }) =>
    apps.map((app) => [normalize(app.name), logos[app.logo]] as const),
  ),
);
byName.set("calcom", logos.CalcomLight);
byName.set("docker", logos.Docker);
byName.set("webstorm", logos.JetBrainsWebStorm);
byName.set("sonarqube", logos.SonarQube);
byName.set("eraser", logos.Eraser);

export function ServerIcon({
  name,
  url,
  local = false,
}: Readonly<{ name: string; url?: string; local?: boolean }>) {
  const Mark = url
    ? appIcons.get(URL.parse(url)?.href ?? "")
    : byName.get(normalize(name));
  const Fallback = local ? Terminal : Server;
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-md border border-border bg-muted text-card-foreground dark:has-[img]:bg-zinc-200">
      {Mark ? (
        createElement(Mark, {
          className: monochromeMarks.has(Mark)
            ? "size-6 dark:invert"
            : "size-6",
          "aria-hidden": true,
        })
      ) : (
        <Fallback size={19} aria-hidden="true" />
      )}
    </span>
  );
}
