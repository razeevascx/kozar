import { buttonClassName } from "@/components/hangry-ui/components/button";
export const clerkAppearance = {
  variables: {
    borderRadius: "var(--radius-md)",
  },
  elements: {
    card: "shadow-none",
    rootBox: "w-full min-w-0 flex justify-center",
    cardBox: "max-w-full shadow-none! border-0!",
    logoBox: "hidden!",
    formFieldInput: "auth-input",
    formButtonPrimary: buttonClassName("primary"),
  },
};
