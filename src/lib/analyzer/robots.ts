/**
 * A minimal, pure `robots.txt` parser covering the subset of the spec that
 * matters for a single-page check: `Sitemap:` directives (not tied to any
 * group) and `Allow`/`Disallow` rules for the `*` user-agent group, with
 * `*`/`$` wildcard support and Google's "longest match wins, ties go to
 * Allow" precedence.
 *
 * Reference: https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt
 */

export interface ParsedRobotsTxt {
  /** `Sitemap:` directive values found anywhere in the file, deduplicated. */
  sitemaps: string[];
  /** Whether the given path is disallowed for the `*` user-agent group. */
  isDisallowed: boolean;
  /** The literal `Allow`/`Disallow` pattern that decided the outcome, if any. */
  disallowedBy: string | null;
}

interface Rule {
  type: "allow" | "disallow";
  pattern: string;
  regex: RegExp;
}

/** Converts a robots.txt path pattern (`*` wildcard, optional trailing `$`) to a RegExp. */
function patternToRegex(pattern: string): RegExp {
  const endsWithDollar = pattern.endsWith("$");
  const body = endsWithDollar ? pattern.slice(0, -1) : pattern;
  const escaped = body.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${escaped}${endsWithDollar ? "$" : ""}`);
}

/**
 * Parses robots.txt content and evaluates whether `pathWithQuery` is
 * disallowed for generic crawlers (`User-agent: *`).
 *
 * @param text The raw robots.txt content.
 * @param pathWithQuery The path (+ query string) of the page being checked.
 */
export function parseRobotsTxt(text: string, pathWithQuery: string): ParsedRobotsTxt {
  const sitemaps = new Set<string>();
  const groups: Array<{ agents: string[]; rules: Rule[] }> = [];
  let currentGroup: { agents: string[]; rules: Rule[] } | null = null;
  let groupIsOpenForNewAgents = true;

  for (const rawLine of text.split(/\r\n|\r|\n/)) {
    const line = rawLine.replace(/#.*/, "").trim();
    if (!line) continue;

    const colonIndex = line.indexOf(":");
    if (colonIndex === -1) continue;

    const field = line.slice(0, colonIndex).trim().toLowerCase();
    const value = line.slice(colonIndex + 1).trim();

    if (field === "sitemap") {
      if (value) sitemaps.add(value);
      continue;
    }

    if (field === "user-agent") {
      if (!currentGroup || !groupIsOpenForNewAgents) {
        currentGroup = { agents: [], rules: [] };
        groups.push(currentGroup);
        groupIsOpenForNewAgents = true;
      }
      currentGroup.agents.push(value.toLowerCase());
      continue;
    }

    if (field === "allow" || field === "disallow") {
      groupIsOpenForNewAgents = false;
      if (!currentGroup || !value) continue; // no group yet, or "Disallow:" (empty = allow all)
      currentGroup.rules.push({ type: field, pattern: value, regex: patternToRegex(value) });
      continue;
    }
    // Other fields (Crawl-delay, Host, etc.) are not relevant here.
  }

  let best: Rule | null = null;
  for (const group of groups) {
    if (!group.agents.includes("*")) continue;
    for (const rule of group.rules) {
      if (!rule.regex.test(pathWithQuery)) continue;
      const isMoreSpecific = !best || rule.pattern.length > best.pattern.length;
      const isTieWonByAllow =
        best && rule.pattern.length === best.pattern.length && rule.type === "allow";
      if (isMoreSpecific || isTieWonByAllow) {
        best = rule;
      }
    }
  }

  return {
    sitemaps: Array.from(sitemaps),
    isDisallowed: best?.type === "disallow",
    disallowedBy: best?.type === "disallow" ? best.pattern : null,
  };
}
