import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { clerkAppearance } from "@/components/auth/clerk-appearance";

export default function SignUpPage() {
  return (
    <main className="auth-page">
      <Suspense fallback={null}>
        <SignUp
          path="/sign-up"
          routing="path"
          signInUrl="/sign-in"
          forceRedirectUrl="/dashboard"
          appearance={clerkAppearance}
        />
      </Suspense>
    </main>
  );
}
