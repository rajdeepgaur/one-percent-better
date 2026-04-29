import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatTodayDisplay, getLocalDateIso, resolveTimeZone } from "@/lib/timezone";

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
    .select("timezone")
    .eq("id", user.id)
    .maybeSingle();

  const timeZone = resolveTimeZone(profile?.timezone);
  const todayLocalDate = getLocalDateIso(timeZone);
  const displayDate = formatTodayDisplay(timeZone);

  const { data: streakRow } = await supabase
    .from("streaks")
    .select("current_streak")
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: todayEntry } = await supabase
    .from("entries")
    .select("id, content, category")
    .eq("user_id", user.id)
    .eq("local_entry_date", todayLocalDate)
    .maybeSingle();

  const { data: recentEntriesData } = await supabase
    .from("entries")
    .select("id, content, category, local_entry_date")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(5);

  const { data: focusAreas } = await supabase
    .from("focus_areas")
    .select("id, title")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: false });

  return NextResponse.json({
    status: "ok",
    data: {
      timeZone,
      displayDate,
      currentStreak: streakRow?.current_streak || 0,
      todayEntry: todayEntry || null,
      recentEntries: recentEntriesData || [],
      focusAreas: focusAreas || [],
    },
  });
}
