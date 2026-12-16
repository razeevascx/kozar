"use client";

import { UserAvatar } from "@clerk/nextjs";
import { useSelectedLayoutSegment } from "next/navigation";

export function CliHeaderAvatar() {
  const segment = useSelectedLayoutSegment();
  if (segment !== "cli") return null;
  return (
    <>
      <span aria-hidden="true" className="h-5 w-px shrink-0 bg-border" />
      <UserAvatar />
    </>
  );
}
