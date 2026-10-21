import { NextResponse } from "next/server";

import { getAuthedContext, getFocusAreaDetail } from "@/lib/server/app-data";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
  const authed = await getAuthedContext();

  if (!authed) {
    return NextResponse.json({ status: "session_expired" }, { status: 401 });
  }

  const data = await getFocusAreaDetail(authed, focusAreaId);

  if (!data) {
    return NextResponse.json({ status: "not_found" }, { status: 404 });
  }

  return NextResponse.json({
    status: "ok",
    data,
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
