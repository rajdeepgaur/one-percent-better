type ProfileHeaderProps = {
  name: string;
  joinedLabel?: string;
  currentStreak: number;
};

export function ProfileHeader({ name, joinedLabel, currentStreak }: ProfileHeaderProps) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Progress Hub</p>
      <h1 className="mt-2 text-2xl font-semibold text-foreground">{name}</h1>
      {joinedLabel ? <p className="mt-1 text-sm text-muted">Joined {joinedLabel}</p> : null}

      <div className="mt-4 inline-flex items-center rounded-full bg-accent px-3 py-1 text-sm font-semibold text-brand-strong">
        🔥 {currentStreak} Day Streak
      </div>
      <p className="mt-3 text-sm text-muted">Keep compounding.</p>
    </section>
  );
}
