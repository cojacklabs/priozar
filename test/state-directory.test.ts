import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  resolveContainedProjectPath,
  resolveProjectPath,
} from "../src/core/paths.js";
import { assertInitializedAgentProject } from "../src/agents/context.js";
import { bootstrapManifestPath } from "../src/bootstrap/manifest.js";
import { inspectInstallation } from "../src/commands/init.js";
import { OrchestrationStore } from "../src/orchestration/store.js";
import { discoverProjectRoot } from "../src/core/project.js";
import { evaluateGuardrails } from "../src/guardrails/policy.js";
import { resolveStateDirectoryPath } from "../src/core/state-directory.js";
import { createWorkStateStore } from "../src/state/kernel.js";
import { inspectProjectInventory } from "../src/workspace/inventory.js";
import { inspectProjectStorage } from "../src/workspace/storage.js";

const temporaryDirectories: string[] = [];

async function createProject(...stateDirectories: string[]): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "state-directory-"));
  temporaryDirectories.push(root);
  for (const directory of stateDirectories) {
    await mkdir(path.join(root, directory, "state"), { recursive: true });
    await writeFile(path.join(root, directory, "state", "marker.txt"), "x");
  }
  return root;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("state directory resolution", () => {
  it("is always .priozar", async () => {
    const root = await createProject();
    expect(resolveStateDirectoryPath(root)).toBe(path.join(root, ".priozar"));
  });
});

describe("state directory consumers", () => {
  it("discovers a project root marked only by .priozar", async () => {
    const root = await createProject(".priozar");
    const nested = path.join(root, "a", "b");
    await mkdir(nested, { recursive: true });
    const found = await discoverProjectRoot({ startDirectory: nested });
    expect(found.path).toBe(root);
    expect(found.marker).toBe("priozar");
  });

  it("places kernel state under .priozar when it exists", async () => {
    const root = await createProject(".priozar");
    const store = createWorkStateStore(root);
    expect(store.filePath).toBe(
      path.join(root, ".priozar", "state", "work.json"),
    );
  });

  it("inspects storage of the state directory", async () => {
    const root = await createProject(".priozar");
    const report = await inspectProjectStorage(root);
    expect(report.exists).toBe(true);
    expect(report.files).toBe(1);
  });

  it("counts .priozar files in the project inventory", async () => {
    const root = await createProject(".priozar");
    const inventory = await inspectProjectInventory(root);
    expect(inventory.categories.priozar).toBe(1);
  });
});

describe("state-relative path mapping", () => {
  it("resolves paths under .priozar/", async () => {
    const root = await createProject(".priozar");
    expect(resolveProjectPath(root, ".priozar/context/current.md")).toBe(
      path.join(root, ".priozar", "context", "current.md"),
    );
    const resolved = await resolveContainedProjectPath(
      root,
      ".priozar/quality/evidence.json",
    );
    expect(resolved.relativePath).toBe(".priozar/quality/evidence.json");
  });

  it("does not rewrite names that merely start with .priozar", async () => {
    const root = await createProject(".priozar");
    expect(resolveProjectPath(root, ".priozar-notes/a.md")).toBe(
      path.join(root, ".priozar-notes", "a.md"),
    );
    expect(resolveProjectPath(root, "src/.priozar/a.md")).toBe(
      path.join(root, "src", ".priozar", "a.md"),
    );
  });
});

describe("directory-joining stores", () => {
  it("places bootstrap and orchestration state under the active directory", async () => {
    const root = await createProject(".priozar");
    expect(bootstrapManifestPath(root)).toBe(
      path.join(root, ".priozar", "bootstrap", "manifest.json"),
    );
    expect(new OrchestrationStore(root).state.filePath).toBe(
      path.join(root, ".priozar", "orchestration", "state.json"),
    );
  });

  it("inspects the active installation directory", async () => {
    const root = await createProject(".priozar");
    const inspection = await inspectInstallation(root);
    expect(inspection.directory).toBe(path.join(root, ".priozar"));
    expect(inspection.status).not.toBe("absent");
  });
});

describe("project configuration location", () => {
  it("recognizes an initialized agent project by .priozar/config.json", async () => {
    const root = await createProject(".priozar");
    await writeFile(path.join(root, ".priozar", "config.json"), "{}");
    await expect(
      assertInitializedAgentProject({ projectRoot: root } as never),
    ).resolves.toBeUndefined();
  });

  it("rejects a project without a configuration file", async () => {
    const root = await createProject(".priozar");
    await expect(
      assertInitializedAgentProject({ projectRoot: root } as never),
    ).rejects.toThrow(/initialized/);
  });
});
