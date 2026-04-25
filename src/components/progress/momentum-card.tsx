type MomentumCardProps = {
  momentumLabel: string;
  lastSevenDaysCount: number;
};

export function MomentumCard({
  momentumLabel,
  lastSevenDaysCount,
}: MomentumCardProps) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Momentum</p>
      <h2 className="mt-2 text-2xl font-semibold text-brand-strong">{momentumLabel}</h2>
      <p className="mt-2 text-sm text-muted">
        You&apos;ve shown up {lastSevenDaysCount} of the last 7 days.
      </p>
      <p className="mt-1 text-sm text-muted">Small progress compounds when you keep returning.</p>
    </section>
  );
}
