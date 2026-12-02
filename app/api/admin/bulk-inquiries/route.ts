import { NextResponse } from "next/server";
import { getBulkInquiries } from "@/lib/firebase/db";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export async function GET() {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const data = await getBulkInquiries(200);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
