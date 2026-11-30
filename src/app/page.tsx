"use client";

import { Suspense, useState } from "react";
import {
  SearchIcon,
  AlertTriangleIcon,
  ShieldCheckIcon,
  GaugeIcon,
  ShareIcon,
} from "lucide-react";
import { AnalyzerForm } from "@/components/analyzer/analyzer-form";
import { AnalyzerLoading } from "@/components/analyzer/analyzer-loading";
import { AnalysisResult } from "@/components/analysis/analysis-result";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { WebsiteAnalysis } from "@/types/analysis";

const FEATURES = [
  {
    icon: GaugeIcon,
    title: "Pontuação transparente",
    description: "Cada critério é explicado — sem caixa-preta.",
  },
  {
    icon: ShieldCheckIcon,
    title: "Técnico e seguro",
    description: "HTTPS, favicon, dados estruturados e mais.",
  },
  {
    icon: ShareIcon,
    title: "Pronto para redes sociais",
    description: "Open Graph e Twitter Card em um só lugar.",
  },
];

export default function Home() {
  const [result, setResult] = useState<WebsiteAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function handleResult(data: WebsiteAnalysis) {
    setResult(data);
    setError(null);
  }

  function handleError(message: string) {
    setError(message);
    setResult(null);
  }

  const showEmptyState = !loading && !result && !error;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center px-4 py-12 sm:py-16 lg:py-20">
      <section data-print-hide className="flex w-full flex-col items-center gap-5 text-center">
        <Badge variant="secondary" className="gap-1.5 px-3 py-1">
          <span className="size-1.5 rounded-full bg-primary" />
          Grátis, sem cadastro
        </Badge>

        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
          <SearchIcon className="size-7" />
        </span>

        <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          Analise qualquer site em segundos
        </h1>
        <p className="max-w-xl text-balance text-base text-muted-foreground sm:text-lg">
          Metadados, SEO, acessibilidade e sinais técnicos com uma pontuação
          transparente e explicável.
        </p>
      </section>

      <section data-print-hide className="mt-10 w-full max-w-2xl">
        <Suspense
          fallback={
            <div className="flex w-full flex-col gap-3">
              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-start">
                <Skeleton className="h-12 flex-1" />
                <Skeleton className="h-12 w-full sm:w-32" />
              </div>
              <Skeleton className="h-5 w-48" />
            </div>
          }
        >
          <AnalyzerForm
            onResult={handleResult}
            onError={handleError}
            onLoadingChange={setLoading}
          />
        </Suspense>
        {error && (
          <Alert variant="destructive" className="mt-4">
            <AlertTriangleIcon />
            <AlertTitle>Não foi possível analisar o site</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </section>

      {showEmptyState && (
        <section className="mt-16 grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="flex flex-col items-center gap-2 rounded-xl border border-border/60 bg-card/50 p-5 text-center sm:items-start sm:text-left"
            >
              <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Icon className="size-4.5" />
              </span>
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-xs text-muted-foreground">{description}</p>
            </div>
          ))}
        </section>
      )}

      {loading && <AnalyzerLoading />}
      {!loading && result && <AnalysisResult result={result} />}
    </div>
  );
}
