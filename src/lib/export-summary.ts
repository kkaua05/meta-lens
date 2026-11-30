import type { WebsiteAnalysis } from "@/types/analysis";

/** Renders a `WebsiteAnalysis` as a clean Markdown summary, for the "copy report" action. */
export function generateMarkdownSummary(result: WebsiteAnalysis): string {
  const lines: string[] = [];

  lines.push(`# Relatório MetaLens — ${result.request.finalUrl}`);
  lines.push("");
  lines.push(
    `**Pontuação:** ${result.score.total}/${result.score.max} (${result.score.percentage}% — ${result.score.grade})`,
  );
  lines.push(`**Analisado em:** ${new Date(result.request.analyzedAt).toLocaleString("pt-BR")}`);
  lines.push("");

  lines.push("## Critérios avaliados");
  for (const item of result.score.items) {
    const icon = item.passed ? "✅" : item.earned > 0 ? "⚠️" : "❌";
    lines.push(`- ${icon} **${item.label}** (${item.earned}/${item.weight}) — ${item.detail}`);
  }
  lines.push("");

  lines.push("## Metadados");
  lines.push(`- Título: ${result.metadata.title || "_ausente_"}`);
  lines.push(`- Descrição: ${result.metadata.description || "_ausente_"}`);
  lines.push(`- Canonical: ${result.metadata.canonical || "_ausente_"}`);
  lines.push(`- Idioma: ${result.metadata.language || "_não declarado_"}`);
  lines.push("");

  lines.push("## Estrutura e conteúdo");
  lines.push(
    `- Headings: H1(${result.headings.h1Count}) H2(${result.headings.h2Count}) H3(${result.headings.h3Count}) H4–H6(${result.headings.h4Count + result.headings.h5Count + result.headings.h6Count})`,
  );
  lines.push(
    `- Imagens: ${result.images.totalImages} total, ${result.images.imagesWithoutAlt} sem texto alternativo`,
  );
  lines.push(
    `- Links: ${result.links.totalLinks} total (${result.links.internalLinks} internos, ${result.links.externalLinks} externos)`,
  );
  lines.push("");

  lines.push("## Técnico");
  lines.push(`- HTTPS: ${result.technical.isHttps ? "sim" : "não"}`);
  lines.push(`- Dados estruturados: ${result.structuredData.types.join(", ") || "nenhum"}`);
  lines.push(
    `- robots.txt: ${result.robotsTxt.fetched ? (result.robotsTxt.isDisallowed ? `bloqueado (${result.robotsTxt.disallowedBy})` : "permitido") : "não encontrado"}`,
  );
  lines.push(`- Tamanho do HTML: ${(result.technical.htmlSize / 1024).toFixed(1)} KB`);
  lines.push(`- Tempo de resposta: ${result.technical.responseTimeMs} ms`);
  lines.push("");

  lines.push("---");
  lines.push("_Gerado por MetaLens — pontuação estimada, não é a nota oficial do Google._");

  return lines.join("\n");
}
