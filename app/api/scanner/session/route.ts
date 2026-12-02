import { NextResponse } from "next/server";
import { createScanSession, getScanSession } from "@/lib/scanner-store";

export async function POST(request: Request) {
  try {
    const {
      sessionId,
      pairKey,
      mode,
      activeOrderId,
      expectedItems,
      captureTarget,
    } = await request.json();
    if (!sessionId || !pairKey) {
      return NextResponse.json(
        { error: "Missing sessionId or pairKey" },
        { status: 400 }
      );
    }
    const normalizedMode =
      mode === "stock_in"
        ? "stock_in"
        : mode === "capture"
        ? "capture"
        : mode === "pack_verify"
        ? "pack_verify"
        : mode === "box_dispatch"
        ? "box_dispatch"
        : "billing";
    const session = await createScanSession(
      String(sessionId),
      String(pairKey),
      normalizedMode,
      {
        activeOrderId: activeOrderId ? String(activeOrderId) : undefined,
        expectedItems: Array.isArray(expectedItems) ? expectedItems : undefined,
        captureTarget: captureTarget || undefined,
      }
    );
    return NextResponse.json({ ok: true, session });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to create scan session" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("s") || "";
  const session = await getScanSession(sessionId);
  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    paired: session.paired,
    mode: session.mode,
    captureTarget: session.capture_target || null,
    events: session.events,
  });
}
