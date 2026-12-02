import { NextResponse } from "next/server";
import { getBillingSettings, updateBillingSettings } from "@/lib/firebase/db";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export async function GET() {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const data = await getBillingSettings();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const body = await request.json();
    const data = await updateBillingSettings(body);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
