"use client";

import { useState } from "react";
import { Loader2Icon, SearchCheckIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface DeepLinkCheckProps {
  links: string[];
}

interface LinkCheckResult {
  url: string;
  ok: boolean;
  status?: number;
  error?: string;
}

/**
 * Opt-in deep broken-link check: on demand, HEAD-requests a sample of the
 * page's own links through `/api/check-links` and reports which ones look
 * unreachable. Not run automatically with the main analysis — it's slower
 * and amplifies outbound requests, so it's a deliberate, separate action.
 */
export function DeepLinkCheck({ links }: DeepLinkCheckProps) {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<LinkCheckResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runCheck() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/check-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ links }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.message ?? "Não foi possível verificar os links.");
        return;
      }
      setResults(data.results as LinkCheckResult[]);
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  if (links.length === 0) return null;

  const broken = results?.filter((r) => !r.ok) ?? [];

  return (
    <div className="mt-2 border-t border-border/60 pt-3">
      {!results && (
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          disabled={loading}
          onClick={runCheck}
        >
          {loading ? (
            <Loader2Icon className="size-3.5 animate-spin" />
          ) : (
            <SearchCheckIcon className="size-3.5" />
          )}
          {loading ? `Verificando ${links.length} link(s)…` : `Verificar ${links.length} link(s) de amostra`}
        </Button>
      )}

      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}

      {results && (
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">
            {broken.length === 0
              ? `Nenhum problema encontrado em ${results.length} link(s) verificados.`
              : `${broken.length} de ${results.length} link(s) com problema:`}
          </p>
          {broken.map((r) => (
            <p key={r.url} className="truncate text-xs text-destructive" title={r.url}>
              {r.url} — {r.status ? `HTTP ${r.status}` : r.error}
            </p>
          ))}
          <p className="text-[11px] text-muted-foreground/70">
            Verificação best-effort via HEAD — servidores que bloqueiam esse método podem
            aparecer como indisponíveis mesmo estando no ar.
          </p>
        </div>
      )}
    </div>
  );
}
