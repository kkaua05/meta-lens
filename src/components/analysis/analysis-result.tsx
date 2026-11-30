import type { WebsiteAnalysis } from "@/types/analysis";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ExportActions } from "./export-actions";
import { GeneralOverview } from "./general-overview";
import { ScoreCard } from "./score-card";
import { SocialPreview } from "./social-preview";
import { SeoSection } from "./seo-section";
import { SocialSection } from "./social-section";
import { StructureSection } from "./structure-section";
import { ImagesSection } from "./images-section";
import { LinksSection } from "./links-section";
import { TechnicalSection } from "./technical-section";

interface AnalysisResultProps {
  result: WebsiteAnalysis;
}

/** Full analysis result layout: score + overview + detailed sections. */
export function AnalysisResult({ result }: AnalysisResultProps) {
  return (
    <div className="mt-10 grid w-full gap-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="flex justify-end">
        <ExportActions result={result} />
      </div>

      <Card>
        <CardContent className="flex flex-col items-center gap-6 lg:flex-row lg:items-stretch">
          <div className="flex shrink-0 items-center justify-center lg:pr-6">
            <ScoreCard score={result.score} />
          </div>
          <Separator orientation="horizontal" className="lg:hidden" />
          <Separator orientation="vertical" className="hidden self-stretch lg:block" />
          <div className="flex w-full items-center lg:pl-6">
            <GeneralOverview request={result.request} />
          </div>
        </CardContent>
      </Card>

      <SocialPreview metadata={result.metadata} social={result.social} request={result.request} />

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <SeoSection metadata={result.metadata} seo={result.seo} />
        <SocialSection social={result.social} />
        <StructureSection headings={result.headings} />
        <ImagesSection images={result.images} />
        <LinksSection links={result.links} />
        <TechnicalSection
          technical={result.technical}
          structuredData={result.structuredData}
          robotsTxt={result.robotsTxt}
        />
      </div>
    </div>
  );
}