import { z } from "zod";

export const inventory = z
  .array(
    z.strictObject({
      name: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/),
      tools: z
        .array(
          z
            .string()
            .min(1)
            .max(128)
            .regex(/^[a-zA-Z0-9_.-]+$/),
        )
        .max(10000)
        .refine((names) => new Set(names).size === names.length)
        .optional(),
      clientTools: z.literal(true).optional(),
      toolsUnavailable: z.literal(true).optional(),
      transport: z.enum(["stdio", "http", "remote-http"]),
    }),
  )
  .max(200)
  .refine((rows) =>
    rows.every(
      (row) =>
        (!row.clientTools || !!row.tools) &&
        !(row.tools && row.toolsUnavailable),
    ),
  )
  .refine((rows) => new Set(rows.map((row) => row.name)).size === rows.length);
export type LocalServer = z.infer<typeof inventory>[number] & {
  id: string;
  online: boolean;
  seenAt: string;
};
