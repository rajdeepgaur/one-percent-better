import { DateTime } from "luxon";

import { resolveTimeZone } from "@/lib/timezone";

export type StatsSummary = {
  currentStreak: number;
  longestStreak: number;
  totalEntries: number;
  activeDays: number;
  weeklyCheckedInDays: number;
  weeklyTotalDays: number;
  weeklyConsistencyPercent: number;
  monthlyCheckedInDays: number;
  monthlyTotalDays: number;
  monthlyConsistencyPercent: number;
};

export function getProfileDateLabel(
  localDateIso: string,
  timeZone: string,
  todayIso: string
) {
  const zone = resolveTimeZone(timeZone);

  if (localDateIso === todayIso) {
    return "Today";
  }

  const yesterdayIso = DateTime.fromISO(todayIso, { zone })
    .minus({ days: 1 })
    .toISODate();

  if (localDateIso === yesterdayIso) {
    return "Yesterday";
  }

  return DateTime.fromISO(localDateIso, { zone }).toFormat("LLL d");
}

export function buildStatsSummary(params: {
  currentStreak: number;
  longestStreak: number;
  totalEntries: number;
  activeDays: number;
  weeklyCheckedInDays: number;
  monthlyCheckedInDays: number;
  monthlyTotalDays: number;
}) {
  const weeklyTotalDays = 7;

  return {
    currentStreak: params.currentStreak,
    longestStreak: params.longestStreak,
    totalEntries: params.totalEntries,
    activeDays: params.activeDays,
    weeklyCheckedInDays: params.weeklyCheckedInDays,
    weeklyTotalDays,
    weeklyConsistencyPercent: toPercent(params.weeklyCheckedInDays, weeklyTotalDays),
    monthlyCheckedInDays: params.monthlyCheckedInDays,
    monthlyTotalDays: params.monthlyTotalDays,
    monthlyConsistencyPercent: toPercent(
      params.monthlyCheckedInDays,
      params.monthlyTotalDays
    ),
  } satisfies StatsSummary;
}

type HeatmapCell = {
  date: string;
  isCheckedIn: boolean;
  isToday: boolean;
};

export function buildHeatmapCells(
  checkedInDates: Set<string>,
  timeZone: string,
  days = 56
) {
  const zone = resolveTimeZone(timeZone);
  const today = DateTime.now().setZone(zone).startOf("day");
  const cells: HeatmapCell[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = today.minus({ days: offset }).toISODate()!;
    cells.push({
      date,
      isCheckedIn: checkedInDates.has(date),
      isToday: offset === 0,
    });
  }

  return cells;
}

export function getMomentumLabel(lastSevenDaysCount: number) {
  if (lastSevenDaysCount >= 6) {
    return "Strong";
  }

  if (lastSevenDaysCount >= 4) {
    return "Steady";
  }

  return "Building";
}

function toPercent(checkedInDays: number, totalDays: number) {
  if (totalDays <= 0) {
    return 0;
  }

  return Math.round((checkedInDays / totalDays) * 100);
}
