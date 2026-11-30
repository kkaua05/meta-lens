import { Link2Icon } from "lucide-react";
import type { LinkAnalysis } from "@/types/analysis";
import { AuditSection } from "./audit-section";
import { AuditItem } from "./audit-item";
import { DeepLinkCheck } from "./deep-link-check";

interface LinksSectionProps {
  links: LinkAnalysis;
}

/** Internal/external link distribution and link-level security signals. */
export function LinksSection({ links }: LinksSectionProps) {
  const unsafeBlankLinks = Math.max(links.targetBlankLinks - links.noopenerLinks, 0);

  return (
    <AuditSection
      title="Links"
      description="Distribuição de links internos/externos e sinais de segurança."
      icon={<Link2Icon className="size-4" />}
    >
      <AuditItem
        label="Total de links"
        status={links.totalLinks > 0 ? "pass" : "warn"}
        detail={`${links.totalLinks} link(s) — ${links.internalLinks} interno(s), ${links.externalLinks} externo(s).`}
      />
      <AuditItem
        label="Links quebrados"
        status={links.brokenLinks === 0 ? "pass" : "fail"}
        detail={
          links.brokenLinks === 0
            ? "Nenhum link com href inválido."
            : `${links.brokenLinks} link(s) com href inválido.`
        }
      />
      <AuditItem
        label="Nofollow"
        status="info"
        detail={`${links.nofollowLinks} link(s) marcados como nofollow.`}
      />
      <AuditItem
        label='target="_blank" sem noopener'
        status={unsafeBlankLinks === 0 ? "pass" : "warn"}
        detail={
          unsafeBlankLinks === 0
            ? 'Todos os links target="_blank" usam rel="noopener".'
            : `${unsafeBlankLinks} link(s) target="_blank" sem rel="noopener" (risco de reverse tabnabbing).`
        }
      />
      <DeepLinkCheck links={links.sampledLinks} />
    </AuditSection>
  );
}
