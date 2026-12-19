import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { inspectBootstrap } from "../src/bootstrap/inspect.js";
import { discoverProjectRoot } from "../src/core/project.js";

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(
    dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  );
});

async function project(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "priozar-detect-"));
  dirs.push(root);
  for (const [file, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), content);
  }
  return root;
}

describe("ecosystem detection", () => {
  it("detects Dart and Flutter", async () => {
    const root = await project({
      "pubspec.yaml":
        "name: app\ndependencies:\n  flutter:\n    sdk: flutter\n",
    });
    expect((await inspectBootstrap(root)).projectTypes).toEqual(
      expect.arrayContaining(["dart", "flutter"]),
    );
  });

  it("calls a pubspec without Flutter plain Dart", async () => {
    const root = await project({ "pubspec.yaml": "name: tool\n" });
    expect((await inspectBootstrap(root)).projectTypes).toEqual(["dart"]);
  });

  it.each([["Package.swift"], ["Podfile"]])(
    "detects Swift from %s",
    async (file) => {
      const root = await project({ [file]: "" });
      expect((await inspectBootstrap(root)).projectTypes).toEqual(["swift"]);
    },
  );

  it("detects an Xcode project folder as Swift", async () => {
    const root = await project({ "App.xcodeproj/project.pbxproj": "" });
    const report = await inspectBootstrap(root);
    expect(report.projectTypes).toEqual(["swift"]);
    expect(report.manifests).toEqual(["*.xcodeproj"]);
  });

  it("detects Gradle, and Android when the build applies it", async () => {
    const plain = await project({ "build.gradle": "plugins { id 'java' }\n" });
    expect((await inspectBootstrap(plain)).projectTypes).toEqual(["gradle"]);
    const android = await project({
      "build.gradle.kts": 'plugins { id("com.android.application") }\n',
      "settings.gradle.kts": "",
    });
    expect((await inspectBootstrap(android)).projectTypes).toEqual(
      expect.arrayContaining(["gradle", "android"]),
    );
  });

  it("detects .NET from a project file and reports it as a pattern", async () => {
    const root = await project({ "App.csproj": "<Project />" });
    const report = await inspectBootstrap(root);
    expect(report.projectTypes).toEqual(["dotnet"]);
    expect(report.manifests).toEqual(["*.csproj"]);
  });

  it("still detects the earlier stacks", async () => {
    const root = await project({ "go.mod": "module x\n", Pipfile: "" });
    expect((await inspectBootstrap(root)).projectTypes).toEqual(
      expect.arrayContaining(["go", "python"]),
    );
  });
});

describe("project root without Git or Priozar", () => {
  it.each([
    "pubspec.yaml",
    "Cargo.toml",
    "go.mod",
    "pyproject.toml",
    "build.gradle.kts",
    "Package.swift",
    "App.csproj",
    "package.json",
  ])("falls back on %s", async (file) => {
    const root = await project({ [file]: "", "src/deep/file.txt": "" });
    const found = await discoverProjectRoot({
      startDirectory: path.join(root, "src", "deep"),
    });
    expect(await realpathOf(found.path)).toBe(await realpathOf(root));
    expect(found.marker).toBe("package");
  });

  it("still fails with no marker at all", async () => {
    const root = await project({ "notes.txt": "" });
    await expect(
      discoverProjectRoot({ startDirectory: root }),
    ).rejects.toThrow();
  });
});

async function realpathOf(p: string): Promise<string> {
  const { realpath } = await import("node:fs/promises");
  return realpath(p);
}
