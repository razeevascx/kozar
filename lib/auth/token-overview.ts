import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { serverChoices } from "./client-permissions";
import { gatewayConfig } from "./gateway";
import { listGatewayTokens } from "./gateway-tokens";

export async function tokenOverview(userId: string) {
  const [tokens, servers] = await Promise.all([
    clerkClient().then(({ apiKeys }) =>
      listGatewayTokens(apiKeys, userId, gatewayConfig().resource),
    ),
    serverChoices(userId),
  ]);
  return { tokens, servers };
}
