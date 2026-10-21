export class AppApiError extends Error {
  constructor(public code: "SESSION_EXPIRED" | "REQUEST_FAILED") {
    super(code);
  }
}

export type TodayData = {
  timeZone: string;
  displayDate: string;
  currentStreak: number;
  todayEntry: { id: string; content: string; category: string | null } | null;
  recentEntries: Array<{
    id: string;
    content: string;
    category: string | null;
    local_entry_date: string;
  }>;
  focusAreas: Array<{
    id: string;
    title: string;
  }>;
};

export type FocusAreaSummary = {
  id: string;
  title: string;
  why: string | null;
  status: "active" | "paused" | "completed";
  progressLogs: number;
  momentum: "Low Momentum" | "Steady Momentum" | "Strong Momentum";
  lastWorkedOnLabel: string;
};

export type JourneyData = {
  timeZone: string;
  stats: {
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
  momentumLabel: string;
  name: string;
  joinedLabel?: string;
  heatmapCells: Array<{ date: string; isCheckedIn: boolean; isToday: boolean }>;
  timelineEntries: Array<{
    id: string;
    dateLabel: string;
    content: string;
    category: string | null;
  }>;
  focusAreas: FocusAreaSummary[];
};

export type FocusAreaDetail = {
  id: string;
  title: string;
  why: string | null;
  status: "active" | "paused" | "completed" | "archived";
  momentum: "Low Momentum" | "Steady Momentum" | "Strong Momentum";
  progressLogs: number;
  daysActive: number;
  lastWorkedOnLabel: string;
  entries: Array<{
    id: string;
    content: string;
    category: string | null;
    localEntryDate: string;
    dateLabel: string;
  }>;
};

export type ProfileData = {
  displayName: string;
  email: string;
  joinedLabel: string;
};

// Shared by server prefetching and client useQuery — they must match for hydration to work.
export const queryKeys = {
  today: ["tab", "today"] as const,
  journey: ["tab", "journey"] as const,
  profile: ["tab", "profile"] as const,
  focusArea: (focusAreaId: string) => ["focus-area", focusAreaId] as const,
};

export async function fetchTodayData() {
  return fetchTabData<TodayData>("/api/app/today");
}

export async function fetchJourneyData() {
  return fetchTabData<JourneyData>("/api/app/journey");
}

export async function fetchProfileData() {
  return fetchTabData<ProfileData>("/api/app/profile");
}

export async function fetchFocusAreaDetail(focusAreaId: string) {
  return fetchTabData<FocusAreaDetail>(`/api/app/focus-areas/${focusAreaId}`);
}

async function fetchTabData<T>(url: string) {
  const response = await fetch(url, {
    method: "GET",
  });

  const payload = (await response.json().catch(() => null)) as
    | { status?: string; data?: T }
    | null;

  if (response.status === 401 || payload?.status === "session_expired") {
    throw new AppApiError("SESSION_EXPIRED");
  }

  if (!response.ok || payload?.status !== "ok" || !payload.data) {
    throw new AppApiError("REQUEST_FAILED");
  }

  return payload.data;
}
