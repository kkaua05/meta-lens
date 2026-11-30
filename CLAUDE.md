# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

MetaLens: a Next.js app with one real feature. The user pastes a URL into
`AnalyzerForm`, the client POSTs it to `/api/analyze`, and a server-side
pipeline fetches the page, parses its HTML, and returns a transparent,
weighted SEO/metadata score as JSON, which the client renders as a dashboard
of audit sections. See `README.md` for the full feature list, architecture
diagram, and security write-up.

## Commands

```bash
npm run dev             # next dev (Turbopack), http://localhost:3000
npm run build            # production build
npm run start            # serve the production build
npm run lint              # eslint (eslint-config-next core-web-vitals + typescript)
npm test                   # vitest run — all src/**/*.test.ts, once
npm run test:watch      # vitest in watch mode
npm run test:coverage   # vitest run --coverage
npx tsc --noEmit            # typecheck (no dedicated script)
npx vitest run src/lib/score.test.ts   # run a single test file
```

Node 20+ is required (developed against Node 24). There is no separate test
setup file — Vitest runs in the plain `node` environment (see
`vitest.config.mts`), and tests are colocated next to the code they cover
(e.g. `src/lib/score.ts` + `src/lib/score.test.ts`), not under a `src/tests`
directory. Only pure-function/logic modules have tests; there are no
component tests and no jsdom/Testing Library setup.

## Architecture

**Request pipeline** (client → `src/app/api/analyze/route.ts` → response):

1. The route handler rate-limits by IP (in-memory), caps the request body
   size, and validates the body against `src/schemas/analyze.ts` (Zod),
   normalizing the URL via `src/lib/urls.ts`.
2. `src/lib/security/url.ts` validates the URL for SSRF safety (protocol,
   hostname blocklist, private/reserved IP ranges) — checked again on every
   redirect hop, not just the initial request.
3. `src/lib/analyzer/fetch-page.ts` resolves DNS itself and pins the
   connection to that validated IP via a custom `lookup` passed to Node's
   native `http`/`https` modules (`servername` still carries the real
   hostname, so TLS SNI/cert validation stays correct). This closes the
   DNS-rebinding TOCTOU window between validation and connection. **This
   deliberately avoids the global `fetch()` and undici's `Agent`
   dispatcher** — they're incompatible with each other in this Next.js/Node
   setup (see the comment at the top of `requestWithPinnedDns`). Don't
   "simplify" this back to `fetch()`.
4. `src/lib/analyzer/charset.ts` decodes the raw response bytes using the
   *real* declared encoding (`Content-Type` header → `<meta charset>` sniff
   of the first 1024 bytes → UTF-8 fallback) before any parsing happens.
   Never reintroduce a hardcoded `.toString("utf-8")` on the fetched
   body — plenty of real sites (especially older pt-BR ones) aren't UTF-8,
   and forcing it silently corrupts every accented character (mojibake).
5. `src/lib/analyzer/parse-html.ts` and its sub-parsers (`metadata.ts`,
   `headings.ts`, `images.ts`, `links.ts`) are pure and synchronous: they
   take an already-decoded HTML string plus already-fetched metadata
   (`finalUrl`, byte size, response time) and return plain data, no I/O.
   That's what makes them unit-testable without a browser or network.
   Anything needing a second network round-trip (e.g. the `/favicon.ico`
   existence check when no `<link rel="icon">` is declared) belongs in the
   route handler, not in a parser.
6. `src/lib/score.ts` scores the parsed result against a declarative list of
   `Rule` objects (`id`, `label`, `weight`, `evaluate`). The weights sum to
   85, not 100, by design — the UI normalizes to a 0–100 `percentage` for
   display, so don't assume `max === 100` anywhere. Adding/changing a rule
   means updating `RULES` *and* the hardcoded "perfect score"/"empty page"
   expectations in `score.test.ts`.
7. The full response shape is `WebsiteAnalysis` in `src/types/analysis.ts`,
   consumed by every section component under `src/components/analysis/*`.

**UI conventions:**

- Primitives in `src/components/ui/*` are shadcn-generated (`shadcn` is a
  devDependency) on top of `@base-ui/react` + `class-variance-authority`,
  and import `cn` from the `cn` npm package — `src/lib/utils.ts` just
  re-exports it so the rest of the app can import `cn` from `@/lib/utils`.
  Prefer `npx shadcn add <component>` for new primitives over hand-rolling
  them, to stay consistent with the existing ones.
- Client-side persisted state (e.g. the recent-analyses history in
  `src/hooks/use-analysis-history.ts`) is built on `useSyncExternalStore`,
  not `useEffect` + `setState` — the project's ESLint config flags
  synchronous `setState` inside effects (`react-hooks/set-state-in-effect`).
  Follow the same pattern for any new client-only persisted/external state.
- `src/lib/site.ts` is the single source of truth for `siteUrl`/`siteName`/
  `siteDescription`, consumed by `layout.tsx`'s root metadata, `robots.ts`,
  `sitemap.ts`, and the generated OG/icon images (`opengraph-image.tsx`,
  `icon.tsx`, `apple-icon.tsx`, all built with `next/og`'s `ImageResponse`).
  `siteUrl` resolves from `NEXT_PUBLIC_APP_URL`, then Vercel's own env vars,
  then falls back to `localhost:3000` — change it there, not inline.
- `next.config.ts` sets security headers including a CSP whose `img-src`
  intentionally allows arbitrary `https:` origins, because
  `components/analysis/social-preview.tsx` renders third-party
  `og:image`/`twitter:image` URLs directly in an `<img>`.
