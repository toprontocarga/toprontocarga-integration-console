import { NextResponse } from "next/server";
import { getFreight } from "@/features/freights";

const NO_STORE = { "Cache-Control": "no-store" };

interface RouteContext {
  params: Promise<{ ref: string }>;
}

/**
 * Status of a freight for the simulators' polling (every 5 s): the page renders again on the
 * server only when it changed. The admin session stays on the server.
 */
export async function GET(_request: Request, { params }: RouteContext) {
  const result = await getFreight((await params).ref);
  if (result.status === "not-found") {
    return NextResponse.json(
      { message: "Frete não encontrado." },
      { status: 404, headers: NO_STORE },
    );
  }
  if (result.status === "error") {
    return NextResponse.json({ message: result.message }, { status: 502, headers: NO_STORE });
  }
  const { status, updatedAt } = result.freight;
  return NextResponse.json({ status, updatedAt }, { headers: NO_STORE });
}
