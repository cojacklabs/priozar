import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { listInstallations } from "../src/cli/installations.js";
import { runDoctor } from "../src/commands/doctor.js";
import { runUpdateCommand } from "../src/commands/update.js";
import { isStandalone, RELEASES_URL } from "../src/core/install.js";

const output = () => ({ stdout: vi.fn(), stderr: vi.fn() });
const nodeCheck = async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "priozar-install-"));
  try {
    const report = await runDoctor({
      startDirectory: directory,
      homeDirectory: directory,
      nodeVersion: "1.0.0",
    });
    return report.checks.find((check) => check.id === "node-version");
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
};

describe("standalone and npm installs", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("treats a package install as npm", async () => {
    expect(isStandalone()).toBe(false);
    await expect(nodeCheck()).resolves.toMatchObject({ status: "fail" });
    const listed = output();
    await listInstallations(listed, "");
    expect(listed.stdout).toHaveBeenCalledWith(
      expect.stringContaining("Current CLI module"),
    );
  });

  it("never sends a standalone install to npm", async () => {
    vi.stubGlobal("__PRIOZAR_VERSION__", "9.9.9");

    const updated = output();
    await expect(
      runUpdateCommand({ args: [], output: updated }),
    ).resolves.not.toBe(0);
    expect(updated.stderr).toHaveBeenCalledWith(
      expect.stringContaining(RELEASES_URL),
    );
    expect(updated.stdout).not.toHaveBeenCalled();

    await expect(nodeCheck()).resolves.toMatchObject({
      status: "pass",
      message: expect.stringContaining("Node.js is not needed"),
    });

    const listed = output();
    await listInstallations(listed, "");
    expect(listed.stdout).toHaveBeenCalledWith(
      expect.stringContaining("Current standalone executable"),
    );
  });
});
