import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, it } from "vitest";

// Also run by packages/mcp, but CI's affected filter skips that package when
// only the CLI sources or docs change, which is when the bundle goes stale.
describe("MCP content bundle", () => {
  it("is regenerated after doctrine, schema or documentation changes", async () => {
    const script = fileURLToPath(
      new URL("../scripts/build_mcp_content.mjs", import.meta.url),
    );
    await expect(
      promisify(execFile)(process.execPath, [script, "--check"]),
    ).resolves.toBeDefined();
  }, 120_000);
});
