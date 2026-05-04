"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { TimezoneCapture } from "@/components/check-in/timezone-capture";
import { ConsistencyHeatmap } from "@/components/progress/consistency-heatmap";
import { JournalTimeline } from "@/components/progress/journal-timeline";
import { MomentumCard } from "@/components/progress/momentum-card";
import { ProfileHeader } from "@/components/progress/profile-header";
import { StatsCards } from "@/components/progress/stats-cards";
import { FocusAreasPanel } from "@/components/focus-areas/focus-areas-panel";
import { AppApiError, fetchJourneyData } from "@/lib/app-api";

type JourneyScreenProps = {
  initialSection?: "journal" | "focus-areas";
};

export function JourneyScreen({ initialSection = "journal" }: JourneyScreenProps) {
  const router = useRouter();
  const [section, setSection] = useState<"journal" | "focus-areas">(initialSection);

  const query = useQuery({
    queryKey: ["tab", "journey"],
    queryFn: fetchJourneyData,
  });

  useEffect(() => {
    if (query.error instanceof AppApiError && query.error.code === "SESSION_EXPIRED") {
      router.replace("/");
    }
  }, [query.error, router]);

  const setSectionAndUrl = (nextSection: "journal" | "focus-areas") => {
    setSection(nextSection);

    const queryString = nextSection === "focus-areas" ? "?section=focus-areas" : "";
    router.replace(`/app/journey${queryString}`, { scroll: false });
  };

  if (query.isLoading) {
    return (
      <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
        <div className="mx-auto flex w-full max-w-md flex-col gap-5">
          <div className="h-24 animate-pulse rounded-2xl border border-line bg-card" />
          <div className="h-36 animate-pulse rounded-2xl border border-line bg-card" />
          <div className="h-44 animate-pulse rounded-2xl border border-line bg-card" />
          <div className="h-48 animate-pulse rounded-2xl border border-line bg-card" />
        </div>
      </main>
    );
  }

  if (!query.data) {
    return (
      <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-line bg-card p-5 text-sm text-muted">
          We couldn&apos;t load your journey right now. Try again in a moment.
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
      <TimezoneCapture currentTimezone={query.data.timeZone} />
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <section className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Journey</p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">Your Journey</h1>
          <p className="mt-1 text-sm text-muted">Look how far you&apos;ve come.</p>
        </section>

        <section className="rounded-xl border border-line bg-card p-1">
          <div className="grid grid-cols-2 gap-1 text-sm">
            <button
              type="button"
              onClick={() => setSectionAndUrl("journal")}
              className={`rounded-lg px-3 py-2 font-medium transition-colors ${
                section === "journal"
                  ? "bg-accent text-brand-strong"
                  : "text-muted hover:bg-surface"
              }`}
            >
              Journal
            </button>
            <button
              type="button"
              onClick={() => setSectionAndUrl("focus-areas")}
              className={`rounded-lg px-3 py-2 font-medium transition-colors ${
                section === "focus-areas"
                  ? "bg-accent text-brand-strong"
                  : "text-muted hover:bg-surface"
              }`}
            >
              Focus Areas
            </button>
          </div>
        </section>

        {section === "journal" ? (
          <>
            <ProfileHeader
              name={query.data.name}
              joinedLabel={query.data.joinedLabel}
              currentStreak={query.data.stats.currentStreak}
            />

            <StatsCards stats={query.data.stats} />

            <MomentumCard
              momentumLabel={query.data.momentumLabel}
              lastSevenDaysCount={query.data.stats.weeklyCheckedInDays}
            />

            <ConsistencyHeatmap cells={query.data.heatmapCells} />

            <JournalTimeline entries={query.data.timelineEntries} />
          </>
        ) : (
          <FocusAreasPanel focusAreas={query.data.focusAreas} />
        )}
      </div>
    </main>
  );
}
