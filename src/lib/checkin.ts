import { diffLocalDays } from "@/lib/timezone";

export const CHECKIN_CATEGORIES = [
  "Learning",
  "Fitness",
  "Career",
  "Personal Growth",
] as const;

export type CheckInCategory = (typeof CHECKIN_CATEGORIES)[number];

export function isCheckInCategory(value: string | null | undefined): value is CheckInCategory {
  if (!value) {
    return false;
  }

  return CHECKIN_CATEGORIES.includes(value as CheckInCategory);
}

type StreakSeed = {
  currentStreak: number;
  longestStreak: number;
  lastEntryDate: string | null;
};

export function calculateNextStreak(
  seed: StreakSeed,
  todayLocalDate: string,
  timeZone: string
) {
  if (!seed.lastEntryDate) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(1, seed.longestStreak),
      lastEntryDate: todayLocalDate,
    };
  }

  const dayDelta = diffLocalDays(seed.lastEntryDate, todayLocalDate, timeZone);

  if (dayDelta <= 0) {
    return {
      currentStreak: seed.currentStreak,
      longestStreak: seed.longestStreak,
      lastEntryDate: seed.lastEntryDate,
    };
  }

  if (dayDelta === 1) {
    const nextCurrent = seed.currentStreak + 1;
    return {
      currentStreak: nextCurrent,
      longestStreak: Math.max(seed.longestStreak, nextCurrent),
      lastEntryDate: todayLocalDate,
    };
  }

  return {
    currentStreak: 1,
    longestStreak: Math.max(seed.longestStreak, 1),
    lastEntryDate: todayLocalDate,
  };
}