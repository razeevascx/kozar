"use client";

import { useAuth } from "@clerk/nextjs";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export default function OAuthReturn() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const form = useRef<HTMLFormElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    void getToken({ skipCache: true })
      .then((token) => {
        if (!active) return;
        if (token) form.current?.requestSubmit();
        else setFailed(true);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn, getToken]);

  if (failed || (isLoaded && !isSignedIn)) {
    return (
      <div className="space-y-4 text-center">
        <p>
          Sign in with the same Kozar account to finish connecting your server.
        </p>
        <Button href="/sign-in?redirect_url=%2Foauth-return">
          Sign in to continue
        </Button>
      </div>
    );
  }
  return (
    <form ref={form} action="/mcp/oauth/callback" method="post">
      <p role="status">Finishing authorization and checking your tools…</p>
    </form>
  );
}
