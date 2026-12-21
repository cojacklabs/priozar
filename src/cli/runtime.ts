import capabilities from "../../packages/mcp/src/capabilities.json" with { type: "json" };
import manifest from "../../package.json" with { type: "json" };
import { EXIT_CODE } from "../core/errors.js";
import type { LogWriter } from "../core/logger.js";
import type { CliMain } from "../mcp/run.js";
import { listInstallations } from "./installations.js";

declare const __PRIOZAR_BUNDLE_HASH__: string;
export const compiledVersion = manifest.version;
const expected = [...capabilities.public, ...capabilities.project];

export function checkNames(names: readonly string[]) {
  const missing = expected.filter((name) => !names.includes(name));
  const extra = names.filter((name) => !expected.includes(name));
  if (missing.length || extra.length || names.length !== expected.length)
    throw new Error(
      "MCP capability mismatch. Missing: " +
        (missing.join(", ") || "none") +
        ". Unexpected: " +
        (extra.join(", ") || "none") +
        ".",
    );
}

export async function runtimeCommand(
  args: readonly string[],
  directory: string,
  installed: string,
  main: CliMain,
  output: LogWriter,
) {
  const [command, ...flags] = args;
  const doctor = command === "doctor";
  const version = command === "mcp" && flags[0] === "--version";
  const verify = doctor ? flags.includes("--mcp") : flags[0] === "--verify";
  if (
    doctor
      ? flags.some((f) => !["--installations", "--mcp"].includes(f)) ||
        new Set(flags).size !== flags.length
      : flags.length > 1 || (flags.length === 1 && !version && !verify)
  ) {
    output.stderr(
      doctor
        ? "Usage: priozar doctor [--installations] [--mcp]"
        : "Usage: priozar mcp [--project <directory>] [--version | --verify]",
    );
    return EXIT_CODE.usage;
  }
  if (doctor && flags.includes("--installations")) {
    output.stdout("Package " + installed + ", compiled CLI " + compiledVersion);
    await listInstallations(output);
    if (installed !== compiledVersion && !verify) {
      output.stderr(
        "[FAIL] Build version mismatch. Rebuild or reinstall Priozar and restart your client.",
      );
      return EXIT_CODE.invalidState;
    }
    if (!verify) return EXIT_CODE.success;
  }
  const recovery =
    "Rebuild this checkout with pnpm build or reinstall @cojacklabs/priozar, then restart the MCP client.";
  let mcp: typeof import("../mcp/serve.js");
  try {
    mcp = await import("../mcp/serve.js");
  } catch {
    output.stderr("[FAIL] Cannot load this CLI's MCP bundle. " + recovery);
    return EXIT_CODE.invalidState;
  }
  const build = mcp.mcpBuild;
  const summary =
    "Package " +
    installed +
    ", compiled CLI " +
    compiledVersion +
    ", compiled MCP " +
    (build?.version ?? "unknown");
  try {
    if (
      !build ||
      build.version !== compiledVersion ||
      installed !== compiledVersion
    )
      throw new Error("Build version mismatch.");
    if (
      typeof __PRIOZAR_BUNDLE_HASH__ !== "undefined" &&
      build.bundleHash !== __PRIOZAR_BUNDLE_HASH__
    )
      throw new Error("MCP content hash mismatch.");
    checkNames(mcp.registeredNames(directory, main));
    if (verify) {
      const { advertised, discovered } = await mcp.inspectServer(
        directory,
        main,
      );
      checkNames(advertised);
      checkNames(discovered);
      output.stdout("[PASS] " + summary + ".");
      output.stdout(
        "[PASS] Local MCP discovery: " +
          discovered.length +
          " tools. Content hash: " +
          build.bundleHash,
      );
      output.stdout(
        "Checked this executable only. Compare priozar_about in your client after restarting.",
      );
    }
  } catch (e) {
    output.stderr(
      "[FAIL] " +
        summary +
        ". " +
        (e instanceof Error ? e.message : "MCP verification failed.") +
        " " +
        recovery,
    );
    return EXIT_CODE.invalidState;
  }
  if (verify) return EXIT_CODE.success;
  if (version) {
    output.stdout("Priozar MCP " + build.version);
    return EXIT_CODE.success;
  }
  if (doctor) return undefined;
  return mcp.serveMcp({ args: [], output, projectDirectory: directory, main });
}
