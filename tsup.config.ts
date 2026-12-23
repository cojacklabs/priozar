import bundle from "./packages/mcp/content/bundle.json" with { type: "json" };
import { defineConfig } from "tsup";

export default defineConfig({
  // The MCP server is its own file, so other commands do not load its libraries.
  entry: { cli: "src/cli/index.ts", mcp: "src/mcp/serve.ts" },
  define: {
    __PRIOZAR_BUNDLE_HASH__: JSON.stringify(bundle.hash),
  },
  esbuildPlugins: [
    {
      name: "separate-mcp",
      setup(build) {
        build.onResolve({ filter: /mcp\/serve\.js$/ }, () => ({
          path: "./mcp.js",
          external: true,
        }));
      },
    },
  ],
  outDir: "dist",
  format: ["esm"],
  platform: "node",
  target: "node20",
  bundle: true,
  external: ["yaml", "@napi-rs/keyring"],
  clean: true,
  dts: false,
  // One file: the entry module checks whether it was run directly.
  splitting: false,
  minify: false,
  sourcemap: true,
  banner: {
    js: "#!/usr/bin/env node",
  },
});
