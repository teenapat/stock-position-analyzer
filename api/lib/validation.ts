import type { ZodSchema } from "zod";
import type { VercelRequest } from "@vercel/node";

export function parseQuery<T>(
  schema: ZodSchema<T>,
  query: VercelRequest["query"],
) {
  const flat: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(query ?? {})) {
    flat[key] = Array.isArray(value) ? value[0] : value;
  }
  return schema.safeParse(flat);
}

export function parseBody<T>(schema: ZodSchema<T>, body: unknown) {
  return schema.safeParse(body);
}

export const MAX_JSON_BODY_BYTES = 32_768;