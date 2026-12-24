import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

/**
 * The address of a file in public/, with a fingerprint of its contents. Browsers
 * keep these files for hours, so a new logo needs a new address to show up.
 * The build and the tests run from the website folder.
 */
export function versioned(name: string): string {
  const bytes = readFileSync(path.resolve("public", name));
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 8);
  return `/${name}?v=${hash}`;
}
