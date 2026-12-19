import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { inspectProject } from "../src/profile/inspect.js";
import {
  hasManifestReader,
  readManifestNames,
} from "../src/profile/manifests.js";

const dirs: string[] = [];
afterEach(async () => {
  await Promise.all(
    dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  );
});

describe("dependency manifest readers", () => {
  it.each([
    [
      "requirements.txt",
      "# tools\nrequests[security]>=2 ; python_version < '3.9'\n-r other.txt\nDjango_Rest.Framework==3\ngit+https://x/y.git\n",
      ["requests", "Django_Rest.Framework", "django-rest-framework"],
    ],
    [
      "pyproject.toml",
      '[project]\nname = "x"\ndependencies = [\n  "httpx>=0.2",\n  "Pydantic",\n]\n[project.optional-dependencies]\ndev = ["pytest>=8"]\n[tool.poetry.dependencies]\npython = "^3.11"\nfastapi = "^0.1"\n',
      ["httpx", "Pydantic", "pytest", "fastapi"],
    ],
    [
      "Pipfile",
      '[packages]\nflask = "*"\n[dev-packages]\nblack = "*"\n',
      ["flask", "black"],
    ],
    [
      "go.mod",
      "module x\n\nrequire (\n\tgithub.com/gin-gonic/gin v1.9.0\n\tgolang.org/x/text v0.3.0 // indirect\n)\nrequire github.com/spf13/cobra v1.0.0\n",
      [
        "github.com/gin-gonic/gin",
        "golang.org/x/text",
        "github.com/spf13/cobra",
      ],
    ],
    [
      "Cargo.toml",
      '[package]\nname = "x"\n[dependencies]\nserde = "1"\ntokio = { version = "1" }\n[dev-dependencies]\ncriterion = "0.5"\n',
      ["serde", "tokio", "criterion"],
    ],
    [
      "pubspec.yaml",
      "name: app\ndependencies:\n  flutter:\n    sdk: flutter\n  riverpod: ^2.0.0\ndev_dependencies:\n  mocktail: ^1.0.0\n",
      ["flutter", "riverpod", "mocktail"],
    ],
    [
      "Gemfile",
      "source 'https://rubygems.org'\ngem 'rails', '~> 7'\n  gem \"puma\"\n",
      ["rails", "puma"],
    ],
    [
      "mix.exs",
      'defp deps do\n  [{:phoenix, "~> 1.7"}, {:ecto_sql, "~> 3"}]\nend\n',
      ["phoenix", "ecto_sql"],
    ],
    [
      "pom.xml",
      "<dependencies><dependency><groupId>org.springframework.boot</groupId><artifactId>spring-boot-starter</artifactId></dependency></dependencies>",
      ["spring-boot-starter", "org.springframework.boot:spring-boot-starter"],
    ],
    [
      "build.gradle.kts",
      'dependencies {\n  implementation("com.squareup.retrofit2:retrofit:2.9.0")\n  testImplementation("junit:junit:4.13")\n}\n',
      ["com.squareup.retrofit2:retrofit", "retrofit", "junit:junit", "junit"],
    ],
    [
      "App.csproj",
      '<Project><ItemGroup><PackageReference Include="Newtonsoft.Json" Version="13" /></ItemGroup></Project>',
      ["Newtonsoft.Json"],
    ],
    [
      "Package.swift",
      'let p = Package(dependencies: [.package(url: "https://github.com/apple/swift-argument-parser.git", from: "1.0.0")])',
      ["swift-argument-parser"],
    ],
    [
      "Podfile",
      "target 'App' do\n  pod 'Alamofire', '~> 5'\nend\n",
      ["Alamofire"],
    ],
  ])("reads %s", (file, content, expected) => {
    expect(hasManifestReader(file)).toBe(true);
    expect(readManifestNames(file, content)).toEqual(
      expect.arrayContaining(expected),
    );
  });

  it("declares nothing for a manifest it does not understand", () => {
    expect(readManifestNames("go.mod", "garbage \u0000 ((")).toEqual([]);
    expect(readManifestNames("package.json", "{ not json")).toEqual([]);
  });

  it("has no reader for deno.json", () => {
    expect(hasManifestReader("deno.json")).toBe(false);
  });
});

describe("project inspection outside Git", () => {
  async function project(files: Record<string, string>): Promise<string> {
    const root = await mkdtemp(path.join(os.tmpdir(), "priozar-stack-"));
    dirs.push(root);
    for (const [file, content] of Object.entries(files)) {
      await mkdir(path.dirname(path.join(root, file)), { recursive: true });
      await writeFile(path.join(root, file), content);
    }
    return root;
  }

  it("judges a Python project by its own requirements", async () => {
    const root = await project({ "requirements.txt": "requests\n" });
    const facts = await inspectProject(root);
    expect(facts.dependencies.has("requests")).toBe(true);
    expect(facts.unreadable).toEqual([]);
  });

  it.each(["venv", "target", "Pods", "obj", "site-packages"])(
    "skips manifests inside %s/",
    async (folder) => {
      const root = await project({
        [`${folder}/pkg/requirements.txt`]: "leaked\n",
        "Cargo.toml": "[dependencies]\nserde = '1'\n",
      });
      const facts = await inspectProject(root);
      expect(facts.dependencies.has("leaked")).toBe(false);
      expect(facts.dependencies.has("serde")).toBe(true);
    },
  );

  it("still reports a deno manifest it cannot read", async () => {
    const root = await project({ "deno.json": "{}" });
    expect((await inspectProject(root)).unreadable).toEqual(["deno.json"]);
  });
});
