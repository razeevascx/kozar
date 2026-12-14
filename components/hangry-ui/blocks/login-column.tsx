import { memo, type ComponentProps } from "react";
import Logo from "@/components/ui/Logo";
import { LoginMinimal } from "@/components/hangry-ui/blocks/login-minimal";

export const LoginColumn = memo(function LoginColumn({
  title = "Hey, welcome!",
  description = "Log in or sign up. It only takes a moment.",
  brand = "Hangry",
  logo = <Logo variant="wordmark" className="w-24" />,
  className,
  termsHref = "/terms",
  privacyHref = "/privacy",
  signupHref = "/sign-up",
  forgotPasswordHref = "",
  ...props
}: Omit<NonNullable<ComponentProps<typeof LoginMinimal>>, "helpHref"> = {}) {
  return (
    <div
      data-slot="login-column"
      className="grid w-full overflow-clip text-foreground"
    >
      <div className="mx-auto flex w-full max-w-sm flex-col justify-center border-x-2 border-border py-12">
        <LoginMinimal
          {...props}
          emailFirst={props.emailFirst ?? true}
          title={title}
          description={description}
          logo={logo}
          brand={brand}
          signupHref={signupHref}
          forgotPasswordHref={forgotPasswordHref}
          helpHref=""
          termsHref=""
          privacyHref=""
          className={[
            "relative space-y-3! before:pointer-events-none before:absolute before:inset-x-[-100vw] before:-top-4 before:border-t-2 before:border-border [&_button]:rounded-md [&_button:disabled]:opacity-75 [&_button[type=submit]]:bg-foreground! [&_button[type=submit]]:text-background! [&_label]:sr-only",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
        />
        <footer className="relative px-6 pt-5 text-center text-sm text-muted-foreground before:absolute before:inset-x-[-100vw] before:top-0 before:border-t-2 before:border-border">
          <a className="underline underline-offset-4" href={privacyHref}>
            Privacy Policy
          </a>{" "}
          and{" "}
          <a className="underline underline-offset-4" href={termsHref}>
            Terms of Service
          </a>
        </footer>
      </div>
    </div>
  );
});
