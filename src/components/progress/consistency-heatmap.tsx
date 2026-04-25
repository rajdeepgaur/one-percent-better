import { cn } from "@/lib/utils";

type HeatmapCell = {
  date: string;
  isCheckedIn: boolean;
  isToday: boolean;
};

type ConsistencyHeatmapProps = {
  cells: HeatmapCell[];
};

export function ConsistencyHeatmap({ cells }: ConsistencyHeatmapProps) {
  return (
    <section className="rounded-2xl border border-line bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">Consistency Heatmap</h2>
        <p className="text-xs text-muted">Last 8 weeks</p>
      </div>

      <div className="mt-4 grid grid-cols-8 gap-1.5">
        {cells.map((cell) => (
          <div
            key={cell.date}
            title={cell.date}
            aria-label={cell.date}
            className={cn(
              "aspect-square rounded-[6px] border",
              cell.isCheckedIn
                ? "border-brand/40 bg-brand/70"
                : "border-line/60 bg-surface",
              cell.isToday ? "ring-2 ring-brand/30" : ""
            )}
          />
        ))}
      </div>

      <div className="mt-3 flex items-center gap-3 text-xs text-muted">
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm border border-line bg-surface" />
          No check-in
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="size-2 rounded-sm border border-brand/40 bg-brand/70" />
          Checked in
        </span>
      </div>
    </section>
  );
}
