import { z } from "zod";
import type { ConnectionCredential } from "./types";

const clientId = z
  .string()
  .regex(/^[^\r\n]+$/, "OAuth client IDs cannot contain line breaks.")
  .trim()
  .min(1)
  .max(1024);
const clientSecret = z
  .string()
  .max(8192)
  .regex(/^[^\r\n]*$/, "OAuth client secrets cannot contain line breaks.")
  .optional();
export const oauthClientInput = z.object({
  oauthClientId: clientId,
  oauthClientSecret: clientSecret,
});

export const connectionInput = z
  .object({
    name: z.string().trim().min(1).max(80),
    url: z
      .url()
      .trim()
      .max(2048)
      .refine((value) => {
        if (!URL.canParse(value)) return false;
        const url = new URL(value);
        return (
          url.protocol === "https:" &&
          !url.username &&
          !url.password &&
          !url.hash &&
          !Array.from(url.searchParams.keys()).some((key) =>
            /^(?:(?:api|access|refresh|id|auth|bearer|private|client)[_-]?)?(?:token|key|secret|password|authorization|signature)$/i.test(
              key,
            ),
          )
        );
      }, "Use an HTTPS server URL without credentials or fragments. Enter credentials separately."),
    authType: z.enum(["none", "api_key", "oauth"]),
    apiKey: z
      .string()
      .min(1)
      .max(8192)
      .regex(/^[^\r\n]+$/, "API keys cannot contain line breaks.")
      .optional(),
    ...oauthClientInput.partial().shape,
    headerName: z
      .string()
      .regex(/^[A-Za-z0-9-]+$/)
      .max(80)
      .default("Authorization"),
    headerPrefix: z
      .string()
      .max(40)
      .regex(/^[\x20-\x7e]*$/)
      .default("Bearer"),
  })
  .superRefine((value, context) => {
    if (value.authType === "api_key" && !value.apiKey) {
      context.addIssue({
        code: "custom",
        path: ["apiKey"],
        message: "An API key is required.",
      });
    }
    if (value.oauthClientSecret && !value.oauthClientId) {
      context.addIssue({
        code: "custom",
        path: ["oauthClientId"],
        message:
          "An OAuth client ID is required when providing a client secret.",
      });
    }
    if (
      [
        "host",
        "cookie",
        "content-length",
        "connection",
        "transfer-encoding",
        "proxy-authorization",
      ].includes(value.headerName.toLowerCase())
    ) {
      context.addIssue({
        code: "custom",
        path: ["headerName"],
        message: "This header cannot be used for authentication.",
      });
    }
  });

export function oauthCredential({
  oauthClientId,
  oauthClientSecret,
}: z.infer<typeof oauthClientInput>): ConnectionCredential {
  return {
    oauth: {
      clientInformation: {
        client_id: oauthClientId,
        ...(oauthClientSecret ? { client_secret: oauthClientSecret } : {}),
      },
    },
  };
}

export function connectionCredential(
  input: z.infer<typeof connectionInput>,
): ConnectionCredential | null {
  if (input.authType === "api_key") {
    return {
      apiKey: input.apiKey,
      headerName: input.headerName,
      headerPrefix: input.headerPrefix,
    };
  }
  if (input.authType === "oauth" && input.oauthClientId) {
    return oauthCredential({
      oauthClientId: input.oauthClientId,
      oauthClientSecret: input.oauthClientSecret,
    });
  }
  return null;
}
