import { SignUp } from "@clerk/nextjs";
import { clerkAppearance } from "@/components/auth/clerk-appearance";

export default function SignUpPage() {
  return (
    <SignUp
      path="/sign-up"
      fallback={<output>Loading sign-up form…</output>}
      routing="path"
      signInUrl="/sign-in"
      fallbackRedirectUrl="/dashboard"
      appearance={clerkAppearance}
    />
  );
}
