"use client";

import { useEffect, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePathname } from "next/navigation";

import { BottomTabNav } from "@/components/app/bottom-tab-nav";
import { fetchJourneyData, fetchProfileData } from "@/lib/app-api";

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

  // Prefetch Journey and Profile in the background AFTER Today screen mounts
  // This ensures Today gets full network bandwidth for initial load
  useEffect(() => {
    const prefetchOtherTabs = () => {
      queryClient.prefetchQuery({
        queryKey: ["tab", "journey"],
        queryFn: fetchJourneyData,
      });
      queryClient.prefetchQuery({
        queryKey: ["tab", "profile"],
        queryFn: fetchProfileData,
      });
    };

    // Use requestIdleCallback to defer prefetch until browser is idle
    // Falls back to setTimeout for browsers without requestIdleCallback support
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(prefetchOtherTabs, { timeout: 2000 });
      return () => cancelIdleCallback(id);
    } else {
      const timeoutId = setTimeout(prefetchOtherTabs, 500);
      return () => clearTimeout(timeoutId);
    }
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
