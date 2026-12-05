import fs from "fs";
import path from "path";
import nodemailer from "nodemailer";
import { jsPDF } from "jspdf";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { DEFAULT_BILLING_SETTINGS, numberToWords } from "@/lib/gst";

function escHtml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getStorefrontUrl(): string {
  return (
    process.env.NEXT_PUBLIC_STOREFRONT_URL ||
    process.env.STOREFRONT_URL ||
    "https://rnrfoods.com"
  ).replace(/\/$/, "");
}

function getLogoBuffer(): Buffer | null {
  try {
    const p = path.join(process.cwd(), "public", "logo.png");
    if (fs.existsSync(p)) return fs.readFileSync(p);
  } catch {
    // ignore
  }
  return null;
}

async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: {
    filename: string;
    content: Buffer;
    contentType: string;
    cid?: string;
  }[];
}) {
  if (!params.to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(params.to)) return;

  if (process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
        ...(params.attachments?.length
          ? {
              attachments: params.attachments.map((a) => ({
                filename: a.filename,
                content: a.content.toString("base64"),
                ...(a.cid ? { content_id: a.cid } : {}),
              })),
            }
          : {}),
      }),
    });
    return;
  }

  const transporter =
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT || 587) === 465,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        })
      : process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD
      ? nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.GMAIL_USER,
            pass: process.env.GMAIL_APP_PASSWORD,
          },
        })
      : null;

  if (!transporter) return;

  const fromAddress =
    process.env.SMTP_FROM ||
    (process.env.GMAIL_USER
      ? `RNRFoods <${process.env.GMAIL_USER}>`
      : `RNRFoods <${process.env.SMTP_USER}>`);

  await transporter.sendMail({
    from: fromAddress,
    to: params.to,
    subject: params.subject,
    html: params.html,
    text: params.text,
    attachments: params.attachments,
  });
}

function buildInvoicePdfBuffer(
  orderId: string,
  order: Record<string, any>,
  billingRaw: Record<string, any>,
  invoice?: Record<string, any> | null,
  logoBuf?: Buffer | null
): Buffer {
  const settings = { ...DEFAULT_BILLING_SETTINGS, ...billingRaw };
  const inv = invoice || {};
  const docPdf = new jsPDF({ unit: "pt", format: "a4" });
  const W = 595;
  const L = 36;
  const R = W - 36;
  const blue: [number, number, number] = [2, 132, 199]; // #0284c7
  const dark: [number, number, number] = [15, 23, 42]; // #0f172a
  const muted: [number, number, number] = [71, 85, 105]; // #475569
  const lightBlueBg: [number, number, number] = [224, 242, 254]; // #e0f2fe

  const invNumber = String(
    inv.invoice_number || order.invoice_id || `INV-${orderId}`
  );
  const dateStr = new Date(
    inv.invoice_date || inv.created_at || order.created_at || Date.now()
  ).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  // ── Header: Logo + Brand on Left, INVOICE # on Right ──
  let headerLeftX = L;
  if (logoBuf) {
    try {
      docPdf.addImage(
        `data:image/png;base64,${logoBuf.toString("base64")}`,
        "PNG",
        L,
        32,
        38,
        38
      );
      headerLeftX = L + 48;
    } catch {
      // ignore if image fails
    }
  }
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(17);
  docPdf.setTextColor(...dark);
  docPdf.text(String(settings.company_name || "RNR FOODS").toUpperCase(), headerLeftX, 49);
  docPdf.setFont("helvetica", "normal");
  docPdf.setFontSize(9);
  docPdf.setTextColor(...muted);
  docPdf.text("Pure & Authentic Spices", headerLeftX, 62);

  docPdf.setFontSize(8.5);
  docPdf.text("Original for Recipient", R, 34, { align: "right" });
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(15);
  docPdf.setTextColor(...blue);
  docPdf.text(`INVOICE ${invNumber}`, R, 51, { align: "right" });
  docPdf.setFont("helvetica", "normal");
  docPdf.setFontSize(9);
  docPdf.setTextColor(...dark);
  docPdf.text(`Date: ${dateStr}`, R, 64, { align: "right" });
  docPdf.text(`Order Ref: #${orderId}`, R, 76, { align: "right" });

  // Blue divider
  docPdf.setDrawColor(...blue);
  docPdf.setLineWidth(1.5);
  docPdf.line(L, 86, R, 86);

  // ── 3-Column Party & Dispatch Grid ──
  const col1 = L;
  const col2 = L + 180;
  const col3 = L + 365;
  let y1 = 104;
  let y2 = 104;
  let y3 = 104;

  // Column 1: FROM
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(8.5);
  docPdf.setTextColor(...blue);
  docPdf.text("FROM", col1, y1);
  y1 += 13;
  docPdf.setFontSize(9.5);
  docPdf.setTextColor(...dark);
  docPdf.text(String(settings.company_name || "RNR Foods"), col1, y1);
  y1 += 12;
  docPdf.setFont("helvetica", "normal");
  docPdf.setFontSize(8.5);
  docPdf.setTextColor(...muted);
  if (settings.address) {
    const lines = docPdf.splitTextToSize(String(settings.address), 165);
    docPdf.text(lines, col1, y1);
    y1 += lines.length * 11;
  }
  if (settings.phone) {
    docPdf.text(`Ph: ${settings.phone}`, col1, y1);
    y1 += 11;
  }
  if (settings.email) {
    docPdf.text(String(settings.email), col1, y1);
    y1 += 11;
  }
  if (settings.gstin) {
    docPdf.setTextColor(...dark);
    docPdf.text(`GSTIN: ${settings.gstin}`, col1, y1);
    y1 += 11;
  }
  if (settings.fssai_number) {
    docPdf.setTextColor(...dark);
    docPdf.text(`FSSAI: ${settings.fssai_number}`, col1, y1);
    y1 += 11;
  }

  // Column 2: BILL TO / SHIP TO
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(8.5);
  docPdf.setTextColor(...blue);
  docPdf.text("BILL TO / SHIP TO", col2, y2);
  y2 += 13;
  docPdf.setFontSize(9.5);
  docPdf.setTextColor(...dark);
  docPdf.text(String(inv.customer_name || order.customer_name || "Customer"), col2, y2);
  y2 += 12;
  docPdf.setFont("helvetica", "normal");
  docPdf.setFontSize(8.5);
  docPdf.setTextColor(...muted);
  const a = inv.customer_address || order.address || {};
  const addrStr =
    typeof a === "string"
      ? a
      : [a.street, a.landmark, a.city, a.state, a.pincode]
          .filter(Boolean)
          .join(", ");
  if (addrStr) {
    const lines = docPdf.splitTextToSize(addrStr, 170);
    docPdf.text(lines, col2, y2);
    y2 += lines.length * 11;
  }
  const custPhone = inv.customer_phone || order.phone;
  const custEmail = inv.customer_email || order.email;
  if (custPhone) {
    docPdf.text(`Ph: ${custPhone}`, col2, y2);
    y2 += 11;
  }
  if (custEmail) {
    docPdf.text(String(custEmail), col2, y2);
    y2 += 11;
  }
  docPdf.setTextColor(...dark);
  docPdf.text(
    `Place of Supply: ${inv.customer_state || a.state || settings.state || "Maharashtra"}`,
    col2,
    y2
  );
  y2 += 11;

  // Column 3: DISPATCH & TAX INFO
  const isInterState = Boolean(inv.is_inter_state);
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(8.5);
  docPdf.setTextColor(...blue);
  docPdf.text("DISPATCH & TAX INFO", col3, y3);
  y3 += 13;
  docPdf.setFont("helvetica", "normal");
  docPdf.setFontSize(8.5);
  docPdf.setTextColor(...dark);
  docPdf.text(
    `Supply: ${isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)"}`,
    col3,
    y3
  );
  y3 += 12;
  docPdf.text(
    `Tax Mode: ${inv.tax_inclusive !== false ? "MRP Inclusive" : "Tax Exclusive"}`,
    col3,
    y3
  );
  y3 += 14;
  const payStatus = String(inv.payment_status || "unpaid").toUpperCase();
  const isPaid = payStatus === "PAID";
  docPdf.setFillColor(...(isPaid ? [220, 252, 231] : [254, 243, 199]) as [number, number, number]);
  docPdf.roundedRect(col3, y3 - 9, 54, 15, 7, 7, "F");
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(7.5);
  docPdf.setTextColor(...(isPaid ? [22, 101, 52] : [146, 64, 14]) as [number, number, number]);
  docPdf.text(payStatus, col3 + 27, y3 + 1, { align: "center" });

  let y = Math.max(y1, y2, y3) + 16;

  // ── Items & Tax Table ──
  docPdf.setDrawColor(...blue);
  docPdf.setLineWidth(1.2);
  docPdf.line(L, y, R, y);
  y += 14;

  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(8);
  docPdf.setTextColor(...blue);
  docPdf.text("NO", L + 4, y);
  docPdf.text("PRODUCT / ITEM", L + 26, y);
  docPdf.text("HSN", 250, y, { align: "center" });
  docPdf.text("QTY", 295, y, { align: "center" });
  docPdf.text("UNIT PRICE", 358, y, { align: "right" });
  docPdf.text("TAXABLE", 422, y, { align: "right" });
  if (isInterState) {
    docPdf.text("IGST", 486, y, { align: "right" });
  } else {
    docPdf.text("CGST", 468, y, { align: "right" });
    docPdf.text("SGST", 506, y, { align: "right" });
  }
  docPdf.text("AMOUNT", R - 4, y, { align: "right" });

  y += 7;
  docPdf.setLineWidth(1);
  docPdf.line(L, y, R, y);
  y += 14;

  const items: any[] = Array.isArray(inv.items)
    ? inv.items
    : Array.isArray(order.items)
    ? order.items
    : [];

  items.forEach((it, idx) => {
    const qty = Number(it.quantity || 1);
    const rate = Number(it.rate ?? it.price ?? 0);
    const amount = Number(it.amount ?? rate * qty);
    const taxable = Number(it.taxable_value ?? amount);
    const igst = Number(it.igst ?? 0);
    const cgst = Number(it.cgst ?? 0);
    const sgst = Number(it.sgst ?? 0);
    const gstRate = Number(it.gst_rate ?? settings.default_gst_rate ?? 5);

    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(8.5);
    docPdf.setTextColor(...muted);
    docPdf.text(String(idx + 1), L + 4, y);

    docPdf.setFont("helvetica", "bold");
    docPdf.setTextColor(...dark);
    docPdf.text(String(it.name || "Item").slice(0, 34), L + 26, y);

    docPdf.setFont("helvetica", "normal");
    docPdf.text(String(it.hsn || settings.default_hsn || "0910"), 250, y, { align: "center" });
    docPdf.text(qty.toFixed(2), 295, y, { align: "center" });
    docPdf.text(`Rs.${rate.toFixed(2)}`, 358, y, { align: "right" });
    docPdf.text(`Rs.${taxable.toFixed(2)}`, 422, y, { align: "right" });
    if (isInterState) {
      docPdf.text(`Rs.${igst.toFixed(2)}`, 486, y, { align: "right" });
    } else {
      docPdf.text(`Rs.${cgst.toFixed(2)}`, 468, y, { align: "right" });
      docPdf.text(`Rs.${sgst.toFixed(2)}`, 506, y, { align: "right" });
    }
    docPdf.setFont("helvetica", "bold");
    docPdf.text(`Rs.${amount.toFixed(2)}`, R - 4, y, { align: "right" });

    if (it.weight) {
      y += 11;
      docPdf.setFont("helvetica", "normal");
      docPdf.setFontSize(7.5);
      docPdf.setTextColor(...muted);
      docPdf.text(`Pack Size: ${it.weight}`, L + 26, y);
    }
    if (isInterState && gstRate) {
      docPdf.setFontSize(7);
      docPdf.text(`${gstRate.toFixed(2)}%`, 486, y, { align: "right" });
    }

    y += 12;
    docPdf.setDrawColor(226, 232, 240);
    docPdf.setLineWidth(0.6);
    docPdf.line(L, y, R, y);
    y += 12;
  });

  const delivery = Number(inv.delivery_charge ?? order.delivery_charge ?? 0);
  if (delivery > 0) {
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(8.5);
    docPdf.setTextColor(...dark);
    docPdf.text("Shipping & Packaging", L + 26, y);
    docPdf.setFont("helvetica", "normal");
    docPdf.text(`Rs.${delivery.toFixed(2)}`, 358, y, { align: "right" });
    docPdf.text(`Rs.${delivery.toFixed(2)}`, 422, y, { align: "right" });
    docPdf.setFont("helvetica", "bold");
    docPdf.text(`Rs.${delivery.toFixed(2)}`, R - 4, y, { align: "right" });
    y += 12;
  }

  // Light-blue TOTAL row
  const taxableTotal = Number(inv.taxable_total ?? order.subtotal_amount ?? order.total_amount ?? 0);
  const igstTotal = Number(inv.igst_total ?? 0);
  const cgstTotal = Number(inv.cgst_total ?? 0);
  const sgstTotal = Number(inv.sgst_total ?? 0);
  const taxTotal = Number(inv.tax_total ?? igstTotal + cgstTotal + sgstTotal);
  const grandTotal = Number(inv.grand_total ?? order.total_amount ?? 0);
  const roundedTotal = Math.round(grandTotal);

  docPdf.setFillColor(...lightBlueBg);
  docPdf.rect(L, y, R - L, 22, "F");
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(8.5);
  docPdf.setTextColor(...blue);
  docPdf.text("TOTAL", 358, y + 14, { align: "right" });
  docPdf.setTextColor(...dark);
  docPdf.text(`Rs.${taxableTotal.toFixed(2)}`, 422, y + 14, { align: "right" });
  if (isInterState) {
    docPdf.text(`Rs.${igstTotal.toFixed(2)}`, 486, y + 14, { align: "right" });
  } else {
    docPdf.text(`Rs.${cgstTotal.toFixed(2)}`, 468, y + 14, { align: "right" });
    docPdf.text(`Rs.${sgstTotal.toFixed(2)}`, 506, y + 14, { align: "right" });
  }
  docPdf.text(`Rs.${grandTotal.toFixed(2)}`, R - 4, y + 14, { align: "right" });

  y += 40;

  // ── Bottom Summary: Left (Words + Bank + Signatory) & Right (Totals) ──
  const leftSummaryStart = y;
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(8);
  docPdf.setTextColor(...muted);
  docPdf.text("TOTAL IN WORDS", L, y);
  y += 13;
  docPdf.setFontSize(9.5);
  docPdf.setTextColor(...dark);
  const wordsLines = docPdf.splitTextToSize(`Rs. ${numberToWords(roundedTotal)}`, 255);
  docPdf.text(wordsLines, L, y);
  y += wordsLines.length * 12 + 8;

  if (settings.bank_name || settings.upi_id) {
    docPdf.setFillColor(248, 250, 252);
    docPdf.setDrawColor(226, 232, 240);
    docPdf.roundedRect(L, y, 255, 42, 6, 6, "FD");
    docPdf.setFont("helvetica", "bold");
    docPdf.setFontSize(7.5);
    docPdf.setTextColor(...blue);
    docPdf.text("BANK / UPI PAYMENT DETAILS", L + 10, y + 13);
    docPdf.setFont("helvetica", "normal");
    docPdf.setFontSize(8);
    docPdf.setTextColor(...dark);
    if (settings.bank_name) {
      docPdf.text(
        `${settings.bank_name} • A/C: ${settings.account_number || ""} • IFSC: ${settings.ifsc_code || ""}`.slice(0, 52),
        L + 10,
        y + 25
      );
    }
    if (settings.upi_id) {
      docPdf.text(`UPI ID: ${settings.upi_id}`, L + 10, y + 36);
    }
    y += 54;
  }

  y += 10;
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(8);
  docPdf.setTextColor(...blue);
  docPdf.text("AUTHORIZED SIGNATORY", L, y);
  y += 28;
  docPdf.setDrawColor(148, 163, 184);
  docPdf.line(L, y, L + 130, y);
  y += 11;
  docPdf.setFont("helvetica", "normal");
  docPdf.setFontSize(8);
  docPdf.setTextColor(...muted);
  docPdf.text(`For ${settings.company_name || "RNR Foods"}`, L, y);

  // Right totals column
  let ry = leftSummaryStart;
  const rxLabel = 340;
  const drawTotalRow = (label: string, val: string, color = dark, bold = false) => {
    docPdf.setFont("helvetica", bold ? "bold" : "normal");
    docPdf.setFontSize(bold ? 10.5 : 8.5);
    docPdf.setTextColor(...(bold ? blue : blue));
    docPdf.text(label, rxLabel, ry);
    docPdf.setTextColor(...color);
    docPdf.text(val, R, ry, { align: "right" });
    ry += bold ? 17 : 15;
  };

  drawTotalRow("TOTAL BEFORE TAX", `Rs.${taxableTotal.toFixed(2)}`);
  if (isInterState) {
    drawTotalRow("IGST", `Rs.${igstTotal.toFixed(2)}`);
  } else {
    drawTotalRow("CGST", `Rs.${cgstTotal.toFixed(2)}`);
    drawTotalRow("SGST", `Rs.${sgstTotal.toFixed(2)}`);
  }
  drawTotalRow("TOTAL TAX AMOUNT", `Rs.${taxTotal.toFixed(2)}`);
  const discount = Number(inv.discount_amount ?? order.discount_amount ?? 0);
  if (discount > 0) {
    drawTotalRow("DISCOUNT", `(-) Rs.${discount.toFixed(2)}`, [22, 163, 74]);
  }
  if (delivery > 0) {
    drawTotalRow("DELIVERY CHARGE", `Rs.${delivery.toFixed(2)}`);
  }

  docPdf.setDrawColor(...blue);
  docPdf.setLineWidth(1.4);
  docPdf.line(rxLabel, ry - 6, R, ry - 6);
  ry += 8;

  drawTotalRow(
    "TOTAL AMOUNT",
    `Rs.${roundedTotal.toLocaleString("en-IN")}.00`,
    dark,
    true
  );
  drawTotalRow(
    isPaid ? "AMOUNT PAID" : "AMOUNT DUE",
    isPaid ? "Rs.0.00" : `Rs.${roundedTotal.toLocaleString("en-IN")}.00`,
    isPaid ? [22, 101, 52] : dark,
    false
  );

  const footerY = Math.max(y, ry) + 24;
  docPdf.setDrawColor(226, 232, 240);
  docPdf.setLineWidth(0.7);
  docPdf.line(L, footerY, R, footerY);
  docPdf.setFont("helvetica", "bold");
  docPdf.setFontSize(8);
  docPdf.setTextColor(...blue);
  docPdf.text("NOTE / TERMS & CONDITIONS:", L, footerY + 14);
  docPdf.setFont("helvetica", "normal");
  docPdf.setFontSize(8.5);
  docPdf.setTextColor(...muted);
  const termsText = String(
    inv.terms || settings.terms || "Thank you for your business."
  );
  docPdf.text(docPdf.splitTextToSize(termsText, R - L), L, footerY + 26);

  return Buffer.from(docPdf.output("arraybuffer"));
}

function emailHeaderRow(orderId: string, hasLogo: boolean, badgeText?: string, badgeBg?: string, badgeColor?: string) {
  return `<tr>
    <td style="padding-bottom:18px;border-bottom:1px solid #e5e7eb;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td valign="middle">
            <table cellpadding="0" cellspacing="0" border="0">
              <tr>
                ${
                  hasLogo
                    ? `<td valign="middle" style="padding-right:10px;">
                        <img src="cid:rnr_logo" alt="RNRFoods" width="38" height="38" style="width:38px;height:38px;object-fit:contain;border-radius:8px;display:block;" />
                      </td>`
                    : ""
                }
                <td valign="middle">
                  <div style="font-size:20px;font-weight:800;color:#111827;letter-spacing:-0.3px;">RNRFOODS</div>
                  <div style="font-size:11px;color:#6b7280;">Pure &amp; Authentic Spices</div>
                </td>
              </tr>
            </table>
          </td>
          <td align="right" valign="middle">
            <div style="font-size:12px;font-weight:700;color:#6b7280;letter-spacing:0.4px;">ORDER #${escHtml(orderId)}</div>
            ${
              badgeText
                ? `<div style="display:inline-block;margin-top:4px;padding:3px 10px;border-radius:999px;font-size:10.5px;font-weight:700;background:${badgeBg || "#f3f4f6"};color:${badgeColor || "#111827"};">${escHtml(badgeText)}</div>`
                : ""
            }
          </td>
        </tr>
      </table>
    </td>
  </tr>`;
}

function buildConfirmedEmailHtml(params: {
  orderId: string;
  order: Record<string, any>;
  trackUrl: string;
  storeUrl: string;
  hasLogo: boolean;
}) {
  const { orderId, order, trackUrl, storeUrl, hasLogo } = params;
  const items: any[] = Array.isArray(order.items) ? order.items : [];
  const a = order.address || {};
  const checklistHtml = items
    .map(
      (i) => `<tr>
        <td style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-size:13.5px;color:#111827;">
          &#10003; &nbsp;<strong>${escHtml(i.name)}</strong>${i.weight ? ` <span style="color:#6b7280;">(${escHtml(i.weight)})</span>` : ""}
        </td>
        <td align="right" style="padding:8px 12px;border-bottom:1px solid #f1f5f9;font-size:13px;font-weight:700;color:#374151;">
          Qty: ${Number(i.quantity) || 1}
        </td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1f2937;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:28px 14px;background:#ffffff;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;">
          ${emailHeaderRow(orderId, hasLogo, "CONFIRMED", "#e0f2fe", "#0369a1")}

          <!-- Progress Stepper -->
          <tr>
            <td style="padding:22px 0 18px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 10px;text-align:center;font-size:11.5px;">
                <tr>
                  <td width="25%" style="color:#0284c7;font-weight:700;">&#10003; Placed</td>
                  <td width="25%" style="color:#0284c7;font-weight:800;">&#9679; Confirmed</td>
                  <td width="25%" style="color:#94a3b8;">&#9675; Packing</td>
                  <td width="25%" style="color:#94a3b8;">&#9675; Delivered</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Status Message -->
          <tr>
            <td style="padding:4px 0 22px;border-bottom:1px solid #e5e7eb;">
              <h1 style="margin:0 0 8px;font-size:21px;font-weight:700;color:#111827;">
                Your order is confirmed &amp; moving to packing!
              </h1>
              <p style="margin:0 0 18px;font-size:14.5px;line-height:1.6;color:#4b5563;">
                Hi ${escHtml(order.customer_name || "Customer")}, our Malegaon &amp; Nashik packing team has verified your order <strong>#${escHtml(orderId)}</strong> and is freshly packing your spices now.
              </p>
              <a href="${escHtml(trackUrl)}" style="display:inline-block;padding:11px 22px;background:#0284c7;color:#ffffff;text-decoration:none;font-size:13.5px;font-weight:700;border-radius:6px;">Track Packing Status &rarr;</a>
            </td>
          </tr>

          <!-- Items Checklist -->
          <tr>
            <td style="padding:20px 0;">
              <div style="font-size:14px;font-weight:700;color:#111827;margin-bottom:8px;">Items being prepared</div>
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;">
                ${checklistHtml}
              </table>
            </td>
          </tr>

          <!-- Shipping To -->
          <tr>
            <td style="padding:14px 16px;background:#fafafa;border:1px solid #eceef2;border-radius:10px;font-size:13px;color:#4b5563;line-height:1.6;">
              <strong style="color:#111827;">Delivering to:</strong> ${escHtml(order.customer_name || "")} &middot; ${escHtml(a.street || "")}${a.landmark ? `, Near ${escHtml(a.landmark)}` : ""}, ${escHtml(a.city || "")}, ${escHtml(a.state || "")} - ${escHtml(a.pincode || "")}
            </td>
          </tr>

          <tr>
            <td style="padding:20px 0 0;font-size:12.5px;color:#6b7280;">
              We will email you again once your order is delivered. Visit <a href="${escHtml(storeUrl)}" style="color:#111827;text-decoration:underline;">RNRFoods</a>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildDeliveredEmailHtml(params: {
  orderId: string;
  order: Record<string, any>;
  invFilename: string;
  reviewUrl: string;
  storeUrl: string;
  hasLogo: boolean;
}) {
  const { orderId, order, invFilename, reviewUrl, storeUrl, hasLogo } = params;
  const deliveredDate = new Date(order.delivered_at || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1f2937;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:28px 14px;background:#ffffff;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;">
          ${emailHeaderRow(orderId, hasLogo, "DELIVERED", "#dcfce7", "#166534")}

          <!-- Delivered Celebration Box -->
          <tr>
            <td style="padding:22px 0 18px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:20px;">
                <tr>
                  <td>
                    <div style="font-size:12px;font-weight:800;color:#15803d;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:6px;">
                      &#10003; Package Delivered Successfully
                    </div>
                    <h1 style="margin:0 0 8px;font-size:21px;font-weight:700;color:#111827;">
                      Enjoy your fresh RNRFoods spices!
                    </h1>
                    <p style="margin:0;font-size:14px;line-height:1.6;color:#374151;">
                      Hi ${escHtml(order.customer_name || "Customer")}, your order <strong>#${escHtml(orderId)}</strong> was delivered on <strong>${escHtml(deliveredDate)}</strong>.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Attached GST Invoice Callout -->
          <tr>
            <td style="padding:0 0 20px;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px;">
                <tr>
                  <td valign="middle">
                    <div style="font-size:13.5px;font-weight:700;color:#111827;">GST Tax Invoice Attached</div>
                    <div style="font-size:12.5px;color:#475569;margin-top:2px;">File: <strong>${escHtml(invFilename)}</strong> &middot; Total: Rs. ${Number(order.total_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Review Request Box -->
          <tr>
            <td style="padding:0 0 24px;border-bottom:1px solid #e5e7eb;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #e5e7eb;border-radius:12px;padding:20px;text-align:center;">
                <tr>
                  <td>
                    <div style="font-size:20px;color:#f59e0b;letter-spacing:3px;margin-bottom:6px;">&#9733;&#9733;&#9733;&#9733;&#9733;</div>
                    <div style="font-size:16px;font-weight:700;color:#111827;margin-bottom:6px;">How was the aroma &amp; quality?</div>
                    <p style="margin:0 0 16px;font-size:13.5px;color:#4b5563;line-height:1.55;">
                      Your 30-second review helps other families choose authentic, preservative-free spices.
                    </p>
                    <a href="${escHtml(reviewUrl)}" style="display:inline-block;padding:12px 24px;background:#007D48;color:#ffffff;text-decoration:none;font-size:13.5px;font-weight:700;border-radius:8px;">Write a Product Review &rarr;</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:20px 0 0;font-size:12.5px;color:#6b7280;line-height:1.6;">
              Thank you for shopping with <a href="${escHtml(storeUrl)}" style="color:#111827;text-decoration:underline;">RNRFoods</a>. We look forward to serving you again!
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildCancelledEmailHtml(params: {
  orderId: string;
  order: Record<string, any>;
  storeUrl: string;
  hasLogo: boolean;
}) {
  const { orderId, order, storeUrl, hasLogo } = params;
  const items: any[] = Array.isArray(order.items) ? order.items : [];
  const cancelledDate = new Date(order.cancelled_at || Date.now()).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const cancelledByLabel =
    order.cancelled_by === "customer" ? "Cancelled at your request" : "Cancelled by RNRFoods";

  const itemsList = items
    .map(
      (i) =>
        `<li style="margin-bottom:4px;">${escHtml(i.name)}${i.weight ? ` (${escHtml(i.weight)})` : ""} &times; ${Number(i.quantity) || 1}</li>`
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#1f2937;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:28px 14px;background:#ffffff;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;">
          ${emailHeaderRow(orderId, hasLogo, "CANCELLED", "#fee2e2", "#b91c1c")}

          <tr>
            <td style="padding:24px 0 20px;border-bottom:1px solid #e5e7eb;">
              <h1 style="margin:0 0 10px;font-size:21px;font-weight:700;color:#111827;">
                Order #${escHtml(orderId)} has been cancelled
              </h1>
              <p style="margin:0 0 16px;font-size:14.5px;line-height:1.6;color:#4b5563;">
                Hi ${escHtml(order.customer_name || "Customer")}, this is to confirm that your order <strong>#${escHtml(orderId)}</strong> has been cancelled (${escHtml(cancelledByLabel)} on ${escHtml(cancelledDate)}).
              </p>
              <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:12px 14px;font-size:13px;color:#7f1d1d;margin-bottom:18px;">
                <strong>Payment Note:</strong> No payment is due for Cash on Delivery (COD) orders. If you paid online, any eligible refund will be processed promptly.
              </div>
              <div style="font-size:13.5px;font-weight:700;color:#111827;margin-bottom:6px;">Cancelled items:</div>
              <ul style="margin:0 0 20px;padding-left:18px;font-size:13.5px;color:#4b5563;">${itemsList}</ul>
              <a href="${escHtml(storeUrl)}/products" style="display:inline-block;padding:11px 22px;background:#111827;color:#ffffff;text-decoration:none;font-size:13.5px;font-weight:700;border-radius:6px;">Browse Store Again &rarr;</a>
            </td>
          </tr>

          <tr>
            <td style="padding:20px 0 0;font-size:12.5px;color:#6b7280;line-height:1.6;">
              Need help or placed this cancellation by mistake? Simply reply to this email or visit <a href="${escHtml(storeUrl)}" style="color:#111827;text-decoration:underline;">RNRFoods</a>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOrderStatusEmail(
  orderId: string,
  newStatus: string
) {
  try {
    if (
      newStatus !== "confirmed" &&
      newStatus !== "delivered" &&
      newStatus !== "cancelled"
    ) {
      return;
    }

    const [orderSnap, settingsSnap] = await Promise.all([
      getDoc(doc(db, "orders", orderId)),
      getDoc(doc(db, "site_settings", "homepage")),
    ]);

    if (!orderSnap.exists()) return;
    const order = orderSnap.data();
    const email = String(order.email || "").trim();
    if (!email) return;

    const settings = settingsSnap.exists() ? settingsSnap.data() : {};
    if (settings.email_auto_enabled === false) return;
    if (newStatus === "confirmed" && settings.email_on_order_confirmed === false) {
      return;
    }
    if (newStatus === "delivered" && settings.email_on_order_delivered === false) {
      return;
    }
    if (newStatus === "cancelled" && settings.email_on_order_cancelled === false) {
      return;
    }

    const storeUrl = getStorefrontUrl();
    const trackUrl = `${storeUrl}/account`;
    const logoBuf = getLogoBuffer();
    const logoAttachment = logoBuf
      ? {
          filename: "logo.png",
          content: logoBuf,
          contentType: "image/png",
          cid: "rnr_logo",
        }
      : null;

    if (newStatus === "confirmed") {
      const subject = `Order #${orderId} confirmed — Preparing for packing`;
      const html = buildConfirmedEmailHtml({
        orderId,
        order,
        trackUrl,
        storeUrl,
        hasLogo: Boolean(logoBuf),
      });
      const text = [
        `Hi ${order.customer_name || "Customer"},`,
        ``,
        `Good news — your order #${orderId} is confirmed and moving to packing.`,
        ``,
        `Track your order: ${trackUrl}`,
        ``,
        `RNRFoods Team`,
      ].join("\n");

      await sendTransactionalEmail({
        to: email,
        subject,
        html,
        text,
        attachments: logoAttachment ? [logoAttachment] : undefined,
      });
      return;
    }

    if (newStatus === "cancelled") {
      const subject = `Order #${orderId} cancelled — RNRFoods`;
      const html = buildCancelledEmailHtml({
        orderId,
        order,
        storeUrl,
        hasLogo: Boolean(logoBuf),
      });
      const text = [
        `Hi ${order.customer_name || "Customer"},`,
        ``,
        `Your order #${orderId} has been cancelled. No payment is due for Cash on Delivery orders.`,
        ``,
        `Visit store: ${storeUrl}/products`,
        ``,
        `RNRFoods Team`,
      ].join("\n");

      await sendTransactionalEmail({
        to: email,
        subject,
        html,
        text,
        attachments: logoAttachment ? [logoAttachment] : undefined,
      });
      return;
    }

    // Delivered email + GST PDF Invoice + Review request
    const [billingSnap, invoiceSnap] = await Promise.all([
      getDoc(doc(db, "site_settings", "billing")),
      order.invoice_id
        ? getDoc(doc(db, "invoices", String(order.invoice_id)))
        : Promise.resolve(null),
    ]);
    const billing = billingSnap.exists() ? billingSnap.data() : {};
    const invoice = invoiceSnap && invoiceSnap.exists() ? invoiceSnap.data() : null;
    const pdfBuffer = buildInvoicePdfBuffer(orderId, order, billing, invoice, logoBuf);
    const invFilename = `${String(invoice?.invoice_number || order.invoice_id || `Invoice-${orderId}`)}.pdf`;

    const subject = `Delivered: Order #${orderId} & GST Invoice (${invFilename})`;
    const html = buildDeliveredEmailHtml({
      orderId,
      order,
      invFilename,
      reviewUrl: trackUrl,
      storeUrl,
      hasLogo: Boolean(logoBuf),
    });
    const text = [
      `Hi ${order.customer_name || "Customer"},`,
      ``,
      `Your order #${orderId} has been delivered! Your GST invoice (${invFilename}) is attached.`,
      ``,
      `We would love your feedback — write a review here: ${trackUrl}`,
      ``,
      `Thank you for choosing RNRFoods,`,
      `RNRFoods Team`,
    ].join("\n");

    const attachments: {
      filename: string;
      content: Buffer;
      contentType: string;
      cid?: string;
    }[] = [
      {
        filename: invFilename,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ];
    if (logoAttachment) attachments.push(logoAttachment);

    await sendTransactionalEmail({
      to: email,
      subject,
      html,
      text,
      attachments,
    });
  } catch (err) {
    console.error("Order status email failed:", err);
  }
}
