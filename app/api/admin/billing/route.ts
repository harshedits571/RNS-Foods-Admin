import { NextResponse } from "next/server";
import { doc, runTransaction } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import {
  getInvoices,
  getBillingSettings,
  createInvoice,
} from "@/lib/firebase/db";
import { computeGstInvoiceTotals } from "@/lib/gst";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export async function GET() {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const [invoices, settings] = await Promise.all([
      getInvoices(250),
      getBillingSettings(),
    ]);
    return NextResponse.json({ invoices, settings });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const body = await request.json();
    const settings = await getBillingSettings();

    let invoiceNumber = String(body.invoice_number || "").trim();
    if (!invoiceNumber) {
      const counterRef = doc(db, "counters", "manual_invoices");
      const nextNum = await runTransaction(db, async (tx) => {
        const snap = await tx.get(counterRef);
        const last = snap.exists() ? Number(snap.data().lastNumber) || 0 : 0;
        const next = last + 1;
        tx.set(counterRef, { lastNumber: next }, { merge: true });
        return next;
      });
      invoiceNumber = `BILL-${String(nextNum).padStart(5, "0")}`;
    }

    const items = Array.isArray(body.items) ? body.items : [];
    const gstCalc = computeGstInvoiceTotals({
      items,
      customerState: body.customer_state || settings.state,
      companyState: settings.state,
      taxInclusive: body.tax_inclusive ?? settings.tax_inclusive,
      defaultHsn: settings.default_hsn,
      defaultGstRate: settings.default_gst_rate,
      discountAmount: Number(body.discount_amount) || 0,
      deliveryCharge: Number(body.delivery_charge) || 0,
    });

    const created = await createInvoice(invoiceNumber, {
      invoice_number: invoiceNumber,
      order_id: body.order_id || null,
      source: "manual",
      payment_status: body.payment_status || "unpaid",
      payment_mode: String(body.payment_mode || "Cash / UPI"),
      invoice_date: body.invoice_date || new Date().toISOString().slice(0, 10),
      due_date: body.due_date || null,
      po_number: String(body.po_number || "").trim(),
      waybill_no: String(body.waybill_no || "").trim(),
      vehicle_no: String(body.vehicle_no || "").trim(),
      shipping_method: String(body.shipping_method || "").trim(),
      reverse_charge: Boolean(body.reverse_charge),
      customer_name: String(body.customer_name || "").trim(),
      customer_phone: String(body.customer_phone || "").trim(),
      customer_email: String(body.customer_email || "").trim(),
      customer_gstin: String(body.customer_gstin || "").trim().toUpperCase(),
      customer_state: String(body.customer_state || settings.state).trim(),
      customer_address: body.customer_address || "",
      notes: String(body.notes || "").trim(),
      remarks: String(body.remarks || "").trim(),
      terms: String(body.terms || settings.terms || "").trim(),
      ...gstCalc,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
