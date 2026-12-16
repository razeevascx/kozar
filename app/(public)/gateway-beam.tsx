"use client";

import { useState, type ReactNode } from "react";
import Logo from "@/components/ui/Logo";
import styles from "./gateway-beam.module.css";

type Tool = { name: string; icon: ReactNode };
type Trio = [Tool, Tool, Tool];

export function GatewayBeam({
  clients,
  apps,
}: Readonly<{ clients: Tool[]; apps: Trio }>) {
  const [paused, setPaused] = useState<string[]>([]);
  const tools = [...clients, ...apps];
  const active = tools.length - paused.length;

  function toggle(name: string) {
    setPaused((current) =>
      current.includes(name)
        ? current.filter((item) => item !== name)
        : [...current, name],
    );
  }

  return (
    <figure
      className={styles.diagram}
      aria-label="Interactive example of AI clients reaching apps through Kozar"
    >
      <div className={styles.scene}>
        {tools.map(({ name, icon }, index) => {
          const incoming = index < clients.length;
          const x = incoming ? 0 : 100;
          const y = (index % 3) * 50;
          const curve = incoming
            ? `M0 ${y} C28 ${y} 22 50 50 50`
            : `M50 50 C78 50 72 ${y} 100 ${y}`;
          const isPaused = paused.includes(name);

          return (
            <div className={styles.branch} key={name}>
              <button
                type="button"
                aria-label={`${name} demo connection`}
                aria-pressed={!isPaused}
                style={{ left: x + "%", top: y + "%" }}
                className={styles.tile}
                onClick={() => toggle(name)}
              >
                {icon}
                <span aria-hidden="true">
                  {name}
                  {isPaused ? " · Paused" : null}
                </span>
              </button>
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                <path d={curve} />
                <path
                  d={curve}
                  pathLength="100"
                  className={styles.pulse}
                  style={{
                    animationDelay: `${(index % 3) * 0.28 + (incoming ? 0 : 1.5)}s`,
                  }}
                />
              </svg>
            </div>
          );
        })}
        <div className={styles.hub}>
          <Logo alt="Kozar" />
        </div>
        <span className={styles.status} aria-live="polite">
          {active ? `${active} connected` : "All paused"}
        </span>
      </div>
    </figure>
  );
}
