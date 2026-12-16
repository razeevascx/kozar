import { publicMetadata } from "@/lib/public-pages";
import * as motion from "motion/react-client";
import { entry } from "@/components/ui/entry";
import { Directory } from "./directory";

export const metadata = publicMetadata("/apps");

export default function AppsPage() {
  return (
    <div className="pt-8 sm:pt-12">
      <motion.h1
        {...entry()}
        className="text-4xl font-semibold tracking-tight sm:text-5xl"
      >
        Explore MCP servers
      </motion.h1>
      <motion.p
        {...entry(0.06)}
        className="mt-3 mb-6 max-w-xl text-base text-muted-foreground"
      >
        Find a remote MCP server to connect to your AI clients through Kozar.
      </motion.p>
      <Directory />
    </div>
  );
}
