"use client";

import { useState } from "react";
import { ImageOffIcon, SearchIcon } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { PageMetadata, RequestInfo, SocialMetadata } from "@/types/analysis";

interface SocialPreviewProps {
  metadata: PageMetadata;
  social: SocialMetadata;
  request: RequestInfo;
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/** An `<img>` that quietly falls back to a placeholder on load failure. */
function PreviewImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex aspect-[1200/630] w-full items-center justify-center bg-muted">
        <ImageOffIcon className="size-8 text-muted-foreground" />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary third-party origins, not optimizable via next/image
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="aspect-[1200/630] w-full bg-muted object-cover"
    />
  );
}

/** Visual mockup of how the page looks when shared (social card) or searched (SERP snippet). */
export function SocialPreview({ metadata, social, request }: SocialPreviewProps) {
  const hostname = hostnameOf(request.finalUrl);
  const cardTitle = social.ogTitle || metadata.title || hostname;
  const cardDescription = social.ogDescription || metadata.description;
  const cardImage = social.ogImage || social.twitterImage;

  const serpTitle = metadata.title || hostname;
  const serpDescription =
    metadata.description || social.ogDescription || "Nenhuma descrição disponível.";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Como a página aparece ao ser compartilhada</CardTitle>
        <CardDescription>
          Simulação visual a partir dos metadados extraídos — pode variar por plataforma.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Card social (Open Graph)</p>
          <div className="overflow-hidden rounded-xl border border-border/60">
            <PreviewImage src={cardImage} alt="" />
            <div className="min-w-0 space-y-1 border-t border-border/60 bg-background/60 p-3">
              <p className="truncate text-[11px] uppercase tracking-wide text-muted-foreground">
                {hostname}
              </p>
              <p className="truncate text-sm font-semibold">{cardTitle}</p>
              {cardDescription && (
                <p className="line-clamp-2 text-xs text-muted-foreground">{cardDescription}</p>
              )}
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Resultado de busca (Google)</p>
          <div className="min-w-0 rounded-xl border border-border/60 p-4">
            <div className="mb-1 flex items-center gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted">
                <SearchIcon className="size-3 text-muted-foreground" />
              </span>
              <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                {request.finalUrl}
              </span>
            </div>
            <p className="truncate text-lg text-[#1a0dab] dark:text-[#8ab4f8]">{serpTitle}</p>
            <p className="line-clamp-2 text-sm text-muted-foreground">{serpDescription}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
