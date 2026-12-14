"use client";

import { portalConsentTarget } from "@/lib/security/portal-consent";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";

const ConsentCallback = dynamic(() =>
  import("./consent-redirect").then((module) => module.ConsentRedirect),
);

export function ConsentRedirect() {
  const target = portalConsentTarget(useSearchParams().getAll("redirect_url"));
  return target ? <ConsentCallback target={target} /> : null;
}
