import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, describe, expect, it } from "vitest";

import { createStandardServer } from "../src/index.js";

const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  await Promise.all(cleanup.splice(0).map((task) => task()));
});

async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), "priozar-mcp-"));
  cleanup.push(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

/** A stand-in CLI that reports exactly what it was asked to run. */
async function fakeCli(exitCode = 0): Promise<[string, string]> {
  const script = path.join(await temporaryDirectory(), "cli.mjs");
  await writeFile(
    script,
    `process.stdout.write(JSON.stringify(process.argv.slice(2)));\nprocess.exit(${exitCode});\n`,
  );
  return [process.execPath, script];
}

async function connect(
  projectDirectory: string,
  command: [string, ...string[]],
) {
  const server = createStandardServer({
    local: { projectDirectory, command },
  });
  const client = new Client({ name: "test", version: "0.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return async (name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args });
    return {
      isError: result.isError === true,
      text: (result.content as { text: string }[])[0]?.text ?? "",
    };
  };
}

describe("local project tools", () => {
  it("run fixed commands, passing a path as one argument", async () => {
    const call = await connect(await temporaryDirectory(), await fakeCli());
    expect((await call("project_status")).text).toBe('["status"]');
    expect((await call("project_recap")).text).toBe('["recap"]');
    expect(
      (await call("check_path", { path: "src/a b; rm -rf x.ts" })).text,
    ).toBe('["check","--path","src/a b; rm -rf x.ts"]');
  });

  it("return a failed check as an answer, not a tool error", async () => {
    const call = await connect(await temporaryDirectory(), await fakeCli(4));
    const result = await call("check_path", { path: "src/a.ts" });
    expect(result.isError).toBe(false);
    expect(result.text).toContain("(exit code 4)");
  });

  it("refuse paths that leave the project or look like options", async () => {
    const call = await connect(await temporaryDirectory(), await fakeCli());
    for (const bad of ["/etc/passwd", "../x", "a/../../x", "--help", "a\nb"]) {
      expect((await call("check_path", { path: bad })).isError).toBe(true);
    }
  });

  it("explain how to install a missing CLI", async () => {
    const call = await connect(await temporaryDirectory(), [
      "priozar-definitely-not-installed",
    ]);
    const result = await call("project_status");
    expect(result.isError).toBe(true);
    expect(result.text).toContain("npm install -g @cojacklabs/priozar");
  });

  it("read the context packet and never follow it outside the project", async () => {
    const project = await temporaryDirectory();
    const call = await connect(project, await fakeCli());
    expect((await call("project_context")).text).toContain("No context packet");

    const directory = path.join(project, ".priozar", "context");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, "current.md"), "# packet");
    expect((await call("project_context")).text).toBe("# packet");

    const outside = path.join(await temporaryDirectory(), "secret.txt");
    await writeFile(outside, "do not return me");
    await rm(path.join(directory, "current.md"));
    await symlink(outside, path.join(directory, "current.md"));
    const result = await call("project_context");
    expect(result.isError).toBe(true);
    expect(result.text).not.toContain("do not return me");
  });
});

const executable = fileURLToPath(new URL("../dist/stdio.js", import.meta.url));
const rootCli = fileURLToPath(
  new URL("../../../bin/priozar.js", import.meta.url),
);
const rootBuilt = existsSync(
  fileURLToPath(new URL("../../../dist/cli.js", import.meta.url)),
);

async function snapshot(directory: string): Promise<string> {
  const files = await readdir(directory, {
    recursive: true,
    withFileTypes: true,
  });
  const entries = await Promise.all(
    files
      .filter((entry) => entry.isFile())
      .map(async (entry) => {
        const file = path.join(entry.parentPath, entry.name);
        return `${file}\n${await readFile(file, "utf8")}`;
      }),
  );
  return entries.sort().join("\n");
}

describe("priozar-mcp executable", () => {
  it("serves the local tools over stdio", async () => {
    const project = await temporaryDirectory();
    const client = new Client({ name: "smoke", version: "0.0.0" });
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [executable, "--project", project],
      }),
    );
    cleanup.push(() => client.close());
    const { tools } = await client.listTools();
    expect(tools).toHaveLength(14);
    expect(tools.every((tool) => tool.annotations?.readOnlyHint)).toBe(true);
    const about = await client.callTool({
      name: "priozar_about",
      arguments: {},
    });
    expect(JSON.stringify(about.content)).toContain('\\"tier\\": \\"local\\"');
  }, 60_000);

  // Needs the CLI built at the repository root (pnpm build).
  it.skipIf(!rootBuilt)(
    "leaves a real project byte-for-byte unchanged",
    async () => {
      const project = await temporaryDirectory();
      await mkdir(path.join(project, ".git"));
      await promisify(execFile)(process.execPath, [rootCli, "init"], {
        cwd: project,
      });
      const before = await snapshot(project);
      const call = await connect(project, [process.execPath, rootCli]);
      for (const name of [
        "project_status",
        "project_recap",
        "project_context",
      ]) {
        expect((await call(name)).isError).toBe(false);
      }
      expect((await call("check_path", { path: "src/a.ts" })).isError).toBe(
        false,
      );
      expect(await snapshot(project)).toBe(before);
    },
    120_000,
  );
});
