import { NextResponse } from "next/server";
import { DateTime } from "luxon";

import {
  buildHeatmapCells,
  buildStatsSummary,
  getMomentumLabel,
  getProfileDateLabel,
} from "@/lib/progress-hub";
import {
  formatLocalDateLabel,
  getFocusMomentumLabel,
  getRecentActiveDaysCount,
} from "@/lib/focus-areas";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLocalDateIso, resolveTimeZone } from "@/lib/timezone";

const TIMELINE_LIMIT = 30;

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ status: "session_expired" }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("name, timezone, created_at")
    .eq("id", user.id)
    .maybeSingle();

  const timeZone = resolveTimeZone(profile?.timezone);
  const todayLocalDate = getLocalDateIso(timeZone);
  const today = DateTime.fromISO(todayLocalDate, { zone: timeZone }).startOf("day");
  const weekStart = today.minus({ days: 6 }).toISODate()!;
  const monthStart = today.startOf("month").toISODate()!;
  const monthEnd = today.endOf("month").toISODate()!;
  const heatmapStart = today.minus({ days: 55 }).toISODate()!;

  const [
    streakResult,
    totalEntriesResult,
    activeDaysResult,
    weeklyResult,
    monthlyResult,
    heatmapResult,
    timelineResult,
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

  const { data: focusAreasRows } = await supabase
    .from("focus_areas")
    .select("id, title, why, status")
    .eq("user_id", user.id)
    .neq("status", "archived")
    .order("created_at", { ascending: false });

  const focusAreas = focusAreasRows || [];
  const focusAreaIds = focusAreas.map((focusArea) => focusArea.id);

  let linkedRows: Array<{
    local_entry_date: string;
    entry_focus_areas:
      | {
          focus_area_id: string;
        }
      | Array<{
          focus_area_id: string;
        }>;
  }> = [];

  if (focusAreaIds.length > 0) {
    const { data } = await supabase
      .from("entries")
      .select("local_entry_date, entry_focus_areas!inner(focus_area_id)")
      .eq("user_id", user.id)
      .in("entry_focus_areas.focus_area_id", focusAreaIds);

    linkedRows = (data || []) as typeof linkedRows;
  }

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

  return NextResponse.json({
    status: "ok",
    data: {
      timeZone,
      stats,
      momentumLabel,
      name,
      joinedLabel,
      heatmapCells,
      timelineEntries,
      focusAreas: focusAreaSummaries,
    },
  });
}
