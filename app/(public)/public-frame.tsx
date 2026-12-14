"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import styles from "./home.module.css";

function subscribeToScroll(update: () => void) {
  window.addEventListener("scroll", update, { passive: true });
  return () => window.removeEventListener("scroll", update);
}

export function PublicFrame({ children }: Readonly<{ children: ReactNode }>) {
  const scrolled = useSyncExternalStore(
    subscribeToScroll,
    () => window.scrollY > 8,
    () => false,
  );
  const isHome = usePathname() === "/";
  return (
    <div
      id="top"
      data-scrolled={scrolled}
      className={
        isHome ? `text-foreground ${styles.homeFrame}` : "text-foreground"
      }
    >
      {children}
    </div>
  );
}
