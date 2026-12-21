import { CLIENTS } from "../data/clients.js";
import { REPO_URL, SITE_URL, VERSION } from "../data/site.js";
import { ALL_DOCS, guidePath } from "./docs.js";

/** Search engines, and the crawlers that feed AI search and assistants. */
export const CRAWLERS = [
  "Googlebot",
  "Bingbot",
  "DuckDuckBot",
  "Applebot",
  "PerplexityBot",
  "Perplexity-User",
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Google-Extended",
  "Applebot-Extended",
] as const;

/** The public pages, as paths. The 404 page is left out on purpose. */
export function publicPaths(): string[] {
  return [
    "/",
    "/agents",
    "/connect",
    ...CLIENTS.map((client) => `/connect/${client.id}`),
    ...ALL_DOCS.map((doc) => guidePath(doc.slug)),
    "/changelog",
    "/upgrade",
    "/privacy",
  ];
}

/** The one address a page answers to. */
export function canonicalUrl(pathname: string): string {
  const path = pathname.replace(/\.html$/, "").replace(/\/index$/, "/");
  return path === "/" || path === "" ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

export const SITEMAP_URL = `${SITE_URL}/sitemap.xml`;

export function robotsText(): string {
  const groups = ["*", ...CRAWLERS].map(
    (agent) => `User-agent: ${agent}\nAllow: /`,
  );
  return [...groups, `Sitemap: ${SITEMAP_URL}`, ""].join("\n\n");
}

export function sitemapXml(): string {
  const urls = publicPaths().map(
    (path) => `  <url><loc>${canonicalUrl(path)}</loc></url>`,
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
}

/** What the home page tells search engines about Priozar. Only what is built. */
export function homeStructuredData(description: string): object {
  const publisher = { "@id": `${SITE_URL}/#publisher` };
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_URL}/#publisher`,
        name: "CoJack Labs",
        url: REPO_URL.replace(/\/[^/]+$/, ""),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Priozar",
        url: `${SITE_URL}/`,
        publisher,
      },
      {
        "@type": "SoftwareApplication",
        "@id": `${SITE_URL}/#software`,
        name: "Priozar",
        url: `${SITE_URL}/`,
        description,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        softwareVersion: VERSION,
        license: "https://opensource.org/licenses/MIT",
        codeRepository: REPO_URL,
        downloadUrl: "https://www.npmjs.com/package/@cojacklabs/priozar",
        publisher,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
    ],
  };
}
