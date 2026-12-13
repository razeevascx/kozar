"use client";

import { useRouter } from "next/navigation";
import { useSignIn, useSignUp } from "@clerk/nextjs";
import { useState, type ReactNode, type SyntheticEvent } from "react";
import { LoginColumn } from "@/components/hangry-ui/blocks/login-column";

function clerkMessage(error: unknown) {
  const first =
    error &&
    typeof error === "object" &&
    "errors" in error &&
    Array.isArray(error.errors)
      ? error.errors[0]
      : null;
  if (
    first &&
    typeof first === "object" &&
    "longMessage" in first &&
    typeof first.longMessage === "string"
  )
    return first.longMessage;
  return "We could not complete that request. Check your details and try again.";
}

export function ClerkLoginColumn({
  mode,
}: Readonly<{ mode: "sign-in" | "sign-up" }>) {
  const router = useRouter();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [verificationPending, setVerificationPending] = useState(false);

  async function handleSignIn(email: string, password: string) {
    const result = await signIn.create({ identifier: email, password });
    if (result.error) throw result.error;
    if (signIn.status !== "complete")
      throw new Error("Additional verification is required for this account.");
    const finalized = await signIn.finalize();
    if (finalized.error) throw finalized.error;
  }

  async function handleSignUp(
    email: string,
    password: string,
    values: FormData,
  ) {
    if (verificationPending) {
      const code = String(values.get("code") ?? "").trim();
      const result = await signUp.verifications.verifyEmailCode({ code });
      if (result.error) throw result.error;
      const finalized = await signUp.finalize();
      if (finalized.error) throw finalized.error;
      return true;
    }
    const result = await signUp.create({ emailAddress: email, password });
    if (result.error) throw result.error;
    if (signUp.status === "complete") {
      const finalized = await signUp.finalize();
      if (finalized.error) throw finalized.error;
      return true;
    }
    const sent = await signUp.verifications.sendEmailCode();
    if (sent.error) throw sent.error;
    setVerificationPending(true);
    return false;
  }

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    try {
      if (mode === "sign-in") {
        await handleSignIn(email, password);
      } else {
        const done = await handleSignUp(email, password, values);
        if (!done) return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error && caught.message.startsWith("Additional")
          ? caught.message
          : clerkMessage(caught),
      );
    } finally {
      setLoading(false);
    }
  }

  const verificationField: ReactNode = verificationPending ? (
    <div className="space-y-2">
      <label htmlFor="verification-code">Verification code</label>
      <input
        id="verification-code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="Enter the code from your email"
        required
      />
    </div>
  ) : null;
  const isSignIn = mode === "sign-in";
  let description = "Connect your MCP servers in one personal workspace.";
  if (isSignIn) description = "Sign in to continue to your Kozar workspace.";
  else if (verificationPending)
    description = "Check your email for a verification code.";

  let submitLabel = "Create account";
  if (isSignIn) submitLabel = "Sign in";
  else if (verificationPending) submitLabel = "Verify email";

  return (
    <LoginColumn
      title={isSignIn ? "Welcome back" : "Create your account"}
      description={description}
      brand="Kozar"
      emailFirst={false}
      showSocial={false}
      loading={loading}
      error={error}
      onSubmit={submit}
      signupHref={isSignIn ? "/sign-up" : "/sign-in"}
      accountPrompt={isSignIn ? "New here?" : "Already have an account?"}
      accountLinkLabel={isSignIn ? "Create an account" : "Sign in"}
      submitLabel={submitLabel}
      loadingLabel={isSignIn ? "Signing in…" : "Creating account…"}
    >
      {verificationField}
    </LoginColumn>
  );
}
