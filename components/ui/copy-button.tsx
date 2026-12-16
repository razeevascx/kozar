"use client";
import { useState } from "react";
import { Button } from "@/components/hangry-ui/components/button";
import { Icon } from "./icon";

export function CopyButton({
  value,
  label = "Copy",
}: Readonly<{ value: string; label?: string }>) {
  const [message, setMessage] = useState("");
  const copied = message === "Copied";
  const actionLabel = copied ? "Copied" : label;
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copied");
    } catch {
      setMessage("Copy unavailable; select the text manually.");
    }
  }
  return (
    <span className="copy-control">
      <Button
        variant="ghost"
        className="size-11 p-0! hover:bg-foreground/10!"
        aria-label={actionLabel}
        title={actionLabel}
        onClick={copy}
        disabled={!value}
      >
        <Icon name={copied ? "check" : "copy"} />
      </Button>
      <output className={copied ? "sr-only" : "small muted"}>{message}</output>
    </span>
  );
}
