import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "PlaybookFlow",
    storage: process.env.DATABASE_URL ? "postgres" : "local-fallback",
    timestamp: new Date().toISOString(),
  });
}
