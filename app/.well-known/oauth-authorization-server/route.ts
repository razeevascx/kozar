import { gatewayConfig } from "@/lib/auth/gateway";

export function GET() {
  return Response.redirect(gatewayConfig().discovery, 302);
}
