import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import type { z } from "zod";

import { EXIT_CODE, PriozarError } from "../core/errors.js";

function invalid(message: string): PriozarError {
  return new PriozarError("INVALID_STATE", message, {
    exitCode: EXIT_CODE.invalidState,
  });
}

/** Validates a value, naming the failing fields but never echoing values. */
export function parseProfileValue<T>(
  schema: z.ZodType<T>,
  value: unknown,
  label: string,
): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issues = result.error.issues
    .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("; ");
  throw invalid(`Invalid ${label}: ${issues}`);
}

/** Returns null only when the file does not exist. */
export async function readProfileFile<T>(
  filePath: string,
  schema: z.ZodType<T>,
  label: string,
): Promise<T | null> {
  let source: string;
  try {
    source = await readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    throw invalid(`Invalid ${label}: not valid JSON`);
  }
  return parseProfileValue(schema, value, label);
}

export async function writeProfileFile(
  filePath: string,
  value: unknown,
): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.${randomUUID()}.tmp`;
  await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(temporary, filePath);
}
