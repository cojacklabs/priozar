import { execFile } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, it } from "vitest";

const verify = fileURLToPath(
  new URL("../scripts/verify_install.mjs", import.meta.url),
);

// Windows runs the PowerShell script, which CI checks with a real executable.
describe.skipIf(process.platform === "win32")("install.sh", () => {
  it("installs a matching download and refuses a wrong checksum", async () => {
    const fake = path.join(
      mkdtempSync(path.join(tmpdir(), "priozar-fake-")),
      "priozar",
    );
    writeFileSync(fake, "#!/bin/sh\necho Priozar fake\n");
    const { stdout } = await promisify(execFile)("node", [verify, fake]);
    expect(stdout).toContain("Install script verified");
  });
});
