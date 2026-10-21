import { NextResponse } from "next/server";

import { getAuthedContext, getJourneyData } from "@/lib/server/app-data";

export async function GET() {
  const context = await getAuthedContext();

  if (!context) {
    return NextResponse.json({ status: "session_expired" }, { status: 401 });
  }

  return NextResponse.json({
    status: "ok",
    data: await getJourneyData(context),
  });
}
