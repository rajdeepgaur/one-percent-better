import { NextResponse } from "next/server";
import { DateTime } from "luxon";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveTimeZone } from "@/lib/timezone";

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

  return NextResponse.json({
    status: "ok",
    data: {
      displayName,
      email,
      joinedLabel,
    },
  });
}
