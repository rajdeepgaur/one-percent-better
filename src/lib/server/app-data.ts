import type { User } from "@supabase/supabase-js";
import { DateTime } from "luxon";

import type {
  FocusAreaDetail,
  JourneyData,
  ProfileData,
  TodayData,
} from "@/lib/app-api";
import {
  formatLocalDateLabel,
  getFocusMomentumLabel,
  getRecentActiveDaysCount,
} from "@/lib/focus-areas";
import type { PendoVisitor } from "@/lib/pendo";
import {
  buildHeatmapCells,
  buildStatsSummary,
  getMomentumLabel,
  getProfileDateLabel,
} from "@/lib/progress-hub";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatTodayDisplay, getLocalDateIso, resolveTimeZone } from "@/lib/timezone";

// Server-only data loaders. Used by the API routes (client refetches) and by the
// tab pages (server prefetch + hydration), so both always return the same shape.

const TIMELINE_LIMIT = 30;

type SupabaseServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export type AuthedContext = {
  supabase: SupabaseServerClient;
  user: User;
};

export async function getAuthedContext(): Promise<AuthedContext | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return user ? { supabase, user } : null;
}

export async function getTodayData({ supabase, user }: AuthedContext): Promise<TodayData> {
  const [{ data: profile }, { data: streakRow }, { data: recentEntriesData }, { data: focusAreas }] =
    await Promise.all([
      supabase.from("profiles").select("timezone").eq("id", user.id).maybeSingle(),
      supabase.from("streaks").select("current_streak").eq("user_id", user.id).maybeSingle(),
      supabase
        .from("entries")
        .select("id, content, category, local_entry_date")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5),
      supabase
        .from("focus_areas")
        .select("id, title")
        .eq("user_id", user.id)
        .eq("status", "active")
        .order("created_at", { ascending: false }),
    ]);

  const timeZone = resolveTimeZone(profile?.timezone);
  const todayLocalDate = getLocalDateIso(timeZone);
  const displayDate = formatTodayDisplay(timeZone);

  // Depends on the profile's timezone, so it can't join the batch above.
  const { data: todayEntry } = await supabase
    .from("entries")
    .select("id, content, category")
    .eq("user_id", user.id)
    .eq("local_entry_date", todayLocalDate)
    .maybeSingle();

  return {
    timeZone,
    displayDate,
    currentStreak: streakRow?.current_streak || 0,
    todayEntry: todayEntry || null,
    recentEntries: recentEntriesData || [],
    focusAreas: focusAreas || [],
  };
}

export async function getJourneyData({ supabase, user }: AuthedContext): Promise<JourneyData> {
  const [{ data: profile }, { data: focusAreasRows }] = await Promise.all([
    supabase.from("profiles").select("name, timezone, created_at").eq("id", user.id).maybeSingle(),
    supabase
      .from("focus_areas")
      .select("id, title, why, status")
      .eq("user_id", user.id)
      .neq("status", "archived")
      .order("created_at", { ascending: false }),
  ]);

  const timeZone = resolveTimeZone(profile?.timezone);
  const todayLocalDate = getLocalDateIso(timeZone);
  const today = DateTime.fromISO(todayLocalDate, { zone: timeZone }).startOf("day");
  const weekStart = today.minus({ days: 6 }).toISODate()!;
  const monthStart = today.startOf("month").toISODate()!;
  const monthEnd = today.endOf("month").toISODate()!;
  const heatmapStart = today.minus({ days: 55 }).toISODate()!;

  const focusAreas = focusAreasRows || [];
  const focusAreaIds = focusAreas.map((focusArea) => focusArea.id);

  const [
    streakResult,
    totalEntriesResult,
    activeDaysResult,
    weeklyResult,
    monthlyResult,
    heatmapResult,
    timelineResult,
    linkedResult,
  ] = await Promise.all([
    supabase
      .from("streaks")
      .select("current_streak, longest_streak")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("entries")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
    supabase
      .from("entries")
      .select("local_entry_date")
      .eq("user_id", user.id)
      .not("local_entry_date", "is", null),
    supabase
      .from("entries")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("local_entry_date", weekStart)
      .lte("local_entry_date", todayLocalDate),
    supabase
      .from("entries")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("local_entry_date", monthStart)
      .lte("local_entry_date", monthEnd),
    supabase
      .from("entries")
      .select("local_entry_date")
      .eq("user_id", user.id)
      .gte("local_entry_date", heatmapStart)
      .lte("local_entry_date", todayLocalDate),
    supabase
      .from("entries")
      .select("id, content, category, local_entry_date")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(TIMELINE_LIMIT),
    focusAreaIds.length > 0
      ? supabase
          .from("entries")
          .select("local_entry_date, entry_focus_areas!inner(focus_area_id)")
          .eq("user_id", user.id)
          .in("entry_focus_areas.focus_area_id", focusAreaIds)
      : Promise.resolve({ data: [] }),
  ]);

  const currentStreak = streakResult.data?.current_streak || 0;
  const longestStreak = streakResult.data?.longest_streak || 0;
  const totalEntries = totalEntriesResult.count || 0;
  const activeDays = new Set(
    (activeDaysResult.data || []).map((row) => row.local_entry_date)
  ).size;
  const weeklyCheckedInDays = weeklyResult.count || 0;
  const monthlyCheckedInDays = monthlyResult.count || 0;

  const stats = buildStatsSummary({
    currentStreak,
    longestStreak,
    totalEntries,
    activeDays,
    weeklyCheckedInDays,
    monthlyCheckedInDays,
    monthlyTotalDays: today.daysInMonth || 30,
  });

  const heatmapDateSet = new Set(
    (heatmapResult.data || []).map((row) => row.local_entry_date)
  );
  const heatmapCells = buildHeatmapCells(heatmapDateSet, timeZone);
  const momentumLabel = getMomentumLabel(weeklyCheckedInDays);
  const name =
    profile?.name ||
    user.user_metadata.full_name ||
    user.user_metadata.name ||
    user.email ||
    "You";

  const joinedLabel = profile?.created_at
    ? DateTime.fromISO(profile.created_at, { zone: "utc" })
        .setZone(timeZone)
        .toFormat("LLL yyyy")
    : undefined;

  const timelineEntries = (timelineResult.data || []).map((entry) => ({
    id: entry.id,
    dateLabel: getProfileDateLabel(entry.local_entry_date, timeZone, todayLocalDate),
    content: entry.content,
    category: entry.category,
  }));

  const linkedRows = (linkedResult.data || []) as Array<{
    local_entry_date: string;
    entry_focus_areas:
      | {
          focus_area_id: string;
        }
      | Array<{
          focus_area_id: string;
        }>;
  }>;

  const byFocusArea = new Map<string, string[]>();
  linkedRows.forEach((row) => {
    const links = Array.isArray(row.entry_focus_areas)
      ? row.entry_focus_areas
      : [row.entry_focus_areas];

    links.forEach((link) => {
      const existing = byFocusArea.get(link.focus_area_id) || [];
      existing.push(row.local_entry_date);
      byFocusArea.set(link.focus_area_id, existing);
    });
  });

  const focusAreaSummaries = focusAreas.map((focusArea) => {
    const dates = byFocusArea.get(focusArea.id) || [];
    const recentActiveDays = getRecentActiveDaysCount(dates, timeZone);
    const lastWorkedOn = dates.length > 0 ? [...dates].sort().at(-1) || null : null;

    return {
      id: focusArea.id,
      title: focusArea.title,
      why: focusArea.why,
      status: focusArea.status,
      progressLogs: dates.length,
      momentum: getFocusMomentumLabel(recentActiveDays),
      lastWorkedOnLabel: formatLocalDateLabel(lastWorkedOn, timeZone),
    };
  });

  return {
    timeZone,
    stats,
    momentumLabel,
    name,
    joinedLabel,
    heatmapCells,
    timelineEntries,
    focusAreas: focusAreaSummaries,
  };
}

export async function getProfileData({ supabase, user }: AuthedContext): Promise<ProfileData> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("name, email, timezone, created_at")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    profile?.name ||
    user.user_metadata.full_name ||
    user.user_metadata.name ||
    "1% Better Member";
  const email = profile?.email || user.email || "";
  const timeZone = resolveTimeZone(profile?.timezone);
  const joinedLabel = profile?.created_at
    ? DateTime.fromISO(profile.created_at, { zone: "utc" })
        .setZone(timeZone)
        .toLocaleString(DateTime.DATE_MED)
    : "Recently";

  return {
    displayName,
    email,
    joinedLabel,
  };
}

export async function getPendoVisitor({ supabase, user }: AuthedContext): Promise<PendoVisitor> {
  const [{ data: profile }, { data: streak }] = await Promise.all([
    supabase
      .from("profiles")
      .select("email, name, timezone, created_at, updated_at")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("streaks")
      .select("current_streak, longest_streak, last_entry_date")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  return {
    id: user.id,
    email: profile?.email || user.email || undefined,
    full_name:
      profile?.name || user.user_metadata.full_name || user.user_metadata.name || undefined,
    timezone: profile?.timezone || undefined,
    createdAt: profile?.created_at || undefined,
    updatedAt: profile?.updated_at || undefined,
    currentStreak: streak?.current_streak || 0,
    longestStreak: streak?.longest_streak || 0,
    lastEntryDate: streak?.last_entry_date || undefined,
  };
}

export async function getFocusAreaDetail(
  { supabase, user }: AuthedContext,
  focusAreaId: string
): Promise<FocusAreaDetail | null> {
  const [{ data: profile }, { data: focusArea }, { data: entryRows }] = await Promise.all([
    supabase.from("profiles").select("timezone").eq("id", user.id).maybeSingle(),
    supabase
      .from("focus_areas")
      .select("id, title, why, status, created_at")
      .eq("id", focusAreaId)
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("entries")
      .select("id, content, category, local_entry_date, created_at, entry_focus_areas!inner(focus_area_id)")
      .eq("user_id", user.id)
      .eq("entry_focus_areas.focus_area_id", focusAreaId)
      .order("created_at", { ascending: false }),
  ]);

  if (!focusArea) {
    return null;
  }

  const timeZone = resolveTimeZone(profile?.timezone);
  const todayLocalDate = getLocalDateIso(timeZone);

  const entries = (entryRows || []).map((row) => ({
    id: row.id,
    content: row.content,
    category: row.category,
    localEntryDate: row.local_entry_date,
    dateLabel: getProfileDateLabel(row.local_entry_date, timeZone, todayLocalDate),
  }));

  const dates = entries.map((entry) => entry.localEntryDate);
  const distinctDays = new Set(dates).size;
  const recentActiveDays = getRecentActiveDaysCount(dates, timeZone);
  const lastWorkedOn = dates.length > 0 ? [...dates].sort().at(-1) || null : null;

  return {
    id: focusArea.id,
    title: focusArea.title,
    why: focusArea.why,
    status: focusArea.status,
    momentum: getFocusMomentumLabel(recentActiveDays),
    progressLogs: entries.length,
    daysActive: distinctDays,
    lastWorkedOnLabel: formatLocalDateLabel(lastWorkedOn, timeZone),
    entries,
  };
}
