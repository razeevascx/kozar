"use client";
import { Button } from "@/components/hangry-ui/components/button";
export default function DashboardError({
  reset,
}: Readonly<{ reset: () => void }>) {
  return (
    <div className="route-loading">
      <h2>Unable to open your workspace</h2>
      <p>Please try again. If this continues, check the app configuration.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
