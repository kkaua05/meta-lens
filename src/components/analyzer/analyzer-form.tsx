"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { SearchIcon, Loader2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { analyzeRequestSchema, type AnalyzeRequest } from "@/schemas/analyze";
import type { WebsiteAnalysis } from "@/types/analysis";

type FormValues = AnalyzeRequest;

interface AnalyzerFormProps {
  onResult: (result: WebsiteAnalysis) => void;
  onError: (message: string) => void;
  onLoadingChange: (loading: boolean) => void;
}

const EXAMPLE_URLS = ["wikipedia.org", "github.com", "nextjs.org"];

export function AnalyzerForm({
  onResult,
  onError,
  onLoadingChange,
}: AnalyzerFormProps) {
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(analyzeRequestSchema),
    defaultValues: { url: "" },
  });

  function fillExample(url: string) {
    setValue("url", url, { shouldValidate: true });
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

      onResult(data as WebsiteAnalysis);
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
          <Input
            type="url"
            placeholder="https://exemplo.com"
            aria-label="URL do site"
            aria-invalid={!!errors.url}
            disabled={loading}
            className={cn(
              "h-12 text-base shadow-sm",
              errors.url && "border-destructive",
            )}
            {...register("url")}
          />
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
            onClick={() => fillExample(url)}
            className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
          >
            {url}
          </button>
        ))}
      </div>
    </div>
  );
}