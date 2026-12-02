import { NextResponse } from "next/server";
import {
  updateDeliveryFieldLog,
  deleteDeliveryFieldLog,
} from "@/lib/firebase/db";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await updateDeliveryFieldLog(id, body);
    return NextResponse.json(updated);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { id } = await context.params;
    await deleteDeliveryFieldLog(id);
    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
