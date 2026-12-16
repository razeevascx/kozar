import { publicPaths } from "@/lib/public-pages";
import type { NextFetchEvent, NextRequest } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";

// Clerk's middleware establishes request auth state; individual pages and routes
// still decide whether a request must be signed in or use a machine token.
const authenticate = clerkMiddleware({
  poppy: true,
  signInUrl: "/sign-in",
  signUpUrl: "/sign-up",
});

const publicPages = new Set([...publicPaths, "/api/apps"]);

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname, searchParams } = request.nextUrl;
  // Keep Clerk in the loop for callback parameters and all mutations.
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    publicPages.has(pathname) &&
    [...searchParams.keys()].every((key) => key === "_rsc")
  )
    return;

  return authenticate(request, event);
}

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
