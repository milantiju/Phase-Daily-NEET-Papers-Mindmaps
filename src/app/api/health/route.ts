import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "neet-daily-platform",
    phase: 1,
  });
}
