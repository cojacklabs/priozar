// Serves one executable as a release would, then runs the install script for
// this system against it: once with a correct checksum, once with a wrong one.
//   node scripts/verify_install.mjs <executable>
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const windows = process.platform === "win32";
const binary = readFileSync(
  path.resolve(process.argv[2] ?? "dist-standalone/priozar"),
);
const name = windows
  ? "priozar-windows-x64.exe"
  : `priozar-${process.platform}-${process.arch}`;
let checksum = createHash("sha256").update(binary).digest("hex");

const server = createServer((request, response) => {
  if (request.url === "/SHA256SUMS")
    return response.end(`${checksum}  ${name}\n`);
  if (request.url === `/${name}`) return response.end(binary);
  response.statusCode = 404;
  response.end();
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

const script = fileURLToPath(
  new URL(windows ? "install.ps1" : "install.sh", import.meta.url),
);
const root = mkdtempSync(path.join(tmpdir(), "priozar-install-"));
// A PowerShell 7 parent's module path stops Windows PowerShell finding its own.
const inherited = Object.fromEntries(
  Object.entries(process.env).filter(
    ([key]) => key.toLowerCase() !== "psmodulepath",
  ),
);
const install = (dir) =>
  promisify(execFile)(
    windows ? "powershell" : "sh",
    windows
      ? ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script]
      : [script],
    {
      env: {
        ...inherited,
        NO_PROXY: "127.0.0.1",
        no_proxy: "127.0.0.1",
        PRIOZAR_DOWNLOAD_BASE: `http://127.0.0.1:${server.address().port}`,
        PRIOZAR_INSTALL_DIR: dir,
      },
      timeout: 120_000,
    },
  );
const installed = (dir) => path.join(dir, windows ? "priozar.exe" : "priozar");

try {
  const good = path.join(root, "good");
  const { stdout } = await install(good);
  assert.match(stdout, /Installed /);
  assert.ok(readFileSync(installed(good)).equals(binary));

  checksum = "0".repeat(64);
  const bad = path.join(root, "bad");
  await assert.rejects(install(bad), (error) =>
    /checksum mismatch/.test(error.stderr + error.stdout),
  );
  assert.ok(!existsSync(installed(bad)));
  console.log(`Install script verified for ${name}.`);
} finally {
  server.close();
  rmSync(root, { recursive: true, force: true });
}
