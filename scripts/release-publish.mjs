#!/usr/bin/env node
// Publishes the five Priozar packages from packed .tgz files, in dependency
// order, and only the exact files the release checks built.
//
//   node scripts/release-publish.mjs <dir> <tag> [--print | --dry-run]
//
//   --print    check the files and list the commands; run nothing
//   --dry-run  also run `npm publish --dry-run` for each file
//   (neither)  publish. A version that is already on npm is skipped, so a
//              failed run can be started again.
//
// Credentials: none are read here. In CI, npm trusted publishing signs the
// publish with the workflow's own identity.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

// The order matters: each package needs the ones above it on npm first.
export const PACKAGES = [
  { name: "@cojacklabs/priozar-protocol", file: "cojacklabs-priozar-protocol" },
  { name: "@cojacklabs/priozar-core", file: "cojacklabs-priozar-core" },
  { name: "@cojacklabs/priozar-sdk", file: "cojacklabs-priozar-sdk" },
  { name: "@cojacklabs/priozar", file: "cojacklabs-priozar" },
  { name: "@cojacklabs/priozar-mcp", file: "cojacklabs-priozar-mcp" },
];

export function versionFromTag(tag) {
  const match =
    /^v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:alpha|beta|rc)\.[1-9]\d*)?)$/.exec(
      tag,
    );
  if (!match)
    throw new Error(`"${tag}" is not a release tag like v0.2.1 or v0.3.0-beta.1`);
  return match[1];
}

// A pre-release goes under its own npm tag, so `npm install` keeps giving the
// stable release.
const distTag = (version) => version.split("-")[1]?.split(".")[0];

function manifestInside(tarball) {
  const text = execFileSync("tar", ["-xzOf", tarball, "package/package.json"], {
    encoding: "utf8",
  });
  return JSON.parse(text);
}

/** The files to publish, in order, after checking each one is the right package and version. */
export function plan(dir, tag) {
  const version = versionFromTag(tag);
  return PACKAGES.map((pkg) => {
    const tarball = path.join(dir, `${pkg.file}-${version}.tgz`);
    if (!existsSync(tarball)) throw new Error(`Missing ${tarball}`);
    const manifest = manifestInside(tarball);
    if (manifest.name !== pkg.name || manifest.version !== version)
      throw new Error(
        `${tarball} holds ${manifest.name}@${manifest.version}, expected ${pkg.name}@${version}`,
      );
    return { ...pkg, version, tarball };
  });
}

function onNpm({ name, version }) {
  try {
    execFileSync("npm", ["view", `${name}@${version}`, "version"], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    return true;
  } catch {
    return false;
  }
}

function main(argv) {
  const [dir, tag, mode] = argv;
  if (!dir || !tag)
    throw new Error(
      "Usage: release-publish.mjs <dir> <tag> [--print | --dry-run]",
    );
  const steps = plan(dir, tag);
  for (const step of steps) {
    const args = ["publish", step.tarball, "--access", "public"];
    const channel = distTag(step.version);
    if (channel) args.push("--tag", channel);
    if (mode === "--print") {
      console.log(`npm ${args.join(" ")}   # ${step.name}@${step.version}`);
    } else if (mode === "--dry-run") {
      console.log(`Dry run: ${step.name}@${step.version}`);
      execFileSync("npm", [...args, "--dry-run"], { stdio: "inherit" });
    } else if (onNpm(step)) {
      console.log(`Skipping ${step.name}@${step.version}: already on npm`);
    } else {
      console.log(`Publishing ${step.name}@${step.version}`);
      execFileSync("npm", args, { stdio: "inherit" });
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
