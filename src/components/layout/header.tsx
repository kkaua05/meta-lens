"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { MoonIcon, SunIcon, SearchIcon, CodeXmlIcon } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const REPO_URL = "https://github.com/kkaua05/meta-lens";

/** Site header with brand, repo link, and theme toggle. */
export function Header() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <header
      data-print-hide
      className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold">
          <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <SearchIcon className="size-4" />
          </span>
          <span className="text-lg tracking-tight">MetaLens</span>
        </Link>

        <div className="flex items-center gap-1">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Ver código-fonte no GitHub"
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
          >
            <CodeXmlIcon className="size-4" />
          </a>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Alternar tema"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          >
            <SunIcon className="size-4 dark:hidden" />
            <MoonIcon className="hidden size-4 dark:block" />
          </Button>
        </div>
      </div>
    </header>
  );
}