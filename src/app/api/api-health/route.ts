import { NextResponse } from "next/server";
import { getApiHealth } from "@/features/api-health";

/** Health of the backend APIs and of the admin session, polled by the overview and top bar. */
export async function GET() {
  return NextResponse.json(await getApiHealth(), {
    headers: { "Cache-Control": "no-store" },
  });
}
