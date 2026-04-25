type RecentEntry = {
  id: string;
  content: string;
  category: string | null;
  local_entry_date: string;
};

type RecentEntriesProps = {
  entries: RecentEntry[];
};

export function RecentEntries({ entries }: RecentEntriesProps) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <h2 className="text-base font-semibold text-foreground">Recent Entries</h2>
      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Your first check-in will show up here.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-xl border border-line bg-surface p-3">
              <p className="text-sm text-foreground">{entry.content}</p>
              <p className="mt-2 text-xs text-muted">
                {entry.local_entry_date}
                {entry.category ? ` • ${entry.category}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}