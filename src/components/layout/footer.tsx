import { CircleUserIcon } from "lucide-react";

const GITHUB_PROFILE_URL = "https://github.com/kkaua05";

/** Site footer. */
export function Footer() {
  return (
    <footer data-print-hide className="w-full border-t border-border/60 py-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-3 px-4 text-center sm:flex-row sm:justify-between sm:px-6 sm:text-left">
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">MetaLens</p>
          <p className="text-xs text-muted-foreground">
            A pontuação é estimada e transparente — não é a nota oficial do Google.
          </p>
        </div>
        <a
          href={GITHUB_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <CircleUserIcon className="size-3.5" />
          github.com/kkaua05
        </a>
      </div>
    </footer>
  );
}