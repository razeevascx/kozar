import { z } from "zod";

export const connectionInput = z.object({
  name: z.string().trim().min(1).max(80),
  url: z.string().trim().url().max(2048),
  authType: z.enum(["none", "api_key", "oauth"]),
  apiKey: z.string().min(1).max(8192).optional(),
  oauthClientId: z.string().trim().min(1).max(1024).optional(),
  oauthClientSecret: z.string().min(1).max(8192).optional(),
  headerName: z.string().regex(/^[A-Za-z0-9-]+$/).max(80).default("Authorization"),
  headerPrefix: z.string().max(40).regex(/^[\x20-\x7e]*$/).default("Bearer"),
}).superRefine((value, context) => {
  if (value.authType === "api_key" && !value.apiKey) {
    context.addIssue({ code: "custom", path: ["apiKey"], message: "An API key is required." });
  }
  if (value.oauthClientSecret && !value.oauthClientId) {
    context.addIssue({ code: "custom", path: ["oauthClientId"], message: "An OAuth client ID is required when providing a client secret." });
  }
  if ([value.oauthClientId, value.oauthClientSecret].some((item) => item && /[\r\n]/.test(item))) {
    context.addIssue({ code: "custom", path: ["oauthClientId"], message: "OAuth client details cannot contain line breaks." });
  }
  if (value.apiKey && /[\r\n]/.test(value.apiKey)) {
    context.addIssue({ code: "custom", path: ["apiKey"], message: "API keys cannot contain line breaks." });
  }
  if (["host", "cookie", "content-length", "connection", "transfer-encoding", "proxy-authorization"].includes(value.headerName.toLowerCase())) {
    context.addIssue({ code: "custom", path: ["headerName"], message: "This header cannot be used for authentication." });
  }
});
