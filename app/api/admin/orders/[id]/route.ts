import { NextResponse } from "next/server";
import {
  updateOrderStatus,
  updateOrderDetails,
  deleteOrder,
} from "@/lib/firebase/db";
import { requireAdminSession } from "@/lib/auth/admin-guard";
import { sendOrderStatusEmail } from "@/lib/order-emails";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { id } = await params;
    const body = await request.json();
    const nextStatus = String(body.status || "pending");
    const data = await updateOrderStatus(id, nextStatus);
    if (
      nextStatus === "confirmed" ||
      nextStatus === "delivered" ||
      nextStatus === "cancelled"
    ) {
      await sendOrderStatusEmail(id, nextStatus);
    }
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { id } = await params;
    const body = await request.json();
    const data = await updateOrderDetails(id, body);
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { id } = await params;
    await deleteOrder(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
