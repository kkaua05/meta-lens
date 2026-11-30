import { describe, expect, it } from "vitest";
import { parseRobotsTxt } from "./robots";

describe("parseRobotsTxt", () => {
  it("allows everything when the file is empty", () => {
    const result = parseRobotsTxt("", "/qualquer-coisa");
    expect(result.isDisallowed).toBe(false);
    expect(result.sitemaps).toEqual([]);
  });

  it("extracts Sitemap directives regardless of position/group", () => {
    const text = `
User-agent: *
Disallow: /admin

Sitemap: https://example.com/sitemap.xml
Sitemap: https://example.com/sitemap-news.xml
`;
    const result = parseRobotsTxt(text, "/");
    expect(result.sitemaps).toEqual([
      "https://example.com/sitemap.xml",
      "https://example.com/sitemap-news.xml",
    ]);
  });

  it("deduplicates repeated Sitemap directives", () => {
    const text = `Sitemap: https://example.com/sitemap.xml\nSitemap: https://example.com/sitemap.xml`;
    expect(parseRobotsTxt(text, "/").sitemaps).toEqual(["https://example.com/sitemap.xml"]);
  });

  it("disallows a path matching a Disallow rule under User-agent: *", () => {
    const text = `User-agent: *\nDisallow: /admin`;
    const result = parseRobotsTxt(text, "/admin/settings");
    expect(result.isDisallowed).toBe(true);
    expect(result.disallowedBy).toBe("/admin");
  });

  it("allows a path that doesn't match any Disallow rule", () => {
    const text = `User-agent: *\nDisallow: /admin`;
    expect(parseRobotsTxt(text, "/blog/post").isDisallowed).toBe(false);
  });

  it("ignores rules scoped to a different, non-wildcard user-agent", () => {
    const text = `User-agent: Googlebot\nDisallow: /blog`;
    expect(parseRobotsTxt(text, "/blog/post").isDisallowed).toBe(false);
  });

  it("treats an empty Disallow value as allow-all", () => {
    const text = `User-agent: *\nDisallow:`;
    expect(parseRobotsTxt(text, "/anything").isDisallowed).toBe(false);
  });

  it("supports the * wildcard in patterns", () => {
    const text = `User-agent: *\nDisallow: /private/*/edit`;
    expect(parseRobotsTxt(text, "/private/42/edit").isDisallowed).toBe(true);
    expect(parseRobotsTxt(text, "/private/42/view").isDisallowed).toBe(false);
  });

  it("supports the $ end-of-path anchor", () => {
    const text = `User-agent: *\nDisallow: /file$`;
    expect(parseRobotsTxt(text, "/file").isDisallowed).toBe(true);
    expect(parseRobotsTxt(text, "/file.html").isDisallowed).toBe(false);
  });

  it("resolves conflicts by the longest (most specific) rule", () => {
    const text = `User-agent: *\nDisallow: /\nAllow: /public`;
    expect(parseRobotsTxt(text, "/public/page").isDisallowed).toBe(false);
    expect(parseRobotsTxt(text, "/private").isDisallowed).toBe(true);
  });

  it("breaks ties between equally specific Allow and Disallow in favor of Allow", () => {
    const text = `User-agent: *\nDisallow: /page\nAllow: /page`;
    expect(parseRobotsTxt(text, "/page").isDisallowed).toBe(false);
  });

  it("starts a new group on a User-agent line that follows a rule line", () => {
    const text = `User-agent: Googlebot\nDisallow: /a\nUser-agent: *\nDisallow: /b`;
    // "/a" is only disallowed for Googlebot, not for the wildcard group.
    expect(parseRobotsTxt(text, "/a").isDisallowed).toBe(false);
    expect(parseRobotsTxt(text, "/b").isDisallowed).toBe(true);
  });

  it("groups multiple consecutive User-agent lines under the same rules", () => {
    const text = `User-agent: Googlebot\nUser-agent: *\nDisallow: /shared`;
    expect(parseRobotsTxt(text, "/shared").isDisallowed).toBe(true);
  });

  it("ignores comments", () => {
    const text = `# this is a comment\nUser-agent: * # inline comment\nDisallow: /secret # also a comment`;
    expect(parseRobotsTxt(text, "/secret").isDisallowed).toBe(true);
  });
});
