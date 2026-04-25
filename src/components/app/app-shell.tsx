"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePathname } from "next/navigation";

import { BottomTabNav } from "@/components/app/bottom-tab-nav";
import { fetchJourneyData, fetchProfileData, fetchTodayData } from "@/lib/app-api";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            gcTime: 10 * 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      })
  );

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
    queryClient.prefetchQuery({
      queryKey: ["tab", "today"],
      queryFn: fetchTodayData,
    });
    queryClient.prefetchQuery({
      queryKey: ["tab", "journey"],
      queryFn: fetchJourneyData,
    });
    queryClient.prefetchQuery({
      queryKey: ["tab", "profile"],
      queryFn: fetchProfileData,
    });
  }, [queryClient]);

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
