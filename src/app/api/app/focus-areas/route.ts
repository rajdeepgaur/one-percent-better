import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";

const TITLE_MIN = 2;
const TITLE_MAX = 80;
const WHY_MAX = 240;

type FocusAreaPayload = {
  title?: string;
  why?: string;
};

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ status: "session_expired" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("focus_areas")
    .select("id, title, why, status, created_at")
    .eq("user_id", user.id)
    .neq("status", "archived")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ status: "request_failed" }, { status: 500 });
  }

  return NextResponse.json({
    status: "ok",
    data: data || [],
  });
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ status: "session_expired" }, { status: 401 });
  }

  const payload = (await request.json().catch(() => null)) as FocusAreaPayload | null;
  const title = (payload?.title || "").trim();
  const why = (payload?.why || "").trim();

  if (title.length < TITLE_MIN || title.length > TITLE_MAX || why.length > WHY_MAX) {
    return NextResponse.json({ status: "validation_error" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("focus_areas")
    .insert({
      user_id: user.id,
      title,
      why: why || null,
      status: "active",
    })
    .select("id, title, why, status, created_at")
    .single();

  if (error || !data) {
    return NextResponse.json({ status: "save_failed" }, { status: 500 });
  }

  return NextResponse.json({
    status: "ok",
    data,
  });
}
