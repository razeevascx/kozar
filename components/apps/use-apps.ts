"use client";

import { useEffect, useState } from "react";
import type { AppCategory } from "@/lib/apps/catalog";

export function useApps() {
  const [categories, setCategories] = useState<AppCategory[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/apps", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const data: { categories: AppCategory[] } = await response.json();
        setCategories(data.categories);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, []);
  return { categories, failed };
}
