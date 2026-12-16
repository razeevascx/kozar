import { z } from "zod";

export const inventory = z
  .array(
    z.strictObject({
      name: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/),
      transport: z.enum(["stdio", "http"]),
    }),
  )
  .max(200)
  .refine((rows) => new Set(rows.map((row) => row.name)).size === rows.length);
export type LocalServer = z.infer<typeof inventory>[number] & {
  id: string;
  online: boolean;
  seenAt: string;
};
