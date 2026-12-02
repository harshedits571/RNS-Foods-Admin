import { NextResponse } from "next/server";
import { getPaginatedOrders } from "@/lib/firebase/db";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export async function GET(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "all";
    const pageSize = Number(searchParams.get("limit") || 15);
    const cursorCreatedAt = searchParams.get("cursor");
    const search = searchParams.get("search");

    const data = await getPaginatedOrders({
      status,
      pageSize,
      cursorCreatedAt,
      search,
    });
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
