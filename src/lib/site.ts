/**
 * Central site configuration, shared by layout metadata, sitemap.ts,
 * robots.ts, and the generated OG/Twitter images.
 */

function resolveSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const siteUrl = resolveSiteUrl();
export const siteName = "MetaLens";
export const siteDescription =
  "Analise metadados, SEO, acessibilidade e sinais técnicos de qualquer site com uma pontuação transparente.";
