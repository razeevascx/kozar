import "server-only";

const required = [
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "DATABASE_URL",
  "ENCRYPTION_KEY",
  "APP_URL",
] as const;

export function getSetupStatus() {
  const missing = required.filter((key) => !process.env[key]);
  return { ready: missing.length === 0, missing: [...missing] };
}

export function appUrl(): URL {
  const value = process.env.APP_URL;
  if (!value) throw new Error("APP_URL is not configured.");
  return new URL(value);
}
