import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  initializeProject,
  classifyInstallation,
  inspectInstallation,
  recoverInstallation,
  runInitCommand,
} from "../src/commands/init.js";
import { parseConfig } from "../src/core/config.js";
import { EXIT_CODE } from "../src/core/errors.js";
import { decisionMemoryEnvelopeSchema } from "../src/decisions/store.js";
import { doctrineRegistryEnvelopeSchema } from "../src/doctrine/store.js";
import {
  sessionStateEnvelopeSchema,
  workStateEnvelopeSchema,
} from "../src/state/kernel.js";
import { parseProjectMetadataEnvelope } from "../src/state/schemas.js";

const PROJECT_ID = "f45b8e3d-e9d8-465b-8489-3bc5e5e5a4dd";
const TIMESTAMP = "2026-08-19T23:00:00.000Z";
const temporaryDirectories: string[] = [];

async function createProject(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), "priozar-init-"));
  temporaryDirectories.push(directory);
  await mkdir(path.join(directory, ".git"));
  return directory;
}

async function initializeFixture(projectRoot: string) {
  return initializeProject({
    projectRoot,
    projectId: PROJECT_ID,
    now: () => new Date(TIMESTAMP),
    temporaryId: () => "test",
  });
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("project initialization", () => {
  it("publishes only the minimal validated Priozar tree", async () => {
    const projectRoot = await createProject();

    await expect(initializeFixture(projectRoot)).resolves.toMatchObject({
      status: "current",
      directory: path.join(projectRoot, ".priozar"),
    });

    expect((await readdir(path.join(projectRoot, ".priozar"))).sort()).toEqual([
      "config.json",
      "state",
    ]);
    expect(
      (await readdir(path.join(projectRoot, ".priozar", "state"))).sort(),
    ).toEqual([
      "decisions.json",
      "doctrine-session.json",
      "doctrines.json",
      "metadata.json",
      "session.json",
      "work.json",
    ]);

    const config = parseConfig(
      JSON.parse(
        await readFile(
          path.join(projectRoot, ".priozar", "config.json"),
          "utf8",
        ),
      ),
    );
    const metadata = parseProjectMetadataEnvelope(
      JSON.parse(
        await readFile(
          path.join(projectRoot, ".priozar", "state", "metadata.json"),
          "utf8",
        ),
      ),
    );
    expect(config.projectId).toBe(PROJECT_ID);
    expect(metadata).toMatchObject({
      revision: 0,
      updatedAt: TIMESTAMP,
      data: { projectId: PROJECT_ID, initializedAt: TIMESTAMP },
    });
    expect(
      workStateEnvelopeSchema.parse(
        JSON.parse(
          await readFile(
            path.join(projectRoot, ".priozar", "state", "work.json"),
            "utf8",
          ),
        ),
      ),
    ).toMatchObject({
      revision: 0,
      updatedAt: TIMESTAMP,
      data: {
        features: [],
        phases: [],
        tasks: [],
        issues: [],
        activeWork: null,
      },
    });
    expect(
      sessionStateEnvelopeSchema.parse(
        JSON.parse(
          await readFile(
            path.join(projectRoot, ".priozar", "state", "session.json"),
            "utf8",
          ),
        ),
      ),
    ).toMatchObject({
      revision: 0,
      updatedAt: TIMESTAMP,
      data: { current: null, previous: [] },
    });
    expect(
      decisionMemoryEnvelopeSchema.parse(
        JSON.parse(
          await readFile(
            path.join(projectRoot, ".priozar", "state", "decisions.json"),
            "utf8",
          ),
        ),
      ),
    ).toMatchObject({
      revision: 0,
      updatedAt: TIMESTAMP,
      data: { decisions: [] },
    });
    const doctrines = doctrineRegistryEnvelopeSchema.parse(
      JSON.parse(
        await readFile(
          path.join(projectRoot, ".priozar", "state", "doctrines.json"),
          "utf8",
        ),
      ),
    );
    expect(doctrines).toMatchObject({
      revision: 0,
      updatedAt: TIMESTAMP,
    });
    expect(doctrines.data.doctrines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: "doctrine.router" }),
      ]),
    );
  });

  it("refuses repeated initialization without changing files", async () => {
    const projectRoot = await createProject();
    await initializeFixture(projectRoot);
    const configPath = path.join(projectRoot, ".priozar", "config.json");
    const originalConfig = await readFile(configPath, "utf8");

    await expect(initializeFixture(projectRoot)).rejects.toMatchObject({
      code: "STATE_CONFLICT",
      details: { status: "current" },
    });
    expect(await readFile(configPath, "utf8")).toBe(originalConfig);
  });

  it("detects and preserves an unrecognised state directory", async () => {
    const projectRoot = await createProject();
    const existingFile = path.join(projectRoot, ".priozar", "ai", "README.md");
    await mkdir(path.dirname(existingFile), { recursive: true });
    await writeFile(existingFile, "existing\n");

    await expect(inspectInstallation(projectRoot)).resolves.toMatchObject({
      status: "partial",
    });
    await expect(initializeFixture(projectRoot)).rejects.toMatchObject({
      code: "INVALID_STATE",
      details: { status: "partial" },
    });
    expect(await readFile(existingFile, "utf8")).toBe("existing\n");
    expect(await readdir(path.join(projectRoot, ".priozar"))).toEqual(["ai"]);
  });

  it("refuses a partial installation", async () => {
    const projectRoot = await createProject();
    const priozarDirectory = path.join(projectRoot, ".priozar");
    await mkdir(priozarDirectory);
    await writeFile(path.join(priozarDirectory, "config.json"), "{}\n");

    await expect(initializeFixture(projectRoot)).rejects.toMatchObject({
      code: "INVALID_STATE",
      details: { status: "partial" },
    });
    expect(await readdir(priozarDirectory)).toEqual(["config.json"]);
  });
});

describe("fresh clone recovery", () => {
  async function freshClone(): Promise<string> {
    const projectRoot = await createProject();
    await initializeFixture(projectRoot);
    const stateDirectory = path.join(projectRoot, ".priozar", "state");
    // A clone has the tracked files only: session state is gitignored.
    await rm(path.join(stateDirectory, "session.json"));
    await rm(path.join(stateDirectory, "doctrine-session.json"));
    return projectRoot;
  }

  it("calls missing session files recoverable, not partial", async () => {
    const projectRoot = await freshClone();

    await expect(classifyInstallation(projectRoot)).resolves.toMatchObject({
      status: "recoverable",
    });
  });

  it("rebuilds the session files from tracked state with no active session", async () => {
    const projectRoot = await freshClone();

    const recovered = await recoverInstallation(projectRoot);

    expect(recovered.status).toBe("current");
    const session = sessionStateEnvelopeSchema.parse(
      JSON.parse(
        await readFile(
          path.join(projectRoot, ".priozar", "state", "session.json"),
          "utf8",
        ),
      ),
    );
    expect(session.data.current).toBeNull();
    await expect(inspectInstallation(projectRoot)).resolves.toMatchObject({
      status: "current",
    });
  });

  it("inspection rebuilds a fresh clone on its own", async () => {
    const projectRoot = await freshClone();

    await expect(inspectInstallation(projectRoot)).resolves.toMatchObject({
      status: "current",
    });
  });

  it("rebuilds the session of work in progress", async () => {
    const projectRoot = await freshClone();
    const workPath = path.join(projectRoot, ".priozar", "state", "work.json");
    const work = JSON.parse(await readFile(workPath, "utf8"));
    work.data.issues.push({
      id: "issue.x",
      name: "x",
      description: "x",
      status: "active",
      pauseReason: null,
      createdAt: TIMESTAMP,
      updatedAt: TIMESTAMP,
      scope: { include: ["src/**"], exclude: [] },
    });
    work.data.activeWork = {
      kind: "issue",
      id: "issue.x",
      startedAt: TIMESTAMP,
    };
    await writeFile(workPath, `${JSON.stringify(work, null, 2)}\n`);

    await expect(classifyInstallation(projectRoot)).resolves.toMatchObject({
      status: "recoverable",
    });
    await expect(inspectInstallation(projectRoot)).resolves.toMatchObject({
      status: "current",
    });
    const session = sessionStateEnvelopeSchema.parse(
      JSON.parse(
        await readFile(
          path.join(projectRoot, ".priozar", "state", "session.json"),
          "utf8",
        ),
      ),
    );
    expect(session.data.current?.activeWork?.id).toBe("issue.x");
  });

  it("still reports damage when tracked state is missing", async () => {
    const projectRoot = await freshClone();
    await rm(path.join(projectRoot, ".priozar", "state", "work.json"));

    await expect(inspectInstallation(projectRoot)).resolves.toMatchObject({
      status: "partial",
    });
    await expect(recoverInstallation(projectRoot)).rejects.toMatchObject({
      code: "INVALID_STATE",
    });
  });

  it("does not recover when the project identity does not match", async () => {
    const projectRoot = await freshClone();
    const configPath = path.join(projectRoot, ".priozar", "config.json");
    const config = JSON.parse(await readFile(configPath, "utf8"));
    config.projectId = "0f0f0f0f-0f0f-4f0f-8f0f-0f0f0f0f0f0f";
    await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`);

    await expect(inspectInstallation(projectRoot)).resolves.toMatchObject({
      status: "partial",
    });
  });
});

describe("init command", () => {
  it("discovers the project from a nested directory", async () => {
    const projectRoot = await createProject();
    const nestedDirectory = path.join(projectRoot, "packages", "app", "src");
    await mkdir(nestedDirectory, { recursive: true });
    const output = {
      stdout: vi.fn(),
      stderr: vi.fn(),
    };

    await expect(
      runInitCommand({
        args: [],
        output,
        startDirectory: nestedDirectory,
      }),
    ).resolves.toBe(EXIT_CODE.success);
    expect(output.stdout).toHaveBeenCalledWith(
      `Initialized Priozar in ${path.join(projectRoot, ".priozar")}`,
    );
    await expect(inspectInstallation(projectRoot)).resolves.toMatchObject({
      status: "current",
    });
  });

  it("rejects command arguments without writing", async () => {
    const projectRoot = await createProject();
    const output = {
      stdout: vi.fn(),
      stderr: vi.fn(),
    };

    await expect(
      runInitCommand({
        args: ["--force"],
        output,
        startDirectory: projectRoot,
      }),
    ).resolves.toBe(EXIT_CODE.usage);
    expect(output.stderr).toHaveBeenCalledWith(
      'Command "init" does not accept arguments.',
    );
    await expect(inspectInstallation(projectRoot)).resolves.toMatchObject({
      status: "absent",
    });
  });
});
