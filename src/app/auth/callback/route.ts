import { after, NextResponse } from "next/server";

import { trackPendoServerEvent } from "@/lib/server/pendo-track";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") || "/app";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      // A missing profile row means this is the user's first sign-in.
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      await supabase.from("profiles").upsert(
        {
          id: user.id,
          email: user.email,
          name: user.user_metadata.full_name || user.user_metadata.name || null,
          timezone: "UTC",
        },
        { onConflict: "id" }
      );

      // Pendo: OAuth sign-in finished and a session was established.
      if (!exchangeError) {
        after(() =>
          trackPendoServerEvent({
            event: "sign_in_completed",
            visitorId: user.id,
            accountId: user.id,
            properties: {
              provider: user.app_metadata.provider || "unknown",
              is_new_user: !existingProfile,
              next_path: next.slice(0, 200),
            },
          })
        );
      }
    }
  }

  return NextResponse.redirect(new URL(next, requestUrl.origin));
}
