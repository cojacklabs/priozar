import { constants } from "node:fs";
import { access, realpath, stat, readFile } from "node:fs/promises";
import path from "node:path";
import { isStandalone } from "../core/install.js";
import type { LogWriter } from "../core/logger.js";

// Never run a program found on PATH. Only claim versions for identifiable installations.
async function versionFor(target: string) {
  if (isStandalone() && target === (await realpath(process.execPath)))
    return __PRIOZAR_VERSION__;
  const dir = path.dirname(target);
  for (const file of [
    path.resolve(dir, "../package.json"),
    path.join(dir, "node_modules/@cojacklabs/priozar/package.json"),
  ]) {
    try {
      const info = await stat(file);
      if (!info.isFile() || info.size > 256000) continue;
      const pkg = JSON.parse(await readFile(file, "utf8"));
      if (
        pkg.name === "@cojacklabs/priozar" &&
        typeof pkg.version === "string" &&
        typeof pkg.bin?.priozar === "string" &&
        (await realpath(path.resolve(path.dirname(file), pkg.bin.priozar))) ===
          target
      )
        return pkg.version;
    } catch {
      /* A wrapper may have no attributable manifest. */
    }
  }
  return undefined;
}

export async function listInstallations(
  output: LogWriter,
  search = process.env.PATH ?? "",
) {
  const names =
    process.platform === "win32"
      ? ["priozar.exe", "priozar.cmd", "priozar.bat", "priozar.ps1", "priozar"]
      : ["priozar"];
  const seen = new Set<string>();
  output.stdout(
    isStandalone()
      ? "Current standalone executable: " + JSON.stringify(process.execPath)
      : "Current CLI module: " + JSON.stringify(import.meta.url),
  );
  for (const dir of search.split(path.delimiter)) {
    if (!dir) continue;
    for (const name of names) {
      const candidate = path.resolve(dir, name);
      try {
        const target = await realpath(candidate);
        if (seen.has(target) || !(await stat(target)).isFile()) continue;
        await access(target, constants.X_OK);
        const version = await versionFor(target);
        seen.add(target);
        output.stdout(
          "PATH " +
            seen.size +
            ": " +
            JSON.stringify(candidate) +
            (target !== candidate ? " -> " + JSON.stringify(target) : "") +
            " (manifest " +
            JSON.stringify(version ?? "unknown") +
            ")",
        );
      } catch {
        /* Ignore inaccessible PATH entries. */
      }
    }
  }
  if (!seen.size) output.stdout("[WARN] No priozar launcher found on PATH.");
  if (seen.size > 1)
    output.stdout(
      "[WARN] Multiple launchers found. Pin the intended absolute path in your client, then restart it.",
    );
  output.stdout(
    "PATH candidates only. Check the connected client's priozar_about separately.",
  );
}
