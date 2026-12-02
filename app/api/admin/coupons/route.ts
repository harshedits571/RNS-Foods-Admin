import { NextResponse } from "next/server";
import { getCoupons, createCoupon } from "@/lib/firebase/db";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export async function GET() {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const data = await getCoupons();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const body = await request.json();
    if (!body.code?.trim()) {
      return NextResponse.json({ error: "Coupon code is required" }, { status: 400 });
    }
    const data = await createCoupon({
      code: String(body.code).trim().toUpperCase(),
      discount_type: body.discount_type === "fixed" ? "fixed" : "percentage",
      discount_value: Number(body.discount_value) || 0,
      min_order_amount: Number(body.min_order_amount) || 0,
      description: String(body.description || ""),
      is_active: body.is_active !== false,
      expires_at: body.expires_at || null,
    });
    return NextResponse.json(data, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
