import { clerkMiddleware } from "@clerk/nextjs/server";

// Clerk's middleware establishes request auth state; individual pages and routes
// still decide whether a request must be signed in or use a machine token.
export default clerkMiddleware({
  poppy: true,
  signInUrl: "/sign-in",
  signUpUrl: "/sign-up",
});

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)"],
};
