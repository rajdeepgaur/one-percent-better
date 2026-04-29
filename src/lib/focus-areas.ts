import { DateTime } from "luxon";

import { resolveTimeZone } from "@/lib/timezone";

export type FocusMomentum = "Low Momentum" | "Steady Momentum" | "Strong Momentum";

export function getFocusMomentumLabel(recentActiveDays: number): FocusMomentum {
  if (recentActiveDays >= 4) {
    return "Strong Momentum";
  }

  if (recentActiveDays >= 2) {
    return "Steady Momentum";
  }

  return "Low Momentum";
}

export function getRecentActiveDaysCount(localDates: string[], timeZone: string) {
  const zone = resolveTimeZone(timeZone);
  const today = DateTime.now().setZone(zone).startOf("day");
  const cutoff = today.minus({ days: 6 });

  const distinct = new Set(localDates);

  let count = 0;
  distinct.forEach((localDate) => {
    const date = DateTime.fromISO(localDate, { zone }).startOf("day");
    if (date >= cutoff && date <= today) {
      count += 1;
    }
  });

  return count;
}

export function formatLocalDateLabel(localDateIso: string | null, timeZone: string) {
  if (!localDateIso) {
    return "Not yet";
  }

  const zone = resolveTimeZone(timeZone);
  const today = DateTime.now().setZone(zone).toISODate();
  const yesterday = DateTime.now().setZone(zone).minus({ days: 1 }).toISODate();

  if (localDateIso === today) {
    return "Today";
  }

  if (localDateIso === yesterday) {
    return "Yesterday";
  }

  return DateTime.fromISO(localDateIso, { zone }).toFormat("LLL d");
}
