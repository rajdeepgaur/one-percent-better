import { CheckCircle2 } from "lucide-react";

type SuccessStateProps = {
  entryContent: string;
  streak: number;
  category?: string | null;
  mode: "success" | "completed";
};

export function SuccessState({
  entryContent,
  streak,
  category,
  mode,
}: SuccessStateProps) {
  const heading =
    mode === "success" ? "Nice. You showed up today." : "You checked in today.";

  const body =
    mode === "success"
      ? "You got 1% better today. Keep the momentum rolling."
      : "Today is complete. Come back tomorrow for your next 1% win.";

  return (
    <div className="space-y-4 rounded-xl border border-brand/20 bg-card p-4">
      <div className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-brand-strong">
        <CheckCircle2 className="size-4" aria-hidden="true" />
        {heading}
      </div>
      <p className="text-sm text-muted">{body}</p>

      <div className="rounded-lg border border-line bg-surface p-3">
        <p className="text-sm text-foreground">{entryContent}</p>
        {category ? <p className="mt-2 text-xs text-muted">{category}</p> : null}
      </div>

      <p className="text-sm font-semibold text-brand-strong">🔥 {streak} day streak</p>
    </div>
  );
}