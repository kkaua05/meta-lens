import * as cheerio from "cheerio";
import { describe, expect, it } from "vitest";
import { parseStructuredData } from "./structured-data";

function load(html: string) {
  return cheerio.load(html);
}

describe("parseStructuredData", () => {
  it("returns zero counts when there is no JSON-LD", () => {
    const result = parseStructuredData(load("<html><body>no json-ld here</body></html>"));
    expect(result).toEqual({ count: 0, validCount: 0, invalidCount: 0, types: [] });
  });

  it("extracts a single @type from one block", () => {
    const html = `<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Tênis"}</script>`;
    const result = parseStructuredData(load(html));
    expect(result.count).toBe(1);
    expect(result.validCount).toBe(1);
    expect(result.invalidCount).toBe(0);
    expect(result.types).toEqual(["Product"]);
  });

  it("deduplicates and sorts types across multiple blocks", () => {
    const html = `
      <script type="application/ld+json">{"@type":"Organization"}</script>
      <script type="application/ld+json">{"@type":"Product"}</script>
      <script type="application/ld+json">{"@type":"Product"}</script>
    `;
    const result = parseStructuredData(load(html));
    expect(result.count).toBe(3);
    expect(result.validCount).toBe(3);
    expect(result.types).toEqual(["Organization", "Product"]);
  });

  it("extracts types from an array of entities", () => {
    const html = `<script type="application/ld+json">[{"@type":"Product"},{"@type":"Review"}]</script>`;
    const result = parseStructuredData(load(html));
    expect(result.types).toEqual(["Product", "Review"]);
  });

  it("extracts types from a @graph wrapper", () => {
    const html = `<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite"},{"@type":"BreadcrumbList"}]}</script>`;
    const result = parseStructuredData(load(html));
    expect(result.types).toEqual(["BreadcrumbList", "WebSite"]);
  });

  it("handles a @type that is itself an array (multiple inheritance)", () => {
    const html = `<script type="application/ld+json">{"@type":["Product","Vehicle"]}</script>`;
    const result = parseStructuredData(load(html));
    expect(result.types).toEqual(["Product", "Vehicle"]);
  });

  it("counts invalid JSON without throwing", () => {
    const html = `<script type="application/ld+json">{ this is not valid json </script>`;
    const result = parseStructuredData(load(html));
    expect(result.count).toBe(1);
    expect(result.validCount).toBe(0);
    expect(result.invalidCount).toBe(1);
    expect(result.types).toEqual([]);
  });

  it("counts an empty script block as invalid", () => {
    const html = `<script type="application/ld+json"></script>`;
    const result = parseStructuredData(load(html));
    expect(result.invalidCount).toBe(1);
  });

  it("tolerates a block with no @type (e.g. only @context)", () => {
    const html = `<script type="application/ld+json">{"@context":"https://schema.org"}</script>`;
    const result = parseStructuredData(load(html));
    expect(result.count).toBe(1);
    expect(result.validCount).toBe(1);
    expect(result.types).toEqual([]);
  });

  it("mixes valid and invalid blocks correctly", () => {
    const html = `
      <script type="application/ld+json">{"@type":"Article"}</script>
      <script type="application/ld+json">not json</script>
    `;
    const result = parseStructuredData(load(html));
    expect(result.count).toBe(2);
    expect(result.validCount).toBe(1);
    expect(result.invalidCount).toBe(1);
    expect(result.types).toEqual(["Article"]);
  });
});
