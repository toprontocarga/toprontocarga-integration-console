import { NextResponse } from "next/server";

/** Liveness of the console itself (Docker healthcheck). Does not call the backend. */
export function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "toprontocarga-integration-console",
  });
}
