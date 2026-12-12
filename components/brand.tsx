import Link from "next/link";
import Logo from "@/components/ui/Logo";

export function Brand() {
  return (
    <Link href="/" aria-label="Kozar home" className="inline-flex items-center gap-2.5 text-[25px] leading-none font-semibold tracking-tight sm:text-[27px] [.sidebar_&]:ml-2.5 max-[800px]:[.sidebar_&]:ml-1 max-[600px]:[.sidebar_&]:ml-0">
      <Logo alt="" className="size-9 shrink-0 max-[800px]:size-8" />
      <span>kozar<span className="text-accent">.</span></span>
    </Link>
  );
}
