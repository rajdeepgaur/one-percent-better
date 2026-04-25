import type { ReactNode } from "react";

type DailyCheckInCardProps = {
  children: ReactNode;
};

export function DailyCheckInCard({ children }: DailyCheckInCardProps) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Daily Check-In</p>
      <h1 className="mt-2 text-2xl font-semibold leading-tight text-foreground">
        How did you get 1% better today?
      </h1>
      <div className="mt-5">{children}</div>
    </section>
  );
}