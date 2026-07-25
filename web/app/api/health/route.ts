import { NextResponse } from "next/server";

/** Lightweight liveness probe for uptime monitors (no auth, no secrets). */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "sangamdrive-web",
    time: new Date().toISOString(),
  });
}
