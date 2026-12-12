import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { Icon } from "@/components/ui/icon";
import { ThemeSwitcher } from "@/components/hangry-ui/components/theme-switcher";

export const sections = [
  { href: "/dashboard", label: "Overview", icon: "grid" },
  { href: "/dashboard/connections", label: "Connections", icon: "server" },
  { href: "/dashboard/library", label: "Library", icon: "library" },
  { href: "/dashboard/gateway", label: "Gateway", icon: "link" },
  { href: "/dashboard/tokens", label: "Access tokens", icon: "key" },
] as const;

export function WorkspaceLayout({ active, title, children }: { active: string; title: string; children: ReactNode }) {
  return <div className="dashboard-layout"><aside className="sidebar"><Brand /><span className="workspace-label">PERSONAL WORKSPACE</span><nav aria-label="Workspace navigation">{sections.map((section) => <Link key={section.href} href={section.href} className={`sidebar-link${active === section.href ? " active" : ""}`} aria-current={active === section.href ? "page" : undefined}><Icon name={section.icon} />{section.label}{active === section.href && <span className="sidebar-active-dot" />}</Link>)}</nav><div className="sidebar-footer"><span className="small muted">Built around your tools.</span><span className="small">One connection at a time.</span></div></aside><div className="dashboard-body"><header className="dashboard-topbar"><span><span className="muted">Workspace</span><span className="breadcrumb-divider">/</span>{title}</span><div className="account-control"><ThemeSwitcher /><span className="personal-badge">Personal</span><UserButton /></div></header>{children}</div></div>;
}
