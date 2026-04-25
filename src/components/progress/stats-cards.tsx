import type { StatsSummary } from "@/lib/progress-hub";

type StatsCardsProps = {
  stats: StatsSummary;
};

const statsMeta = [
  { key: "currentStreak", label: "Current Streak", suffix: "days" },
  { key: "longestStreak", label: "Longest Streak", suffix: "days" },
  { key: "totalEntries", label: "Entries Logged", suffix: "" },
  { key: "activeDays", label: "Active Days", suffix: "" },
] as const;

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <section className="grid grid-cols-2 gap-3">
      {statsMeta.map((item) => {
        const value = stats[item.key];

        return (
          <article key={item.key} className="rounded-2xl border border-line bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {item.label}
            </p>
            <p className="mt-2 text-2xl font-semibold text-foreground">
              {value}
              {item.suffix ? <span className="ml-1 text-sm text-muted">{item.suffix}</span> : null}
            </p>
          </article>
        );
      })}

      <article className="col-span-2 rounded-2xl border border-line bg-surface p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Weekly Consistency</p>
        <p className="mt-2 text-xl font-semibold text-foreground">
          {stats.weeklyCheckedInDays}/{stats.weeklyTotalDays} days
        </p>
        <p className="mt-1 text-sm text-muted">{stats.weeklyConsistencyPercent}% this week</p>
      </article>

      <article className="col-span-2 rounded-2xl border border-line bg-surface p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Monthly Consistency</p>
        <p className="mt-2 text-xl font-semibold text-foreground">
          {stats.monthlyCheckedInDays}/{stats.monthlyTotalDays} days
        </p>
        <p className="mt-1 text-sm text-muted">{stats.monthlyConsistencyPercent}% this month</p>
      </article>
    </section>
  );
}
