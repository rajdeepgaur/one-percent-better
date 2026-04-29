"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { EntryCard } from "@/components/progress/entry-card";
import { Button } from "@/components/ui/button";
import { AppApiError, fetchFocusAreaDetail } from "@/lib/app-api";

type FocusAreaDetailScreenProps = {
  focusAreaId: string;
};

export function FocusAreaDetailScreen({ focusAreaId }: FocusAreaDetailScreenProps) {
  const router = useRouter();

  const query = useQuery({
    queryKey: ["focus-area", focusAreaId],
    queryFn: () => fetchFocusAreaDetail(focusAreaId),
  });

  useEffect(() => {
    if (query.error instanceof AppApiError && query.error.code === "SESSION_EXPIRED") {
      router.replace("/");
    }
  }, [query.error, router]);

  if (query.isLoading) {
    return (
      <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
        <div className="mx-auto flex w-full max-w-md flex-col gap-4">
          <div className="h-28 animate-pulse rounded-2xl border border-line bg-card" />
          <div className="h-20 animate-pulse rounded-2xl border border-line bg-surface" />
          <div className="h-64 animate-pulse rounded-2xl border border-line bg-card" />
        </div>
      </main>
    );
  }

  if (!query.data) {
    return (
      <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-line bg-card p-5 text-sm text-muted">
          We couldn&apos;t load this Focus Area right now.
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background px-5 py-8 sm:px-8">
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">
        <Button asChild variant="outline" className="h-9 rounded-lg border-line bg-card">
          <Link href="/app/journey">Back to My Journey</Link>
        </Button>

        <section className="rounded-2xl border border-line bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Focus Area</p>
          <h1 className="mt-2 text-2xl font-semibold text-foreground">{query.data.title}</h1>
          {query.data.why ? <p className="mt-2 text-sm text-muted">{query.data.why}</p> : null}
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <p className="rounded-lg border border-line bg-surface px-3 py-2 text-muted">
              {query.data.momentum}
            </p>
            <p className="rounded-lg border border-line bg-surface px-3 py-2 text-muted">
              {query.data.progressLogs} logs
            </p>
            <p className="rounded-lg border border-line bg-surface px-3 py-2 text-muted">
              {query.data.daysActive} active days
            </p>
            <p className="rounded-lg border border-line bg-surface px-3 py-2 text-muted">
              Last worked on {query.data.lastWorkedOnLabel}
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="text-base font-semibold text-foreground">Related Progress Entries</h2>
          {query.data.entries.length === 0 ? (
            <p className="mt-3 text-sm text-muted">
              No entries linked yet. Connect your next check-in to this Focus Area.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {query.data.entries.map((entry) => (
                <EntryCard
                  key={entry.id}
                  dateLabel={entry.dateLabel}
                  content={entry.content}
                  category={entry.category}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
