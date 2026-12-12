"use client";
import { useState } from "react";
import { Button } from "./button";
import { Icon } from "./icon";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copied");
    } catch { setMessage("Copy unavailable; select the text manually."); }
  }
  return <span className="copy-control"><Button variant="secondary" onClick={copy} disabled={!value}><Icon name={message === "Copied" ? "check" : "copy"} />{message === "Copied" ? "Copied" : label}</Button>{message && message !== "Copied" && <span className="small muted" role="status">{message}</span>}</span>;
}
