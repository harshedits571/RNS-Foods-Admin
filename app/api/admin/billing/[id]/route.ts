import { NextResponse } from "next/server";
import {
  getBillingSettings,
  updateInvoice,
  deleteInvoice,
} from "@/lib/firebase/db";
import { computeGstInvoiceTotals } from "@/lib/gst";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const { id } = await params;
    const body = await request.json();

    if (Array.isArray(body.items)) {
      const settings = await getBillingSettings();
      const gstCalc = computeGstInvoiceTotals({
        items: body.items,
        customerState: body.customer_state || settings.state,
        companyState: settings.state,
        taxInclusive: body.tax_inclusive ?? settings.tax_inclusive,
        defaultHsn: settings.default_hsn,
        defaultGstRate: settings.default_gst_rate,
        discountAmount: Number(body.discount_amount) || 0,
        deliveryCharge: Number(body.delivery_charge) || 0,
      });

      const updated = await updateInvoice(id, {
        ...body,
        ...gstCalc,
      });
      return NextResponse.json(updated);
    }

    const updated = await updateInvoice(id, body);
    return NextResponse.json(updated);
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
    await deleteInvoice(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
