"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { useEffect } from "react";

// Clerk's development portal returns to the app homepage before showing OAuth consent.
export function ConsentRedirect({ target }: Readonly<{ target: string }>) {
  return (
    <ClerkProvider>
      <RedirectWhenReady target={target} />
    </ClerkProvider>
  );
}

function RedirectWhenReady({ target }: Readonly<{ target: string }>) {
  const { isLoaded, isSignedIn } = useAuth();
  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      window.location.replace(target);
    } else {
      const login = new URL("/sign-in", window.location.origin);
      login.searchParams.set("redirect_url", window.location.href);
      window.location.replace(login.href);
    }
  }, [isLoaded, isSignedIn, target]);
  return null;
}
