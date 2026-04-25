import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";

const MAX_NAME_LENGTH = 40;

type NamePayload = {
  name?: string;
};

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ status: "session_expired" }, { status: 401 });
  }

  const payload = (await request.json().catch(() => null)) as NamePayload | null;
  const name = payload?.name?.trim();

  if (!name) {
    return NextResponse.json({ status: "validation_error" }, { status: 400 });
  }

  if (name.length > MAX_NAME_LENGTH) {
    return NextResponse.json({ status: "validation_error" }, { status: 400 });
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      name,
    })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ status: "save_failed" }, { status: 500 });
  }

  return NextResponse.json({
    status: "ok",
    data: {
      name,
    },
  });
}
