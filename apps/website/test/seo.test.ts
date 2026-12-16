import { describe, expect, it } from "vitest";
import { distFiles, file, page } from "./dist.js";

const SITE = "https://priozar.sh";
const routes = (): string[] =>
  distFiles()
    .filter((name) => name.endsWith(".html") && name !== "404.html")
    .map((name) =>
      name === "index.html" ? "/" : `/${name.replace(/\.html$/, "")}`,
    );

const meta = (route: string, selector: string) =>
  page(route).querySelector(selector)?.getAttribute("content");

describe("robots.txt", () => {
  const robots = () => file("robots.txt");

  it("lets search engines and AI search crawlers in and points at the sitemap", () => {
    const text = robots();
    for (const agent of [
      "*",
      "Googlebot",
      "Bingbot",
      "DuckDuckBot",
      "PerplexityBot",
      "OAI-SearchBot",
      "GPTBot",
      "ClaudeBot",
      "Google-Extended",
    ])
      expect(text).toMatch(
        new RegExp(`User-agent: ${agent.replace("*", "\\*")}\\nAllow: /`),
      );
    expect(text).not.toMatch(/^Disallow: \/\s*$/m);
    expect(text).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });
});

describe("sitemap.xml", () => {
  it("lists every public page once, and not the 404 page", () => {
    const urls = [...file("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (match) => match[1],
    );
    const expected = routes().map((route) =>
      route === "/" ? `${SITE}/` : `${SITE}${route}`,
    );
    expect([...urls].sort()).toEqual([...expected].sort());
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.join()).not.toContain("404");
  });
});

describe("every public page", () => {
  it("names its own canonical address", () => {
    for (const route of routes()) {
      const expected = route === "/" ? `${SITE}/` : `${SITE}${route}`;
      expect(
        page(route)
          .querySelector('link[rel="canonical"]')
          ?.getAttribute("href"),
        route,
      ).toBe(expected);
    }
  });

  it("has link-preview tags that match its title and description", () => {
    for (const route of routes()) {
      const doc = page(route);
      expect(meta(route, 'meta[property="og:title"]'), route).toBe(
        doc.querySelector("title")!.text,
      );
      expect(meta(route, 'meta[property="og:description"]'), route).toBe(
        meta(route, 'meta[name="description"]'),
      );
      expect(meta(route, 'meta[property="og:type"]'), route).toBe("website");
      expect(meta(route, 'meta[property="og:site_name"]'), route).toBe(
        "Priozar",
      );
      expect(meta(route, 'meta[property="og:url"]'), route).toBe(
        doc.querySelector('link[rel="canonical"]')!.getAttribute("href"),
      );
      expect(meta(route, 'meta[property="og:image"]'), route).toBe(
        `${SITE}/logo.png`,
      );
      expect(meta(route, 'meta[name="twitter:card"]'), route).toBe("summary");
    }
  });

  it("can be indexed", () => {
    for (const route of routes())
      expect(meta(route, 'meta[name="robots"]'), route).toBeUndefined();
  });

  it("has a description of its own", () => {
    const seen = new Set<string>();
    for (const route of routes()) {
      const description = meta(route, 'meta[name="description"]')!;
      expect(description.length, route).toBeGreaterThan(40);
      expect(seen.has(description), route).toBe(false);
      seen.add(description);
    }
  });
});

describe("docs pages", () => {
  it("describe what each page covers, not just its name", () => {
    for (const route of ["/docs/quickstart", "/docs/cli", "/docs/agent-setup"])
      expect(meta(route, 'meta[name="description"]'), route).not.toMatch(
        /^Priozar [a-z ]+\.$/,
      );
  });
});

describe("404 page", () => {
  it("asks search engines to leave it out", () => {
    expect(
      page("/404")
        .querySelector('meta[name="robots"]')
        ?.getAttribute("content"),
    ).toBe("noindex");
    expect(page("/404").querySelector('link[rel="canonical"]')).toBeNull();
  });
});

describe("structured data", () => {
  const blocks = (route: string) =>
    page(route)
      .querySelectorAll('script[type="application/ld+json"]')
      .map((node) => JSON.parse(node.text) as Record<string, unknown>);

  it("describes the software, its publisher and the site on the home page", () => {
    const graph = blocks("/").flatMap(
      (block) => (block["@graph"] as Record<string, unknown>[]) ?? [block],
    );
    const types = graph.map((node) => node["@type"]);
    expect(types).toEqual(
      expect.arrayContaining([
        "SoftwareApplication",
        "Organization",
        "WebSite",
      ]),
    );
    const app = graph.find((node) => node["@type"] === "SoftwareApplication")!;
    expect(app["name"]).toBe("Priozar");
    expect(app["applicationCategory"]).toBe("DeveloperApplication");
    expect(app["url"]).toBe(`${SITE}/`);
    expect(app["license"]).toBe("https://opensource.org/licenses/MIT");
  });

  it("is only on the home page", () => {
    for (const route of routes().filter((route) => route !== "/"))
      expect(blocks(route), route).toEqual([]);
  });
});

describe("llms.txt", () => {
  it("opens with a summary of what Priozar is, in the site's current wording", () => {
    const text = file("llms.txt");
    expect(text).toMatch(/^# Priozar\n/);
    expect(text).toContain("> Project memory for coding agents");
    expect(text).toContain(`${SITE}/sitemap.xml`);
  });
});
