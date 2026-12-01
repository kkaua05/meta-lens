<div align="center">

<img src=".github/assets/banner.png" alt="MetaLens — website metadata & SEO analyzer" width="100%" />

# 🔍 MetaLens

**A website metadata & SEO analyzer built with Next.js 16, React 19 and TypeScript.**

Paste any public URL and get a **transparent, explainable breakdown** of its metadata, SEO signals, structured data, and technical health — with a weighted score where every single point is explained.

**[🚀 Live Demo](https://meta-lens-alpha.vercel.app)** · [Features](#features) · [Architecture](#architecture) · [Getting Started](#getting-started) · [Roadmap](#roadmap)

[![Live Demo](https://img.shields.io/badge/demo-live-success?logo=vercel&logoColor=white)](https://meta-lens-alpha.vercel.app)
[![CI](https://github.com/kkaua05/meta-lens/actions/workflows/ci.yml/badge.svg)](https://github.com/kkaua05/meta-lens/actions/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/unit%20tests-88%20passing-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![Playwright](https://img.shields.io/badge/e2e-Playwright-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![License](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

</div>

> ⚠️ **Transparency first:** the score is an **estimated, documented heuristic** — it is **not** the official Google ranking score. Every point is explained, never a black box.

---

## Table of Contents

- [Why this project](#why-this-project)
- [Screenshots](#screenshots)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [How It Works](#how-it-works)
- [Getting Started](#getting-started)
- [Security](#security)
- [Roadmap](#roadmap)
- [Author](#author)

---

## Why this project

MetaLens was built as a **portfolio-grade engineering exercise** that goes beyond a simple "fetch and parse" demo. It demonstrates production concerns that matter in real systems:

- 🛡️ **Security by design** — a full **SSRF (Server-Side Request Forgery) defense layer**, including private-IP blocklists, cloud-metadata endpoint blocking, and **DNS re-validation on every redirect hop** to prevent DNS-rebinding attacks.
- 🧱 **Clean architecture** — strict separation between domain types, validation schemas, pure parsers, a pure scoring engine, and the HTTP boundary (Route Handler).
- 🧪 **Testability** — the scoring engine and parsers are **pure functions** with 88 unit tests, plus a Playwright end-to-end suite covering the real user flow against the live pipeline.
- ⚡ **Serverless-ready** — the entire analysis runs in a single Route Handler with **no filesystem, no WebSockets, no cron, and no global state**, so it deploys to Vercel as-is.
- 🎨 **Modern DX** — TypeScript strict mode, Tailwind v4, shadcn/ui, React Hook Form + Zod, and a dark/light theme.
- 🤖 **CI on every push** — GitHub Actions runs lint, unit tests, build (which includes the full type-check), and the Playwright e2e suite on a Node 20/24 matrix.
- 🚢 **Deployed and public** — live on Vercel, deployed straight from this repository.

---

## Screenshots

<table>
  <tr>
    <td width="50%"><img src=".github/assets/screenshot-home.png" alt="MetaLens home screen, dark mode" width="100%" /></td>
    <td width="50%"><img src=".github/assets/screenshot-light.png" alt="MetaLens home screen, light mode" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Home — dark mode</sub></td>
    <td align="center"><sub>Home — light mode</sub></td>
  </tr>
</table>

<img src=".github/assets/screenshot-result.png" alt="MetaLens analysis result: score, request info, and export actions" width="100%" />
<p align="center"><sub>A real analysis result — transparent score, metadata, and every audit section below the fold.</sub></p>

---

## Features

| Area | What it analyzes |
|------|------------------|
| 🔍 **Metadata** | title, meta description, canonical URL, language, viewport, charset, favicon |
| 🏷️ **Social preview** | Open Graph / Twitter Card tags, rendered as a live social-card and Google SERP mockup |
| 🧱 **Structure** | heading hierarchy (H1–H6) and single-H1 detection |
| 🖼️ **Images** | `alt` coverage, lazy loading, dimension presence |
| 🔗 **Links** | internal/external classification, `nofollow`, `noopener`, `target="_blank"`, malformed hrefs, plus an **opt-in deep check** that HEAD-requests a sample of the page's own links to find real broken (4xx/5xx) links |
| 🧩 **Structured data** | parses every JSON-LD block, validates the JSON, and lists the schema.org `@type`s actually declared |
| 🤖 **robots.txt** | fetches the site's real `/robots.txt`, extracts `Sitemap:` directives, and checks whether the analyzed page itself is disallowed |
| ⚙️ **Technical** | HTTPS, HTML size, response time |
| 📊 **Scoring** | transparent, weighted score with every point explained |
| 📤 **Sharing & export** | open `/?url=<site>` to auto-run an analysis (shareable link, no backend needed), export the report to PDF (print), or copy a Markdown summary |

---

## Tech Stack

- [Next.js 16](https://nextjs.org/) — App Router + Route Handlers
- [React 19](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/) — strict mode
- [Tailwind CSS v4](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/) — accessible UI primitives
- [Cheerio](https://cheerio.js.org/) — server-side HTML parsing
- [Zod](https://zod.dev/) — runtime validation
- [React Hook Form](https://react-hook-form.com/) — form state
- [Vitest](https://vitest.dev/) — unit testing
- [Playwright](https://playwright.dev/) — end-to-end testing
- [GitHub Actions](https://github.com/features/actions) — CI (lint, unit + e2e tests, build)
- [Vercel](https://vercel.com/) — hosting

---

## Architecture

```mermaid
flowchart LR
    UI[React UI<br/>analyzer-form] -->|POST /api/analyze| API[Route Handler]
    API --> NORM[Normalize URL]
    NORM --> VAL[Validate SSRF<br/>blocklist + DNS]
    VAL --> FETCH[Fetch page<br/>10s timeout · 5 redirects · 2MB cap]
    FETCH --> PARSE[Cheerio parsers<br/>metadata · social · headings · images · links · JSON-LD]
    FETCH --> ROBOTS[Fetch /robots.txt<br/>best-effort, SSRF-safe]
    PARSE --> SCORE[Scoring engine<br/>10 weighted rules]
    ROBOTS --> SCORE
    SCORE --> RESULT[WebsiteAnalysis<br/>transparent score]
    RESULT --> UI
    UI -->|opt-in| CHECK[POST /api/check-links<br/>HEAD-checks sampled links]
```

The analysis runs **entirely server-side** — the browser never fetches the target page directly.

---

## Project Structure

```
e2e/                           # Playwright end-to-end specs
src/
├── app/
│   ├── api/analyze/route.ts      # POST endpoint orchestrating the analysis
│   ├── api/check-links/route.ts  # POST endpoint for the opt-in deep link check
│   ├── layout.tsx                # Root layout (theme, header, footer)
│   ├── page.tsx                  # Landing page
│   └── globals.css               # Tailwind + theme tokens, print stylesheet
├── components/
│   ├── analyzer/               # Form and loading skeleton
│   ├── analysis/                # Result sections (score, SEO, social preview, etc.)
│   ├── layout/                  # Header and footer
│   └── ui/                      # shadcn/ui primitives
├── hooks/use-analysis-history.ts # localStorage history (useSyncExternalStore)
├── lib/
│   ├── analyzer/                # fetch-page, parse-html, and sub-parsers (incl. robots.ts, structured-data.ts, charset.ts)
│   ├── security/url.ts          # SSRF protection
│   ├── rate-limit.ts            # Shared sliding-window rate limiter
│   ├── score.ts                 # Transparent scoring engine
│   ├── export-summary.ts        # Markdown report generator
│   ├── urls.ts                  # URL normalization utilities
│   └── utils.ts                 # cn() helper
├── schemas/                     # Zod request schemas (analyze, check-links)
└── types/analysis.ts            # Domain types
```

---

## How It Works

1. **Normalize** — the submitted URL is trimmed and given an `https://` scheme if missing.
2. **Validate (SSRF)** — the URL is checked against a blocklist of private IP ranges, reserved hostnames, and non-HTTP(S) protocols.
3. **Fetch** — the page is fetched server-side with a custom User-Agent, a 10s timeout, a 5-redirect limit, and a 2 MB size cap. **DNS is re-validated on every redirect** to prevent DNS-rebinding attacks. The body is decoded using its *real* declared charset (not a hardcoded UTF-8), so non-UTF-8 sites don't get mojibake'd.
4. **Parse** — Cheerio extracts metadata, social tags, headings, images, links, JSON-LD structured data, and technical signals.
5. **robots.txt** — the site's real `/robots.txt` is fetched (best-effort), parsed for `Sitemap:` directives, and checked for whether the analyzed page is disallowed.
6. **Score** — a documented, weighted rule set produces a transparent score out of 100.
7. **(Opt-in) Deep link check** — on request, a sample of the page's own links is HEAD-checked through the same SSRF-protected path to find real 4xx/5xx broken links.

Opening the app at `/?url=https://example.com` skips the form and runs the analysis immediately — a free, backend-less way to share a specific result.

---

## Getting Started

### Prerequisites

- Node.js 20+ (developed with Node 24)

### Install

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Build & Production

```bash
npm run build
npm run start
```

### Quality checks

```bash
npm run lint           # ESLint
npm run build          # Also runs the full TypeScript type-check
npm run test           # Vitest (run once)
npm run test:watch     # watch mode
npm run test:coverage  # coverage report
npm run test:e2e       # Playwright e2e suite (builds + starts the app automatically)
```

> `npx tsc --noEmit` only works standalone after `next dev`/`next build` has run at least once (Next.js generates ambient types like `LayoutProps` into `.next/types/`); CI relies on `next build`'s own type-check instead.

### Deploy

The project deploys to [Vercel](https://vercel.com/) with zero configuration — no required environment variables (see `.env.example` for optional ones, like pinning the canonical domain via `NEXT_PUBLIC_APP_URL`).

---

## Security

- **SSRF protection** — blocks private IPv4/IPv6 ranges, `localhost`, cloud metadata endpoints (e.g. `169.254.169.254`), and non-HTTP(S) protocols. The same protection covers `/robots.txt` fetches and the opt-in deep link check, not just the main page fetch.
- **DNS re-validation** — resolved addresses are re-checked on every redirect hop.
- **Resource limits** — 10s timeout, 5-redirect cap, 2 MB response cap.
- **Rate limiting** — `/api/analyze` (10 req/min) and the more expensive `/api/check-links` (5 req/min) are limited per IP (in-memory; swap for Redis/Upstash for multi-instance deployments).
- **Security headers** — CSP, HSTS, `X-Frame-Options`, and more are set in `next.config.ts`.
- **No secrets in the repo** — environment variables are never committed; `.env.example` documents the (optional) configuration surface.

---

## Roadmap

Ideas kept out of scope deliberately, each requiring an infrastructure decision rather than a quick addition:

- **Persisted shareable permalinks** — a short link to a *stored* past result (today's `/?url=` re-runs the analysis fresh; a true permalink needs a KV/DB store, e.g. Vercel KV or Upstash Redis).
- **Compare two sites side by side.**
- **A documented public API** with its own API keys and rate-limit tier, for other developers to integrate against.
- **i18n (pt/en)** — the UI is pt-BR only today.

---

## Author

**Kauã** — [GitHub @kkaua05](https://github.com/kkaua05)

<!-- LinkedIn link pending — add once provided -->


---

## Disclaimer

MetaLens provides an **estimated** and **transparent** SEO score for educational and informational purposes. It is not affiliated with Google and does not reflect any official search-engine ranking metric.

---

## License

[MIT](./LICENSE)
