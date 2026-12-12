import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { clerkAppearance } from "@/components/auth/clerk-appearance";

export default function SignInPage() {
  return (
    <main className="auth-page">
      <Suspense fallback={null}>
        <SignIn
          path="/sign-in"
          routing="path"
          signUpUrl="/sign-up"
          forceRedirectUrl="/dashboard"
          appearance={clerkAppearance}
        />
      </Suspense>
    </main>
  );
}
