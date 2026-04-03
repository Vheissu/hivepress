import { z } from 'zod';

export let configValueSchema: z.ZodType<unknown>;

configValueSchema = z.lazy(() =>
  z.union([
    z.string(),
    z.number(),
    z.boolean(),
    z.null(),
    z.array(configValueSchema),
    z.record(z.string(), configValueSchema),
  ]),
);

export const updateConfigSchema = z.record(z.string(), configValueSchema);

export function parseStoredValue(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function serializeConfigValue(value: unknown): string {
  return JSON.stringify(value);
}
