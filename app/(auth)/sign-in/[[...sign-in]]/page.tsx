import { SignIn } from "@clerk/nextjs";
import { clerkAppearance } from "@/components/auth/clerk-appearance";

export default function SignInPage() {
  return (
    <SignIn
      path="/sign-in"
      fallback={<output>Loading sign-in form…</output>}
      routing="path"
      signUpUrl="/sign-up"
      fallbackRedirectUrl="/dashboard"
      appearance={clerkAppearance}
    />
  );
}
