import type { ZodType } from "zod";
import type { VercelRequest } from "@vercel/node";

export function parseQuery<S extends ZodType>(
  schema: S,
  query: VercelRequest["query"],
) {
  const flat: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(query ?? {})) {
    flat[key] = Array.isArray(value) ? value[0] : value;
  }
  return schema.safeParse(flat);
}

/** Infer Zod *output* types after success (required for Vercel / strict API builds). */
export function parseBody<S extends ZodType>(schema: S, body: unknown) {
  return schema.safeParse(body);
}

export const MAX_JSON_BODY_BYTES = 32_768;