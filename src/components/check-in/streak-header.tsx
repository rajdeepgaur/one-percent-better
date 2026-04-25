import { Flame } from "lucide-react";

type StreakHeaderProps = {
  displayDate: string;
  currentStreak: number;
};

export function StreakHeader({ displayDate, currentStreak }: StreakHeaderProps) {
  return (
    <header className="rounded-2xl border border-line bg-card p-5">
      <p className="text-sm text-muted">{displayDate}</p>
      <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-sm font-semibold text-brand-strong">
        <Flame className="size-4" aria-hidden="true" />
        {currentStreak} day streak
      </div>
      <p className="mt-3 text-sm text-muted">Any progress counts. Show up and keep moving.</p>
    </header>
  );
}