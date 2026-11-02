import { after, NextResponse } from "next/server";

import {
  calculateNextStreak,
  isCheckInCategory,
  type CheckInCategory,
} from "@/lib/checkin";
import { trackPendoServerEvent } from "@/lib/server/pendo-track";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLocalDateIso, resolveTimeZone } from "@/lib/timezone";

const ENTRY_MIN_LENGTH = 3;
const ENTRY_MAX_LENGTH = 280;

type CheckInPayload = {
  content?: string;
  category?: string;
  timezone?: string;
  focusAreaIds?: string[];
};

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ status: "session_expired" }, { status: 401 });
  }

  const payload = (await request.json().catch(() => null)) as CheckInPayload | null;
  const rawContent = (payload?.content || "").trim();

  if (rawContent.length < ENTRY_MIN_LENGTH || rawContent.length > ENTRY_MAX_LENGTH) {
    return NextResponse.json({ status: "validation_error" }, { status: 400 });
  }

  const incomingCategory = payload?.category || "";
  const category: CheckInCategory | null = isCheckInCategory(incomingCategory)
    ? incomingCategory
    : null;

  const incomingTimeZone = payload?.timezone || "";
  const incomingFocusAreaIds = Array.isArray(payload?.focusAreaIds)
    ? payload?.focusAreaIds
    : [];
  const focusAreaIds = Array.from(new Set(incomingFocusAreaIds)).filter(Boolean);

  if (focusAreaIds.length > 5) {
    return NextResponse.json({ status: "validation_error" }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("timezone")
    .eq("id", user.id)
    .maybeSingle();

  const timeZone = resolveTimeZone(profile?.timezone || incomingTimeZone);
  const todayLocalDate = getLocalDateIso(timeZone);

  if (!profile?.timezone || profile.timezone !== timeZone) {
    const { error: upsertProfileError } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        email: user.email,
        name: user.user_metadata.full_name || user.user_metadata.name || null,
        timezone: timeZone,
      },
      { onConflict: "id" }
    );

    if (upsertProfileError) {
      return NextResponse.json({ status: "save_failed" }, { status: 500 });
    }
  }

  const { data: existingEntry } = await supabase
    .from("entries")
    .select("id")
    .eq("user_id", user.id)
    .eq("local_entry_date", todayLocalDate)
    .maybeSingle();

  if (existingEntry) {
    return NextResponse.json({ status: "duplicate" }, { status: 409 });
  }

  if (focusAreaIds.length > 0) {
    const { data: ownedFocusAreas } = await supabase
      .from("focus_areas")
      .select("id")
      .eq("user_id", user.id)
      .neq("status", "archived")
      .in("id", focusAreaIds);

    if ((ownedFocusAreas || []).length !== focusAreaIds.length) {
      return NextResponse.json({ status: "validation_error" }, { status: 400 });
    }
  }

  const { data: insertedEntry, error: insertEntryError } = await supabase
    .from("entries")
    .insert({
      user_id: user.id,
      content: rawContent,
      category,
      visibility: "private",
      timezone: timeZone,
      local_entry_date: todayLocalDate,
    })
    .select("id")
    .single();

  if (insertEntryError || !insertedEntry) {
    return NextResponse.json({ status: "save_failed" }, { status: 500 });
  }

  if (focusAreaIds.length > 0) {
    const { error: focusLinkError } = await supabase.from("entry_focus_areas").insert(
      focusAreaIds.map((focusAreaId) => ({
        entry_id: insertedEntry.id,
        focus_area_id: focusAreaId,
      }))
    );

    if (focusLinkError) {
      return NextResponse.json({ status: "save_failed" }, { status: 500 });
    }
  }

  const { data: streak } = await supabase
    .from("streaks")
    .select("current_streak, longest_streak, last_entry_date")
    .eq("user_id", user.id)
    .maybeSingle();

  const next = calculateNextStreak(
    {
      currentStreak: streak?.current_streak || 0,
      longestStreak: streak?.longest_streak || 0,
      lastEntryDate: streak?.last_entry_date || null,
    },
    todayLocalDate,
    timeZone
  );

  const { error: streakError } = await supabase.from("streaks").upsert(
    {
      user_id: user.id,
      current_streak: next.currentStreak,
      longest_streak: next.longestStreak,
      last_entry_date: next.lastEntryDate,
    },
    { onConflict: "user_id" }
  );

  if (streakError) {
    return NextResponse.json({ status: "save_failed" }, { status: 500 });
  }

  // Pendo: daily check-in saved and streak recalculated. Sent after the
  // response so tracking never delays or breaks the save.
  const previousLongestStreak = streak?.longest_streak || 0;
  after(() =>
    trackPendoServerEvent({
      event: "daily_checkin_saved",
      visitorId: user.id,
      accountId: user.id,
      properties: {
        category: category || "none",
        focus_area_count: focusAreaIds.length,
        content_length: rawContent.length,
        timezone: timeZone,
        current_streak: next.currentStreak,
        longest_streak: next.longestStreak,
        is_new_longest_streak: next.longestStreak > previousLongestStreak,
        local_entry_date: todayLocalDate,
      },
    })
  );

  return NextResponse.json({ status: "saved" });
}