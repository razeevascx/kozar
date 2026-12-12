import Link from "next/link";
import Logo from "@/components/ui/Logo";

export function Brand() {
  return <Link href="/" className="brand" aria-label="Kozar home"><Logo alt="" className="brand-mark" />kozar<span className="brand-dot">.</span></Link>;
}
