// Compiles the built CLI into one executable. Run with Bun after `npm run build`:
//   bun scripts/build_standalone.mjs [bun-target] [output-file]
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const [target, outfile = "dist-standalone/priozar"] = process.argv.slice(2);
const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

const result = await Bun.build({
  entrypoints: [`${root}bin/priozar.js`],
  compile: { outfile, ...(target ? { target } : {}) },
  define: {
    __PRIOZAR_VERSION__: JSON.stringify(
      JSON.parse(await read("package.json")).version,
    ),
    __PRIOZAR_CHANGELOG__: JSON.stringify(await read("CHANGELOG.md")),
  },
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
console.log(`Built ${outfile}`);
