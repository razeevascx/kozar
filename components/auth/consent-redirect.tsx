"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect } from "react";

// Clerk's development portal returns to the app homepage before showing OAuth consent.
export function ConsentRedirect() {
  const { isLoaded, isSignedIn } = useAuth();
  useEffect(() => {
    if (!isLoaded) return;
    const target = new URLSearchParams(window.location.search).get(
      "redirect_url",
    );
    if (!target || !URL.canParse(target)) return;
    const consent = new URL(target);
    if (
      consent.origin !== "https://immense-boar-7022.accounts.dev" ||
      consent.pathname !== "/oauth-consent" ||
      consent.username ||
      consent.password
    )
      return;
    if (isSignedIn) {
      window.location.replace(
        consent.searchParams.has("client_id") &&
          consent.searchParams.has("redirect_uri")
          ? `/oauth-consent${consent.search}`
          : consent.href,
      );
    } else {
      const login = new URL("/sign-in", window.location.origin);
      login.searchParams.set("redirect_url", window.location.href);
      window.location.replace(login.href);
    }
  }, [isLoaded, isSignedIn]);
  return null;
}
