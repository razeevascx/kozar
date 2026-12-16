"use client";

import { memo, useEffect } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/hangry-ui/components/button";

export const ThemeSwitcher = memo(function ThemeSwitcher() {
  useEffect(() => {
    const savedTheme = localStorage.getItem("kozar-theme");
    const useDark = savedTheme
      ? savedTheme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", useDark);
  }, []);

  return (
    <Button
      variant="ghost"
      aria-label="Toggle light and dark mode"
      className="size-11 p-0!"
      onClick={() => {
        const nextDark = !document.documentElement.classList.contains("dark");
        document.documentElement.classList.toggle("dark", nextDark);
        document.documentElement.style.colorScheme = nextDark
          ? "dark"
          : "light";
        try {
          localStorage.setItem("kozar-theme", nextDark ? "dark" : "light");
        } catch {
          // The switch still works when browser storage is unavailable.
        }
      }}
    >
      <Sun aria-hidden="true" size={20} className="hidden dark:block" />
      <Moon aria-hidden="true" size={20} className="dark:hidden" />
    </Button>
  );
});
