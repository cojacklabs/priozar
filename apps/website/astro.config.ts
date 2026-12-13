import { defineConfig } from "astro/config";
import { SITE_URL } from "./src/data/site.ts";

export default defineConfig({
  site: SITE_URL,
  output: "static",
  trailingSlash: "never",
  // Clean URLs: /connect/claude is served from connect/claude.html.
  build: { format: "file", inlineStylesheets: "never" },
  // Nothing inline, so the content security policy can allow 'self' only.
  vite: { build: { assetsInlineLimit: 0 } },
});
