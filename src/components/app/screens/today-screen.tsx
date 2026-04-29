"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { DailyCheckInCard } from "@/components/check-in/daily-checkin-card";
import { EntryForm } from "@/components/check-in/entry-form";
import { RecentEntries } from "@/components/check-in/recent-entries";
import { StreakHeader } from "@/components/check-in/streak-header";
import { SuccessState } from "@/components/check-in/success-state";
import { TimezoneCapture } from "@/components/check-in/timezone-capture";
import { AppApiError, fetchTodayData } from "@/lib/app-api";

export function TodayScreen() {
  const router = useRouter();

  const query = useQuery({
    queryKey: ["tab", "today"],
    queryFn: fetchTodayData,
  });

  useEffect(() => {
    if (query.error instanceof AppApiError && query.error.code === "SESSION_EXPIRED") {
      router.replace("/");
    }
  }, [query.error, router]);

  if (query.isLoading) {
    return (
      <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
        <div className="mx-auto flex w-full max-w-md flex-col gap-5">
          <div className="h-28 animate-pulse rounded-2xl border border-line bg-card" />
          <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-44 animate-pulse rounded-2xl border border-line bg-card" />
        </div>
      </main>
    );
  }

  if (!query.data) {
    return (
      <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-line bg-card p-5 text-sm text-muted">
          We couldn&apos;t load today right now. Try again in a moment.
        </div>
      </main>
    );
  }

  const isCompleted = Boolean(query.data.todayEntry);

  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
      <TimezoneCapture currentTimezone={query.data.timeZone} />
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <section className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Today</p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">
            How did you get 1% better today?
          </h1>
          <p className="mt-1 text-sm text-muted">Small progress compounds.</p>
        </section>

        <StreakHeader
          displayDate={query.data.displayDate}
          currentStreak={query.data.currentStreak}
        />

        <DailyCheckInCard>
          {isCompleted && query.data.todayEntry ? (
            <SuccessState
              mode="completed"
              entryContent={query.data.todayEntry.content}
              streak={query.data.currentStreak}
              category={query.data.todayEntry.category}
            />
          ) : (
            <EntryForm focusAreas={query.data.focusAreas} />
          )}
        </DailyCheckInCard>

        <RecentEntries entries={query.data.recentEntries} />
      </div>
    </main>
  );
}
