import { WrenchIcon } from "lucide-react";
import type { RobotsTxtAnalysis, StructuredDataAnalysis, TechnicalAnalysis } from "@/types/analysis";
import { AuditSection } from "./audit-section";
import { AuditItem } from "./audit-item";

interface TechnicalSectionProps {
  technical: TechnicalAnalysis;
  structuredData: StructuredDataAnalysis;
  robotsTxt: RobotsTxtAnalysis;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Thresholds loosely follow common web performance guidance for HTML weight. */
function htmlSizeStatus(bytes: number): "pass" | "warn" | "fail" {
  if (bytes < 150 * 1024) return "pass";
  if (bytes < 500 * 1024) return "warn";
  return "fail";
}

function structuredDataDetail(structuredData: StructuredDataAnalysis): string {
  if (structuredData.count === 0) return "Nenhum dado estruturado encontrado.";
  const parts: string[] = [];
  if (structuredData.types.length > 0) {
    parts.push(structuredData.types.join(", "));
  } else {
    parts.push(`${structuredData.validCount} bloco(s) sem @type declarado`);
  }
  if (structuredData.invalidCount > 0) {
    parts.push(`${structuredData.invalidCount} bloco(s) com JSON inválido`);
  }
  return parts.join(" — ");
}

function robotsTxtDetail(robotsTxt: RobotsTxtAnalysis): string {
  if (!robotsTxt.fetched) return "Não encontrado em /robots.txt.";
  if (robotsTxt.isDisallowed) {
    return `Esta página está bloqueada por "Disallow: ${robotsTxt.disallowedBy}".`;
  }
  return "Presente — esta página não está bloqueada.";
}

/** Technical signals: HTTPS, favicon, charset, robots.txt, structured data, sitemap. */
export function TechnicalSection({ technical, structuredData, robotsTxt }: TechnicalSectionProps) {
  const hasSitemapReference = technical.hasSitemap || robotsTxt.sitemaps.length > 0;

  return (
    <AuditSection
      title="Técnico"
      description="Sinais técnicos e de infraestrutura da página."
      icon={<WrenchIcon className="size-4" />}
    >
      <AuditItem
        label="HTTPS"
        status={technical.isHttps ? "pass" : "fail"}
        detail={technical.isHttps ? "Conexão segura." : "O site não usa HTTPS."}
      />
      <AuditItem
        label="Favicon"
        status={technical.hasFavicon ? "pass" : "warn"}
        detail={technical.hasFavicon ? "Favicon presente." : "Favicon ausente."}
      />
      <AuditItem
        label="Charset"
        status={technical.hasCharset ? "pass" : "warn"}
        detail={technical.hasCharset ? "Codificação declarada." : "Codificação não declarada."}
      />
      <AuditItem
        label="Meta robots"
        status={technical.hasRobots ? "pass" : "warn"}
        detail={technical.hasRobots ? "Meta robots presente." : "Meta robots ausente."}
      />
      <AuditItem
        label="robots.txt"
        status={robotsTxt.fetched ? (robotsTxt.isDisallowed ? "fail" : "pass") : "warn"}
        detail={robotsTxtDetail(robotsTxt)}
      />
      <AuditItem
        label="Dados estruturados"
        status={structuredData.count > 0 ? "pass" : "warn"}
        detail={structuredDataDetail(structuredData)}
      />
      <AuditItem
        label="Sitemap"
        status={hasSitemapReference ? "pass" : "warn"}
        detail={
          robotsTxt.sitemaps.length > 0
            ? robotsTxt.sitemaps.join(", ")
            : hasSitemapReference
              ? "Referência a sitemap encontrada."
              : "Sitemap não referenciado."
        }
      />
      <AuditItem
        label="Tamanho do HTML"
        status={htmlSizeStatus(technical.htmlSize)}
        detail={formatBytes(technical.htmlSize)}
      />
      <AuditItem
        label="Tempo de resposta"
        status={technical.responseTimeMs < 1000 ? "pass" : "warn"}
        detail={`${technical.responseTimeMs} ms`}
      />
    </AuditSection>
  );
}
