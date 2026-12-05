import { NextResponse } from "next/server";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { sendOrderStatusEmail } from "@/lib/order-emails";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`deliv-mail:${ip}`, {
    limit: 20,
    windowMs: 60_000,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const { orderId } = await request.json();
    const cleanId = String(orderId || "").trim();
    if (!cleanId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    const snap = await getDoc(doc(db, "orders", cleanId));
    if (!snap.exists() || snap.data()?.status !== "delivered") {
      return NextResponse.json({ ok: false });
    }

    await sendOrderStatusEmail(cleanId, "delivered");
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
