import * as cheerio from "cheerio";
import type { LinkAnalysis } from "@/types/analysis";

/** Maximum number of links sampled for the opt-in deep broken-link check. */
const MAX_SAMPLED_LINKS = 25;

/**
 * Parses anchor elements and classifies them as internal/external.
 */
export function parseLinks(
  $: cheerio.CheerioAPI,
  finalUrl: string,
): LinkAnalysis {
  const links = $("a[href]");
  const totalLinks = links.length;

  let internalLinks = 0;
  let externalLinks = 0;
  let nofollowLinks = 0;
  let noopenerLinks = 0;
  let targetBlankLinks = 0;
  let brokenLinks = 0;

  const sampledInternal: string[] = [];
  const sampledExternal: string[] = [];
  const seen = new Set<string>();

  let baseHost: string;
  try {
    baseHost = new URL(finalUrl).hostname.toLowerCase();
  } catch {
    baseHost = "";
  }

  links.each((_, el) => {
    const a = $(el);
    const href = a.attr("href")?.trim() ?? "";

    // Empty and fragment-only hrefs are placeholders, not broken links.
    if (href === "" || href === "#") {
      return;
    }

    const rel = (a.attr("rel") ?? "").toLowerCase().split(/\s+/);
    if (rel.includes("nofollow")) nofollowLinks += 1;
    if (rel.includes("noopener")) noopenerLinks += 1;

    if (a.attr("target") === "_blank") targetBlankLinks += 1;

    try {
      const resolved = new URL(href, finalUrl);
      const isInternal = resolved.hostname.toLowerCase() === baseHost;
      if (isInternal) {
        internalLinks += 1;
      } else {
        externalLinks += 1;
      }

      // Only http(s) links are checkable (mailto:/tel:/javascript: etc. excluded).
      const absolute = resolved.toString();
      if (
        (resolved.protocol === "http:" || resolved.protocol === "https:") &&
        !seen.has(absolute)
      ) {
        seen.add(absolute);
        (isInternal ? sampledInternal : sampledExternal).push(absolute);
      }
    } catch {
      brokenLinks += 1;
    }
  });

  // Prioritize internal links (more actionable for the site owner) before
  // filling the remaining sample budget with external ones.
  const sampledLinks = [...sampledInternal, ...sampledExternal].slice(0, MAX_SAMPLED_LINKS);

  return {
    totalLinks,
    internalLinks,
    externalLinks,
    nofollowLinks,
    noopenerLinks,
    targetBlankLinks,
    brokenLinks,
    sampledLinks,
  };
}