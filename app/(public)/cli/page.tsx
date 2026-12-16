import { permanentRedirect } from "next/navigation";

export default function LegacyCliPage() {
  permanentRedirect("/doc/cli");
}
