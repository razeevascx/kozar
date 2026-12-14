export const gatewayTitle = "Kozar MCP";

export function gatewayIdentity(base = process.env.APP_URL) {
  const identity = {
    name: "kozar",
    title: gatewayTitle,
    version: "0.1.0",
  };
  if (!base) return identity;
  return {
    ...identity,
    websiteUrl: new URL("/", base).href,
    icons: [
      {
        src: new URL("/kozar.png", base).href,
        mimeType: "image/png",
        sizes: ["256x256"],
      },
    ],
  };
}
