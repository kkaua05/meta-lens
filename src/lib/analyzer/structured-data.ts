import * as cheerio from "cheerio";
import type { StructuredDataAnalysis } from "@/types/analysis";

/**
 * Parses every `<script type="application/ld+json">` block on the page,
 * validating the JSON and extracting the declared schema.org `@type`(s).
 *
 * Supports the common real-world shapes: a single object, an array of
 * objects, and a `@graph` wrapper (used by many SEO plugins to bundle
 * multiple entities in one script tag).
 */
export function parseStructuredData($: cheerio.CheerioAPI): StructuredDataAnalysis {
  const scripts = $('script[type="application/ld+json"]');
  const types = new Set<string>();
  let validCount = 0;
  let invalidCount = 0;

  scripts.each((_, el) => {
    const raw = $(el).text().trim();
    if (!raw) {
      invalidCount += 1;
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      invalidCount += 1;
      return;
    }

    validCount += 1;
    for (const type of extractTypes(parsed)) {
      types.add(type);
    }
  });

  return {
    count: scripts.length,
    validCount,
    invalidCount,
    types: Array.from(types).sort(),
  };
}

/** Recursively collects `@type` values from a parsed JSON-LD document. */
function extractTypes(node: unknown, depth = 0): string[] {
  if (depth > 3 || node === null || typeof node !== "object") return [];

  if (Array.isArray(node)) {
    return node.flatMap((item) => extractTypes(item, depth + 1));
  }

  const record = node as Record<string, unknown>;
  const collected: string[] = [];

  const type = record["@type"];
  if (typeof type === "string") {
    collected.push(type);
  } else if (Array.isArray(type)) {
    collected.push(...type.filter((t): t is string => typeof t === "string"));
  }

  // "@graph" bundles multiple entities under one script tag.
  const graph = record["@graph"];
  if (Array.isArray(graph)) {
    collected.push(...graph.flatMap((item) => extractTypes(item, depth + 1)));
  }

  return collected;
}
