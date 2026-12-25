import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, it } from "vitest";

const run = promisify(execFile);
const script = fileURLToPath(
  new URL("../scripts/release-publish.mjs", import.meta.url),
);
const workflow = readFileSync(
  fileURLToPath(new URL("../.github/workflows/deploy.yml", import.meta.url)),
  "utf8",
);

const PACKAGES: [string, string][] = [
  ["@cojacklabs/priozar-protocol", "cojacklabs-priozar-protocol"],
  ["@cojacklabs/priozar-core", "cojacklabs-priozar-core"],
  ["@cojacklabs/priozar-sdk", "cojacklabs-priozar-sdk"],
  ["@cojacklabs/priozar", "cojacklabs-priozar"],
  ["@cojacklabs/priozar-mcp", "cojacklabs-priozar-mcp"],
];

async function packed(
  version: string,
  overrides: Record<string, string> = {},
): Promise<string> {
  const dir = mkdtempSync(path.join(tmpdir(), "priozar-release-"));
  for (const [name, file] of PACKAGES) {
    const src = path.join(dir, `src-${file}`, "package");
    mkdirSync(src, { recursive: true });
    writeFileSync(
      path.join(src, "package.json"),
      JSON.stringify({ name, version: overrides[name] ?? version }),
    );
    await run("tar", [
      "-czf",
      path.join(dir, `${file}-${version}.tgz`),
      "-C",
      path.join(dir, `src-${file}`),
      "package",
    ]);
  }
  return dir;
}

const attempt = (...args: string[]) =>
  run("node", [script, ...args]).then(
    (done) => ({ ok: true, out: done.stdout, err: "" }),
    (error: { stdout: string; stderr: string }) => ({
      ok: false,
      out: error.stdout,
      err: error.stderr,
    }),
  );

describe("release publish script", () => {
  it("lists the five packages in dependency order and runs nothing", async () => {
    const dir = await packed("0.2.1");
    const result = await attempt(dir, "v0.2.1", "--print");
    expect(result.ok).toBe(true);
    const names = result.out
      .split("\n")
      .filter(Boolean)
      .map((line) => line.split("# ")[1]);
    expect(names).toEqual([
      "@cojacklabs/priozar-protocol@0.2.1",
      "@cojacklabs/priozar-core@0.2.1",
      "@cojacklabs/priozar-sdk@0.2.1",
      "@cojacklabs/priozar@0.2.1",
      "@cojacklabs/priozar-mcp@0.2.1",
    ]);
    expect(result.out).toContain("--access public");
  });

  it("publishes a pre-release under its own npm tag, and a release under none", async () => {
    const beta = await attempt(
      await packed("0.3.0-beta.1"),
      "v0.3.0-beta.1",
      "--print",
    );
    expect(beta.ok, beta.err).toBe(true);
    const lines = beta.out.split("\n").filter(Boolean);
    expect(lines).toHaveLength(5);
    for (const line of lines) expect(line).toContain("--tag beta");

    const stable = await attempt(await packed("0.2.1"), "v0.2.1", "--print");
    expect(stable.out).not.toContain("--tag");
  });

  it("refuses a tag that is not a release tag", async () => {
    const dir = await packed("0.2.1");
    for (const tag of [
      "priozar-v0.2.1",
      "v0.2",
      "v0.2.1-rc1",
      "v0.2.1-b1",
      "v0.2.1-beta",
      "v0.2.1-beta.01",
      "0.2.1",
      "v00.3.13",
      "v0.03.13",
      "v0.3.013",
      "v0.3.13+build",
    ]) {
      const result = await attempt(dir, tag, "--print");
      expect(result.ok, tag).toBe(false);
      expect(result.err).toContain("is not a release tag");
    }
  });

  it("refuses when a package file is missing", async () => {
    const dir = await packed("0.2.1");
    const result = await attempt(dir, "v0.2.2", "--print");
    expect(result.ok).toBe(false);
    expect(result.err).toContain("Missing");
  });

  it("refuses a file that holds another version than the tag", async () => {
    const dir = await packed("0.2.1", { "@cojacklabs/priozar-mcp": "0.2.0" });
    const result = await attempt(dir, "v0.2.1", "--print");
    expect(result.ok).toBe(false);
    expect(result.err).toContain(
      "holds @cojacklabs/priozar-mcp@0.2.0, expected @cojacklabs/priozar-mcp@0.2.1",
    );
  });
});

describe("release workflow", () => {
  const publishJob = workflow.slice(workflow.indexOf("\n  publish:"));

  it("requires main or beta ancestry before installing dependencies for a tag", () => {
    expect(workflow).toContain("*-*) branch=beta ;;");
    expect(workflow).toContain("*) branch=main ;;");
    const check = workflow.indexOf(
      'git merge-base --is-ancestor HEAD "refs/remotes/origin/$branch"',
    );
    expect(check).toBeGreaterThan(workflow.indexOf("fetch-depth: 0"));
    expect(check).toBeLessThan(workflow.indexOf("pnpm install"));
  });

  it("publishes only from a release tag, after verification, behind the npm-release approval", () => {
    expect(publishJob).toContain("needs: verify-release");
    expect(publishJob).toContain("startsWith(github.ref, 'refs/tags/v')");
    expect(publishJob).toContain("environment: npm-release");
  });

  it("signs in with the workflow's identity and holds no npm token", () => {
    expect(publishJob).toContain("id-token: write");
    expect(workflow).not.toMatch(/NPM_TOKEN|NODE_AUTH_TOKEN|secrets\./);
  });

  it("publishes the files the verification job built, not a fresh build", () => {
    expect(workflow).toContain("actions/upload-artifact");
    expect(publishJob).toContain("actions/download-artifact");
    expect(publishJob).not.toContain("pnpm build");
  });

  it("does not ask setup-node to cache for pnpm, which the publish job never installs", () => {
    const node = publishJob.slice(publishJob.indexOf("actions/setup-node"));
    const block = node.slice(0, node.indexOf("- name:", 10));
    expect(block).toContain("package-manager-cache: false");
    const code = publishJob
      .split("\n")
      .filter((line) => !line.trim().startsWith("#"))
      .join("\n");
    expect(code).not.toMatch(/\bpnpm\b/);
  });

  it("waits up to ten minutes for each of the five packages before installing the CLI", () => {
    for (const [name] of PACKAGES)
      expect(publishJob).toContain(name.replace("@cojacklabs/", ""));
    expect(publishJob).toContain("seq 1 30");
    expect(publishJob).toContain("sleep 20");
    expect(publishJob.indexOf("npm view")).toBeLessThan(
      publishJob.indexOf("npm install --no-audit"),
    );
  });

  it("attaches downloads only after the approved publication, to an existing release", () => {
    const downloads = workflow.slice(workflow.indexOf("\n  downloads:"));
    expect(downloads).toContain("needs: [standalone, publish]");
    expect(downloads).toContain("startsWith(github.ref, 'refs/tags/v')");
    expect(downloads).toContain("gh release upload");
    expect(workflow).not.toContain("gh release create");
    expect(workflow.match(/contents: write/g)).toHaveLength(1);
    expect(downloads).toContain("contents: write");
  });

  it("gives write access to the identity token only in the publish job", () => {
    const before = workflow.slice(0, workflow.indexOf("\n  publish:"));
    expect(before).not.toContain("id-token");
  });
});
