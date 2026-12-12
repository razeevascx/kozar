import { SignIn } from "@clerk/nextjs";
import { clerkAppearance } from "@/components/auth/clerk-appearance";

export default function SignInPage() {
  return (
    <SignIn
      path="/sign-in"
      routing="path"
      signUpUrl="/sign-up"
      fallbackRedirectUrl="/dashboard"
      appearance={clerkAppearance}
    />
  );
}
