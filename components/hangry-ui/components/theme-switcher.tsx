"use client";

import { memo, useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/hangry-ui/components/button";

export const ThemeSwitcher = memo(function ThemeSwitcher() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("kozar-theme");
    const useDark = savedTheme
      ? savedTheme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", useDark);
    // eslint-disable-next-line react-you-might-not-need-an-effect/no-initialize-state -- reads localStorage/matchMedia after hydration
    setDark(useDark);
  }, []);

  return (
    <Button
      variant="ghost"
      aria-label="Toggle light and dark mode"
      className="size-11 p-0!"
      onClick={() => {
        const nextDark = !dark;
        document.documentElement.classList.toggle("dark", nextDark);
        document.documentElement.style.colorScheme = nextDark
          ? "dark"
          : "light";
        try {
          localStorage.setItem("kozar-theme", nextDark ? "dark" : "light");
        } catch {
          // The switch still works when browser storage is unavailable.
        }
        setDark(nextDark);
      }}
    >
      <Sun aria-hidden="true" size={20} className="hidden dark:block" />
      <Moon aria-hidden="true" size={20} className="dark:hidden" />
    </Button>
  );
});
