import { NextResponse } from "next/server";

import {
  formatLocalDateLabel,
  getFocusMomentumLabel,
  getRecentActiveDaysCount,
} from "@/lib/focus-areas";
import { getProfileDateLabel } from "@/lib/progress-hub";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLocalDateIso, resolveTimeZone } from "@/lib/timezone";

const TITLE_MIN = 2;
const TITLE_MAX = 80;
const WHY_MAX = 240;

type UpdatePayload = {
  title?: string;
  why?: string;
  status?: "active" | "paused" | "completed" | "archived";
};

type RouteContext = {
  params: Promise<{ focusAreaId: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { focusAreaId } = await context.params;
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

  const { data: focusArea } = await supabase
    .from("focus_areas")
    .select("id, title, why, status, created_at")
    .eq("id", focusAreaId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!focusArea) {
    return NextResponse.json({ status: "not_found" }, { status: 404 });
  }

  const { data: entryRows } = await supabase
    .from("entries")
    .select("id, content, category, local_entry_date, created_at, entry_focus_areas!inner(focus_area_id)")
    .eq("user_id", user.id)
    .eq("entry_focus_areas.focus_area_id", focusAreaId)
    .order("created_at", { ascending: false });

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

  return NextResponse.json({
    status: "ok",
    data: {
      id: focusArea.id,
      title: focusArea.title,
      why: focusArea.why,
      status: focusArea.status,
      momentum: getFocusMomentumLabel(recentActiveDays),
      progressLogs: entries.length,
      daysActive: distinctDays,
      lastWorkedOnLabel: formatLocalDateLabel(lastWorkedOn, timeZone),
      entries,
    },
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { focusAreaId } = await context.params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ status: "session_expired" }, { status: 401 });
  }

  const payload = (await request.json().catch(() => null)) as UpdatePayload | null;
  const updates: {
    title?: string;
    why?: string | null;
    status?: "active" | "paused" | "completed" | "archived";
    updated_at: string;
  } = {
    updated_at: new Date().toISOString(),
  };

  if (payload?.title !== undefined) {
    const title = payload.title.trim();
    if (title.length < TITLE_MIN || title.length > TITLE_MAX) {
      return NextResponse.json({ status: "validation_error" }, { status: 400 });
    }
    updates.title = title;
  }

  if (payload?.why !== undefined) {
    const why = payload.why.trim();
    if (why.length > WHY_MAX) {
      return NextResponse.json({ status: "validation_error" }, { status: 400 });
    }
    updates.why = why || null;
  }

  if (payload?.status !== undefined) {
    const allowed = ["active", "paused", "completed", "archived"] as const;
    if (!allowed.includes(payload.status)) {
      return NextResponse.json({ status: "validation_error" }, { status: 400 });
    }
    updates.status = payload.status;
  }

  const { data, error } = await supabase
    .from("focus_areas")
    .update(updates)
    .eq("id", focusAreaId)
    .eq("user_id", user.id)
    .select("id, title, why, status")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ status: "save_failed" }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ status: "not_found" }, { status: 404 });
  }

  return NextResponse.json({
    status: "ok",
    data,
  });
}
