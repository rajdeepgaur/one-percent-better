type EntryCardProps = {
  dateLabel: string;
  content: string;
  category: string | null;
};

export function EntryCard({ dateLabel, content, category }: EntryCardProps) {
  return (
    <article className="rounded-xl border border-line bg-surface p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{dateLabel}</p>
      <p className="mt-2 text-sm leading-relaxed text-foreground">{content}</p>
      {category ? (
        <p className="mt-3 inline-flex rounded-full border border-line bg-card px-2 py-0.5 text-xs text-muted">
          {category}
        </p>
      ) : null}
    </article>
  );
}
