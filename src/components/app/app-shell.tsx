"use client";

import { useEffect, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { usePathname } from "next/navigation";

import { BottomTabNav } from "@/components/app/bottom-tab-nav";
import { getQueryClient } from "@/lib/query-client";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const queryClient = getQueryClient();

  useEffect(() => {
    const key = `tab-scroll:${pathname}`;
    const stored = sessionStorage.getItem(key);

    if (!stored) {
      return;
    }

    const y = Number(stored);
    if (!Number.isNaN(y)) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: y, behavior: "auto" });
      });
    }
  }, [pathname]);

  useEffect(() => {
    return () => {
      sessionStorage.setItem(`tab-scroll:${pathname}`, String(window.scrollY));
    };
  }, [pathname]);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="relative min-h-screen pb-24">
        <header className="sticky top-0 z-30 border-b border-line/70 bg-background/85 backdrop-blur">
          <div className="mx-auto flex w-full max-w-md items-center px-5 py-3 sm:px-8">
            <div>
              <p className="text-sm font-semibold tracking-wide text-brand-strong">1% Better</p>
              <p className="text-xs text-muted">Small progress compounds.</p>
            </div>
          </div>
        </header>
        {children}
        <BottomTabNav />
      </div>
    </QueryClientProvider>
  );
}
