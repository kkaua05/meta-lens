"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { SearchIcon, Loader2Icon, HistoryIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { analyzeRequestSchema, type AnalyzeRequest } from "@/schemas/analyze";
import { useAnalysisHistory } from "@/hooks/use-analysis-history";
import type { WebsiteAnalysis } from "@/types/analysis";

type FormValues = AnalyzeRequest;

interface AnalyzerFormProps {
  onResult: (result: WebsiteAnalysis) => void;
  onError: (message: string) => void;
  onLoadingChange: (loading: boolean) => void;
}

const EXAMPLE_URLS = ["wikipedia.org", "github.com", "nextjs.org"];

function safeHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function AnalyzerForm({
  onResult,
  onError,
  onLoadingChange,
}: AnalyzerFormProps) {
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const autoAnalyzedRef = useRef(false);
  const { history, addEntry, clear } = useAnalysisHistory();
  const searchParams = useSearchParams();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(analyzeRequestSchema),
    defaultValues: { url: "" },
  });

  const { ref: registerRef, ...urlField } = register("url");

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Auto-analyze when the page is opened with ?url=... (e.g. a shared link).
  // The ref guard prevents a duplicate request under React Strict Mode's
  // double-invoked effects in development.
  useEffect(() => {
    const url = searchParams.get("url");
    if (url && !autoAnalyzedRef.current) {
      autoAnalyzedRef.current = true;
      runAnalysis(url);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per mount for the initial query param; runAnalysis/searchParams intentionally excluded
  }, []);

  function runAnalysis(url: string) {
    setValue("url", url, { shouldValidate: true });
    void handleSubmit(onSubmit)();
  }

  async function onSubmit(values: FormValues) {
    setLoading(true);
    onLoadingChange(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: values.url }),
      });

      const data = await res.json();

      if (!res.ok) {
        onError(data?.message ?? "Não foi possível analisar o site.");
        return;
      }

      const result = data as WebsiteAnalysis;
      onResult(result);
      addEntry({
        url: values.url,
        finalUrl: result.request.finalUrl,
        score: result.score.percentage,
        grade: result.score.grade,
        analyzedAt: result.request.analyzedAt,
      });
      toast.success("Análise concluída", {
        description: `${result.score.grade} — ${result.score.percentage}% de pontuação`,
      });
    } catch {
      onError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
      onLoadingChange(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex w-full flex-col gap-3 sm:flex-row sm:items-start"
        noValidate
      >
        <div className="flex-1">
          <div className="relative">
            <Input
              type="url"
              placeholder="https://exemplo.com"
              aria-label="URL do site"
              aria-invalid={!!errors.url}
              disabled={loading}
              className={cn(
                "h-12 pr-14 text-base shadow-sm",
                errors.url && "border-destructive",
              )}
              {...urlField}
              ref={(el) => {
                registerRef(el);
                inputRef.current = el;
              }}
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
              ⌘K
            </kbd>
          </div>
          {errors.url && (
            <p className="mt-1.5 text-sm text-destructive">{errors.url.message}</p>
          )}
        </div>
        <Button
          type="submit"
          size="lg"
          disabled={loading}
          className="h-12 gap-2 px-6 shadow-sm"
        >
          {loading ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <SearchIcon className="size-4" />
          )}
          {loading ? "Analisando…" : "Analisar"}
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Experimente:</span>
        {EXAMPLE_URLS.map((url) => (
          <button
            key={url}
            type="button"
            disabled={loading}
            onClick={() => runAnalysis(url)}
            className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            {url}
          </button>
        ))}
      </div>

      {history.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center gap-1 text-muted-foreground">
            <HistoryIcon className="size-3.5" />
            Recentes:
          </span>
          {history.map((entry) => (
            <button
              key={entry.url}
              type="button"
              disabled={loading}
              onClick={() => runAnalysis(entry.url)}
              className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
            >
              {safeHostname(entry.finalUrl)}
              <span className="ml-1.5 text-muted-foreground/60">{entry.score}%</span>
            </button>
          ))}
          <button
            type="button"
            disabled={loading}
            onClick={clear}
            aria-label="Limpar histórico"
            className="text-muted-foreground/60 transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            <XIcon className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
