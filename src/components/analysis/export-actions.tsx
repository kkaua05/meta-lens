"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ClipboardIcon, PrinterIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { generateMarkdownSummary } from "@/lib/export-summary";
import type { WebsiteAnalysis } from "@/types/analysis";

interface ExportActionsProps {
  result: WebsiteAnalysis;
}

/**
 * Export controls for the analysis report: a native "print to PDF" (reliable
 * and dependency-free, via a `@media print` stylesheet) and a "copy summary"
 * action producing a Markdown report on the clipboard.
 */
export function ExportActions({ result }: ExportActionsProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(generateMarkdownSummary(result));
      setCopied(true);
      toast.success("Resumo copiado para a área de transferência");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Não foi possível copiar. Tente novamente.");
    }
  }

  return (
    <div data-print-hide className="flex items-center gap-2">
      <Button variant="outline" size="sm" className="gap-1.5" onClick={() => window.print()}>
        <PrinterIcon className="size-3.5" />
        Exportar PDF
      </Button>
      <Button variant="outline" size="sm" className="gap-1.5" onClick={handleCopy}>
        <ClipboardIcon className="size-3.5" />
        {copied ? "Copiado!" : "Copiar resumo"}
      </Button>
    </div>
  );
}
