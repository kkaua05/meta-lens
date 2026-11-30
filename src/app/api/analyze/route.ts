import { NextResponse } from "next/server";
import { analyzeRequestSchema } from "@/schemas/analyze";
import { normalizeUrl } from "@/lib/urls";
import { validateUrlSecurity } from "@/lib/security/url";
import {
  fetchPage,
  FetchError,
  checkResourceExists,
  fetchTextResource,
} from "@/lib/analyzer/fetch-page";
import { parseHtml } from "@/lib/analyzer/parse-html";
import { parseRobotsTxt } from "@/lib/analyzer/robots";
import { computeScore } from "@/lib/score";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";
import type { RobotsTxtAnalysis, SeoAnalysis, WebsiteAnalysis } from "@/types/analysis";

/**
 * POST /api/analyze
 *
 * Analyzes a website's metadata and SEO. The fetch happens server-side only
 * (never from the browser) with SSRF protection.
 */

/** Maximum accepted JSON body size (bytes). */
const MAX_BODY_BYTES = 16 * 1024; // 16 KB

const rateLimiter = createRateLimiter(10, 60_000);

/** Maps a FetchError code to an HTTP status code. */
function statusForCode(code: string): number {
  switch (code) {
    case "INVALID_URL":
    case "UNSUPPORTED_PROTOCOL":
    case "PRIVATE_ADDRESS":
      return 400;
    case "DNS_ERROR":
    case "CONNECTION_ERROR":
    case "TIMEOUT":
    case "TOO_MANY_REDIRECTS":
    case "CONTENT_TOO_LARGE":
    case "UNSUPPORTED_CONTENT_TYPE":
      return 422;
    case "HTTP_ERROR":
      return 502;
    default:
      return 500;
  }
}

export async function POST(request: Request) {
  // Rate limiting (best-effort, per instance).
  if (rateLimiter.isLimited(clientIp(request))) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message: "Muitas requisições. Tente novamente em instantes.",
      },
      { status: 429 },
    );
  }

  // Enforce a body size limit before parsing.
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "PAYLOAD_TOO_LARGE", message: "O corpo da requisição é muito grande." },
      { status: 413 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "O corpo da requisição é inválido." },
      { status: 400 },
    );
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "INVALID_URL",
        message: parsed.error.issues[0]?.message ?? "URL inválida.",
      },
      { status: 400 },
    );
  }

  const { url } = parsed.data;

  // Normalize the URL (adds https:// if missing).
  const normalizedUrl = normalizeUrl(url);
  if (!normalizedUrl) {
    return NextResponse.json(
      { error: "INVALID_URL", message: "A URL informada é inválida." },
      { status: 400 },
    );
  }

  // Validate the URL for SSRF safety before fetching.
  const security = validateUrlSecurity(normalizedUrl);
  if (!security.ok) {
    return NextResponse.json(
      { error: security.code, message: security.message },
      { status: statusForCode(security.code) },
    );
  }

  let result;
  try {
    result = await fetchPage(normalizedUrl);
  } catch (err) {
    if (err instanceof FetchError) {
      return NextResponse.json(
        { error: err.code, message: err.message },
        { status: statusForCode(err.code) },
      );
    }
    return NextResponse.json(
      {
        error: "CONNECTION_ERROR",
        message: "Não foi possível analisar o site informado.",
      },
      { status: 500 },
    );
  }

  let analysis;
  try {
    analysis = parseHtml(
      result.html,
      result.finalUrl,
      result.size,
      result.responseTimeMs,
    );
  } catch {
    return NextResponse.json(
      {
        error: "PARSING_ERROR",
        message: "Não foi possível interpretar o HTML do site.",
      },
      { status: 500 },
    );
  }

  const { metadata, social, headings, images, links, technical, structuredData } = analysis;

  // Fallback favicon check: many sites rely on the browser default
  // `/favicon.ico` instead of declaring an explicit <link rel="icon">.
  // Best-effort — never blocks or fails the analysis.
  if (!metadata.hasFavicon) {
    const faviconUrl = new URL("/favicon.ico", result.finalUrl).toString();
    if (await checkResourceExists(faviconUrl)) {
      metadata.hasFavicon = true;
      metadata.faviconUrl = faviconUrl;
      technical.hasFavicon = true;
    }
  }

  // robots.txt check: fetches the site's actual /robots.txt (best-effort,
  // never fails the analysis) to find real Sitemap: directives and to tell
  // whether the analyzed page itself is disallowed for generic crawlers.
  const finalUrlObj = new URL(result.finalUrl);
  const robotsTxtUrl = new URL("/robots.txt", result.finalUrl).toString();
  const robotsTxtContent = await fetchTextResource(robotsTxtUrl);
  const parsedRobots = robotsTxtContent
    ? parseRobotsTxt(robotsTxtContent, finalUrlObj.pathname + finalUrlObj.search)
    : { sitemaps: [], isDisallowed: false, disallowedBy: null };

  const robotsTxt: RobotsTxtAnalysis = {
    fetched: robotsTxtContent !== null,
    sitemaps: parsedRobots.sitemaps,
    isDisallowed: parsedRobots.isDisallowed,
    disallowedBy: parsedRobots.disallowedBy,
  };

  // A Sitemap: directive in robots.txt is the most common, canonical way
  // sites declare a sitemap — more so than an HTML <link rel="sitemap">.
  if (robotsTxt.sitemaps.length > 0) {
    technical.hasSitemap = true;
  }

  const seo: SeoAnalysis = {
    hasTitle: metadata.title.length > 0,
    titleLength: metadata.title.length,
    hasDescription: metadata.description.length > 0,
    descriptionLength: metadata.description.length,
    hasCanonical: metadata.canonical.length > 0,
    isHttps: technical.isHttps,
    hasLanguage: metadata.language.length > 0,
    hasViewport: metadata.viewport.length > 0,
    hasFavicon: metadata.hasFavicon,
    hasOpenGraph:
      social.ogTitle.length > 0 ||
      social.ogDescription.length > 0 ||
      social.ogImage.length > 0,
  };

  const score = computeScore({ metadata, seo, headings, social, images, technical });

  const response: WebsiteAnalysis = {
    request: {
      originalUrl: url,
      normalizedUrl,
      finalUrl: result.finalUrl,
      analyzedAt: new Date().toISOString(),
    },
    metadata,
    seo,
    headings,
    social,
    images,
    links,
    technical,
    structuredData,
    robotsTxt,
    score,
  };

  return NextResponse.json(response, {
    headers: {
      // Analysis results are not user-specific; allow short-lived caching.
      "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
    },
  });
}