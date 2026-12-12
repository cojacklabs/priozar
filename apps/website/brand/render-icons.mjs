// Cuts the large tile out of the supplied artwork and writes the site icons.
// The rounded mask sits just inside the outline, which removes the green
// fringe around it. Run with: node apps/website/brand/render-icons.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const here = import.meta.dirname;
const out = path.join(here, "../public");
const profile = mkdtempSync(path.join(tmpdir(), "icons-"));
const chrome = spawn(
  process.env.CHROME ??
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`],
);
const port = await new Promise((resolve) =>
  chrome.stderr.on("data", (data) => {
    const match = /ws:\/\/127\.0\.0\.1:(\d+)/.exec(String(data));
    if (match) resolve(match[1]);
  }),
);
const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const socket = new WebSocket(
  targets.find((t) => t.type === "page").webSocketDebuggerUrl,
);
await new Promise((resolve) => (socket.onopen = resolve));
const source = readFileSync(path.join(here, "logo-source.png"));

// Tile bounds in the source, and the corner radius of its outline.
const tile = { x: 187, y: 144, width: 697, height: 709, radius: 158 };
const draw = `async (size, background) => {
  const image = new Image();
  image.src = "data:image/png;base64,${source.toString("base64")}";
  await image.decode();
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext("2d");
  context.imageSmoothingQuality = "high";
  if (background) { context.fillStyle = background; context.fillRect(0, 0, size, size); }
  const t = ${JSON.stringify(tile)};
  const scale = size / Math.max(t.width, t.height);
  const width = t.width * scale, height = t.height * scale;
  const x = (size - width) / 2, y = (size - height) / 2;
  context.beginPath();
  context.roundRect(x, y, width, height, t.radius * scale);
  context.clip();
  context.drawImage(image, t.x, t.y, t.width, t.height, x, y, width, height);
  const bytes = new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}`;

let id = 0;
const render = (size, background = null) =>
  new Promise((resolve) => {
    socket.onmessage = (event) =>
      resolve(
        Buffer.from(JSON.parse(event.data).result.result.value, "base64"),
      );
    socket.send(
      JSON.stringify({
        id: ++id,
        method: "Runtime.evaluate",
        params: {
          expression: `(${draw})(${size}, ${JSON.stringify(background)})`,
          awaitPromise: true,
          returnByValue: true,
        },
      }),
    );
  });

writeFileSync(path.join(out, "logo.png"), await render(512));
writeFileSync(path.join(out, "favicon.png"), await render(48));
writeFileSync(
  path.join(out, "apple-touch-icon.png"),
  await render(180, "#0b0f0e"),
);
// An .ico file may simply wrap a PNG.
const png = await render(32);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(22, 18);
writeFileSync(path.join(out, "favicon.ico"), Buffer.concat([header, png]));

const closed = new Promise((resolve) => chrome.on("close", resolve));
chrome.kill();
await closed;
rmSync(profile, { recursive: true, force: true });
