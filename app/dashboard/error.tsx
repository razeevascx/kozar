"use client";
import { Button } from "@/components/ui/button";
export default function DashboardError({ reset }: { reset: () => void }) {
  return <main className="route-loading"><h1>Unable to open your workspace</h1><p>Please try again. If this continues, check the app configuration.</p><Button onClick={reset}>Try again</Button></main>;
}
