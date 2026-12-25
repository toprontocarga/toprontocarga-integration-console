import { NextResponse } from "next/server";
import { locationRequestSchema, sendDriverLocation } from "@/features/driver-simulator";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * One GPS point of the replay the simulator's tab plays (decision D4: the GPS comes from the open
 * tab). Sent as the persona with `PATCH driver/location`; the token never reaches the browser.
 */
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => undefined);
  const parsed = locationRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Ponto de GPS inválido." },
      { status: 400, headers: NO_STORE },
    );
  }
  const { personaId, lat, lng } = parsed.data;
  const result = await sendDriverLocation(personaId, { lat, lng });
  if (result.status === "error") {
    return NextResponse.json(
      { message: result.message },
      { status: result.httpStatus, headers: NO_STORE },
    );
  }
  return NextResponse.json(
    { position: result.position, updatedAt: result.updatedAt },
    { headers: NO_STORE },
  );
}
