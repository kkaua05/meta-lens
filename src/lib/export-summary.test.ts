import { describe, expect, it } from "vitest";
import { generateMarkdownSummary } from "./export-summary";
import type { WebsiteAnalysis } from "@/types/analysis";

function makeResult(overrides: Partial<WebsiteAnalysis> = {}): WebsiteAnalysis {
  return {
    request: {
      originalUrl: "example.com",
      normalizedUrl: "https://example.com/",
      finalUrl: "https://example.com/",
      analyzedAt: "2026-01-01T12:00:00.000Z",
    },
    metadata: {
      title: "Exemplo",
      description: "Uma descrição.",
      canonical: "https://example.com/",
      language: "pt-BR",
      viewport: "width=device-width",
      robots: "index, follow",
      keywords: "",
      author: "",
      generator: "",
      charset: "utf-8",
      hasFavicon: true,
      faviconUrl: "https://example.com/favicon.ico",
    },
    seo: {
      hasTitle: true,
      titleLength: 7,
      hasDescription: true,
      descriptionLength: 15,
      hasCanonical: true,
      isHttps: true,
      hasLanguage: true,
      hasViewport: true,
      hasFavicon: true,
      hasOpenGraph: false,
    },
    headings: {
      h1Count: 1,
      h2Count: 2,
      h3Count: 0,
      h4Count: 0,
      h5Count: 0,
      h6Count: 0,
      firstH1: "Título",
      hasSingleH1: true,
    },
    social: {
      ogTitle: "",
      ogDescription: "",
      ogImage: "",
      ogType: "",
      ogUrl: "",
      ogSiteName: "",
      twitterCard: "",
      twitterTitle: "",
      twitterDescription: "",
      twitterImage: "",
    },
    images: {
      totalImages: 2,
      imagesWithAlt: 1,
      imagesWithoutAlt: 1,
      imagesWithEmptyAlt: 0,
      lazyLoadedImages: 0,
      imagesWithDimensions: 0,
    },
    links: {
      totalLinks: 5,
      internalLinks: 3,
      externalLinks: 2,
      nofollowLinks: 0,
      noopenerLinks: 0,
      targetBlankLinks: 0,
      brokenLinks: 0,
      sampledLinks: ["https://example.com/a"],
    },
    technical: {
      isHttps: true,
      hasViewport: true,
      hasFavicon: true,
      hasCharset: true,
      hasRobots: true,
      hasCanonical: true,
      hasLanguage: true,
      hasStructuredData: true,
      hasSitemap: true,
      htmlSize: 10240,
      responseTimeMs: 120,
    },
    structuredData: { count: 1, validCount: 1, invalidCount: 0, types: ["Article"] },
    robotsTxt: {
      fetched: true,
      sitemaps: ["https://example.com/sitemap.xml"],
      isDisallowed: false,
      disallowedBy: null,
    },
    score: {
      total: 70,
      max: 85,
      percentage: 82,
      grade: "Bom",
      items: [
        { id: "title", label: "Título", weight: 10, earned: 10, passed: true, detail: "ok" },
        { id: "og", label: "Open Graph", weight: 10, earned: 0, passed: false, detail: "ausente" },
      ],
    },
    ...overrides,
  };
}

describe("generateMarkdownSummary", () => {
  it("includes the URL, score, and grade", () => {
    const md = generateMarkdownSummary(makeResult());
    expect(md).toContain("https://example.com/");
    expect(md).toContain("70/85");
    expect(md).toContain("82%");
    expect(md).toContain("Bom");
  });

  it("marks passed criteria with a check and failed ones with an X", () => {
    const md = generateMarkdownSummary(makeResult());
    expect(md).toContain("✅ **Título**");
    expect(md).toContain("❌ **Open Graph**");
  });

  it("falls back to placeholder text for missing metadata", () => {
    const md = generateMarkdownSummary(
      makeResult({
        metadata: {
          ...makeResult().metadata,
          title: "",
          description: "",
          canonical: "",
        },
      }),
    );
    expect(md).toContain("_ausente_");
  });

  it("includes structured data types and robots.txt status", () => {
    const md = generateMarkdownSummary(makeResult());
    expect(md).toContain("Article");
    expect(md).toContain("permitido");
  });

  it("reports a disallowed page distinctly", () => {
    const md = generateMarkdownSummary(
      makeResult({
        robotsTxt: {
          fetched: true,
          sitemaps: [],
          isDisallowed: true,
          disallowedBy: "/admin",
        },
      }),
    );
    expect(md).toContain("bloqueado (/admin)");
  });
});
