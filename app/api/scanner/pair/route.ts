import { NextResponse } from "next/server";
import { getScanSession, saveScanSession } from "@/lib/scanner-store";

export async function POST(request: Request) {
  try {
    const { sessionId, pairKey } = await request.json();
    if (!sessionId || !pairKey) {
      return NextResponse.json(
        { error: "Missing sessionId or pairKey" },
        { status: 400 }
      );
    }

    const session = await getScanSession(String(sessionId));
    if (!session) {
      return NextResponse.json(
        { error: "Scan session expired or not found. Please refresh the desktop QR code." },
        { status: 404 }
      );
    }

    if (session.pair_key !== pairKey) {
      return NextResponse.json({ error: "Invalid pairing key" }, { status: 403 });
    }

    session.paired = true;
    await saveScanSession(session);

    return NextResponse.json({
      ok: true,
      mode: session.mode,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to pair scanner" },
      { status: 500 }
    );
  }
}
