import { NextResponse } from "next/server";
import { checkLinksRequestSchema, MAX_LINKS_PER_CHECK } from "@/schemas/check-links";
import { checkLinkHealth } from "@/lib/analyzer/fetch-page";
import { clientIp, createRateLimiter } from "@/lib/rate-limit";

/**
 * POST /api/check-links
 *
 * Opt-in "deep" broken-link check: HEAD-requests a small, client-supplied
 * batch of links (sampled from a prior /api/analyze result) through the same
 * SSRF-protected, DNS-pinned path used by the main analyzer. Best-effort:
 * some servers reject HEAD requests, which will be reported as unreachable.
 */

/** Maximum accepted JSON body size (bytes). Generous enough for MAX_LINKS_PER_CHECK long URLs. */
const MAX_BODY_BYTES = 8 * 1024;

// Stricter than /api/analyze: each call fans out to up to MAX_LINKS_PER_CHECK
// sub-requests, so it's more expensive per call.
const rateLimiter = createRateLimiter(5, 60_000);

export async function POST(request: Request) {
  if (rateLimiter.isLimited(clientIp(request))) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message: "Muitas verificações. Tente novamente em instantes.",
      },
      { status: 429 },
    );
  }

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

  const parsed = checkLinksRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "INVALID_REQUEST",
        message: parsed.error.issues[0]?.message ?? "Requisição inválida.",
      },
      { status: 400 },
    );
  }

  // Deduplicate and hard-cap again server-side, defense in depth against a
  // client that bypasses the schema's max() (e.g. a direct API call).
  const links = Array.from(new Set(parsed.data.links)).slice(0, MAX_LINKS_PER_CHECK);

  const results = await Promise.all(links.map((url) => checkLinkHealth(url)));

  return NextResponse.json({ results });
}
