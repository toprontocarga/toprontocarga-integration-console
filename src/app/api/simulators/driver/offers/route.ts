import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDriverOffers } from "@/features/driver-simulator";

const NO_STORE = { "Cache-Control": "no-store" };
const personaIdSchema = z.guid();

/** Offers near a driver persona, polled every 5 s by the simulator. The token stays here. */
export async function GET(request: NextRequest) {
  const persona = personaIdSchema.safeParse(request.nextUrl.searchParams.get("persona"));
  if (!persona.success) {
    return NextResponse.json(
      { message: "Escolhe uma persona de motorista." },
      { status: 400, headers: NO_STORE },
    );
  }
  const result = await getDriverOffers(persona.data);
  if (result.status === "error") {
    return NextResponse.json({ message: result.message }, { status: 502, headers: NO_STORE });
  }
  return NextResponse.json(
    { offers: result.offers, fetchedAt: result.fetchedAt },
    { headers: NO_STORE },
  );
}
