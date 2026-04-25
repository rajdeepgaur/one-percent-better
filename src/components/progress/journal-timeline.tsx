import { EntryCard } from "@/components/progress/entry-card";

type TimelineEntry = {
  id: string;
  dateLabel: string;
  content: string;
  category: string | null;
};

type JournalTimelineProps = {
  entries: TimelineEntry[];
};

export function JournalTimeline({ entries }: JournalTimelineProps) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <h2 className="text-base font-semibold text-foreground">Progress Journal</h2>

      {entries.length === 0 ? (
        <p className="mt-3 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
          Your journey starts with today. Small progress compounds.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {entries.map((entry) => (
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
  );
}
