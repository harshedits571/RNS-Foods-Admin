export type BillingSettings = {
  company_name: string;
  gstin: string;
  fssai_number: string;
  state: string;
  address: string;
  phone: string;
  email: string;
  default_hsn: string;
  default_gst_rate: number;
  tax_inclusive: boolean;
  invoice_prefix: string;
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  upi_id: string;
  terms: string;
};

export const DEFAULT_BILLING_SETTINGS: BillingSettings = {
  company_name: "RNRFoods",
  gstin: "",
  fssai_number: "",
  state: "Karnataka",
  address: "RS No 763B, Plot No 4 Manjunatha Nelya, Shabari nagar, A Block, RANEBENNUR-581 115.",
  phone: "",
  email: "rnrfoods.vd@gmail.com",
  default_hsn: "0910",
  default_gst_rate: 5,
  tax_inclusive: true,
  invoice_prefix: "INV-",
  bank_name: "",
  account_number: "",
  ifsc_code: "",
  upi_id: "",
  terms: "Thank you for your business. Goods once sold will not be taken back.",
};

import QRCode from "qrcode";

export type GstInvoiceItem = {
  name: string;
  weight?: string;
  hsn: string;
  quantity: number;
  rate: number;
  gst_rate: number;
  taxable_amount: number;
  cgst_rate: number;
  cgst_amount: number;
  sgst_rate: number;
  sgst_amount: number;
  igst_rate: number;
  igst_amount: number;
  total_amount: number;
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function numberToWords(num: number): string {
  if (!num || num <= 0) return "Zero Rupees Only";
  const a = [
    "", "One ", "Two ", "Three ", "Four ", "Five ", "Six ", "Seven ", "Eight ", "Nine ",
    "Ten ", "Eleven ", "Twelve ", "Thirteen ", "Fourteen ", "Fifteen ", "Sixteen ",
    "Seventeen ", "Eighteen ", "Nineteen ",
  ];
  const b = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  const convertToWords = (n: number): string => {
    if (n < 20) return a[n];
    return b[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + a[n % 10] : "");
  };

  const getIndianFormat = (n: number): string => {
    let res = "";
    const crore = Math.floor(n / 10000000);
    n -= crore * 10000000;
    const lakh = Math.floor(n / 100000);
    n -= lakh * 100000;
    const thousand = Math.floor(n / 1000);
    n -= thousand * 1000;
    const hundred = Math.floor(n / 100);
    n -= hundred * 100;

    if (crore > 0) res += getIndianFormat(crore) + " Crore ";
    if (lakh > 0) res += convertToWords(lakh) + " Lakh ";
    if (thousand > 0) res += convertToWords(thousand) + " Thousand ";
    if (hundred > 0) res += convertToWords(hundred) + " Hundred ";
    if (n > 0) res += (res !== "" ? "and " : "") + convertToWords(n);
    return res.trim();
  };

  const rounded = Math.round(num * 100) / 100;
  const rupees = Math.floor(rounded);
  const paise = Math.round((rounded - rupees) * 100);

  let result = getIndianFormat(rupees) + " Rupees";
  if (paise > 0) {
    result += " and " + getIndianFormat(paise) + " Paise";
  }
  return (result + " Only").replace(/\s+/g, " ");
}

export function computeGstInvoiceTotals(opts: {
  items: { name: string; weight?: string; hsn?: string; quantity: number; rate: number; gst_rate?: number }[];
  customerState?: string;
  companyState?: string;
  taxInclusive?: boolean;
  defaultHsn?: string;
  defaultGstRate?: number;
  discountAmount?: number;
  deliveryCharge?: number;
}) {
  const companyState = (opts.companyState || "Maharashtra").trim().toLowerCase();
  const customerState = (opts.customerState || companyState).trim().toLowerCase();
  const isInterState = Boolean(customerState && companyState && customerState !== companyState);
  const taxInclusive = opts.taxInclusive !== false;
  const defaultHsn = opts.defaultHsn || "0910";
  const defaultGstRate = Number(opts.defaultGstRate ?? 5);

  const computedItems: GstInvoiceItem[] = opts.items.map((item) => {
    const qty = Math.max(1, Number(item.quantity) || 1);
    const rate = Math.max(0, Number(item.rate) || 0);
    const gstRate = Number(item.gst_rate ?? defaultGstRate);
    const lineGross = round2(qty * rate);

    let taxable = 0;
    let totalTax = 0;
    let totalAmount = 0;

    if (taxInclusive) {
      taxable = gstRate > 0 ? round2(lineGross / (1 + gstRate / 100)) : lineGross;
      totalTax = round2(lineGross - taxable);
      totalAmount = lineGross;
    } else {
      taxable = lineGross;
      totalTax = round2((taxable * gstRate) / 100);
      totalAmount = round2(taxable + totalTax);
    }

    const cgstAmount = isInterState ? 0 : round2(totalTax / 2);
    const sgstAmount = isInterState ? 0 : round2(totalTax - cgstAmount);
    const igstAmount = isInterState ? totalTax : 0;

    return {
      name: item.name,
      weight: item.weight || "",
      hsn: item.hsn || defaultHsn,
      quantity: qty,
      rate,
      gst_rate: gstRate,
      taxable_amount: taxable,
      cgst_rate: isInterState ? 0 : gstRate / 2,
      cgst_amount: cgstAmount,
      sgst_rate: isInterState ? 0 : gstRate / 2,
      sgst_amount: sgstAmount,
      igst_rate: isInterState ? gstRate : 0,
      igst_amount: igstAmount,
      total_amount: totalAmount,
    };
  });

  const taxable_total = round2(computedItems.reduce((s, i) => s + i.taxable_amount, 0));
  const cgst_total = round2(computedItems.reduce((s, i) => s + i.cgst_amount, 0));
  const sgst_total = round2(computedItems.reduce((s, i) => s + i.sgst_amount, 0));
  const igst_total = round2(computedItems.reduce((s, i) => s + i.igst_amount, 0));
  const tax_total = round2(cgst_total + sgst_total + igst_total);
  const items_total = round2(computedItems.reduce((s, i) => s + i.total_amount, 0));
  const discount = round2(Math.max(0, Number(opts.discountAmount) || 0));
  const delivery = round2(Math.max(0, Number(opts.deliveryCharge) || 0));
  const grand_total = round2(Math.max(0, items_total - discount + delivery));

  return {
    is_inter_state: isInterState,
    tax_inclusive: taxInclusive,
    items: computedItems,
    taxable_total,
    cgst_total,
    sgst_total,
    igst_total,
    tax_total,
    discount_amount: discount,
    delivery_charge: delivery,
    grand_total,
  };
}

const GST_INVOICE_STYLES = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body {
    font-family: 'Segoe UI', Arial, sans-serif;
    color: #1e293b;
    margin: 0;
    padding: 24px;
    background: #f8fafc;
    font-size: 12px;
    line-height: 1.5;
  }
  .page {
    max-width: 820px;
    margin: 0 auto 24px;
    background: #ffffff;
    padding: 32px 36px;
    box-shadow: 0 4px 24px rgba(15, 23, 42, 0.08);
  }
  .page.page-break {
    page-break-after: always;
    break-after: page;
  }
  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding-bottom: 20px;
    border-bottom: 1px solid #e2e8f0;
  }
  .brand-wrap {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .brand-badge {
    width: 46px;
    height: 46px;
    border-radius: 12px;
    background: #0f172a;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.5px;
  }
  .brand-title {
    font-size: 22px;
    font-weight: 800;
    color: #0f172a;
    letter-spacing: 0.4px;
    text-transform: uppercase;
  }
  .accent { color: #0284c7; }
  .inv-title {
    font-size: 20px;
    font-weight: 800;
    color: #0284c7;
    letter-spacing: 0.5px;
  }
  .info-grid {
    display: grid;
    grid-template-columns: 1.1fr 1.1fr 0.9fr;
    gap: 20px;
    padding: 18px 0;
    border-bottom: 2px solid #0284c7;
  }
  .info-label {
    font-size: 11px;
    font-weight: 700;
    color: #0284c7;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 6px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    margin-top: 4px;
  }
  thead { display: table-header-group; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  .summary-block {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  th {
    padding: 10px 8px;
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.4px;
    color: #0284c7;
    border-bottom: 1.5px solid #cbd5e1;
    text-align: left;
    background: #ffffff;
  }
  td {
    padding: 11px 8px;
    border-bottom: 1px solid #f1f5f9;
    vertical-align: top;
  }
  tbody tr:nth-child(even):not(.slab-row):not(.total-row) {
    background: #f8fafc;
  }
  .slab-row td {
    background: #f1f5f9;
    border-top: 1px solid #cbd5e1;
    border-bottom: 1px solid #e2e8f0;
    padding: 7px 8px;
    font-size: 11px;
  }
  .total-row td {
    background: #e0f2fe;
    border-top: 1.5px solid #0284c7;
    border-bottom: 2px solid #0284c7;
    padding: 9px 8px;
    font-weight: 800;
    color: #0f172a;
  }
  .bottom-grid {
    display: grid;
    grid-template-columns: 1.25fr 1fr;
    gap: 28px;
    margin-top: 22px;
  }
  .totals-box {
    font-size: 12px;
    line-height: 2;
  }
  .totals-row {
    display: flex;
    justify-content: space-between;
  }
  .totals-label {
    color: #0284c7;
    font-weight: 700;
    font-size: 11px;
    text-transform: uppercase;
  }
  .note-box {
    margin-top: 26px;
    padding-top: 12px;
    border-top: 1px solid #e2e8f0;
    font-size: 11px;
    color: #475569;
  }
  @media print {
    body { background: #fff; padding: 12mm 14mm; }
    .page { box-shadow: none; padding: 0; margin: 0 auto; max-width: 100%; }
    .no-print { display: none !important; }
  }
`;

function escHtml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderGstInvoicePageHtml(
  invoice: any,
  settings: BillingSettings,
  logoUrl: string,
  addPageBreak = false
): string {

  const isInterState = Boolean(invoice.is_inter_state);
  const items: any[] = invoice.items || [];

  // Group tax summary by GST rate (e.g. @5%, @18%)
  const slabMap = new Map<
    number,
    { taxable: number; cgst: number; sgst: number; igst: number; total: number }
  >();
  items.forEach((i) => {
    const rate = Number(i.gst_rate ?? 0);
    const cur = slabMap.get(rate) || {
      taxable: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      total: 0,
    };
    cur.taxable += Number(i.taxable_amount || 0);
    cur.cgst += Number(i.cgst_amount || 0);
    cur.sgst += Number(i.sgst_amount || 0);
    cur.igst += Number(i.igst_amount || 0);
    cur.total += Number(i.total_amount || 0);
    slabMap.set(rate, cur);
  });

  const rows = items
    .map(
      (i: any, idx: number) => `
      <tr>
        <td style="text-align:center;color:#64748b;">${idx + 1}</td>
        <td>
          <div style="font-weight:700;color:#0f172a;">${i.name}</div>
          ${i.weight ? `<div style="font-size:11px;color:#64748b;margin-top:2px;">Pack Size: ${i.weight}</div>` : ""}
        </td>
        <td style="text-align:center;font-family:monospace;color:#334155;">${i.hsn || settings.default_hsn || "0910"}</td>
        <td style="text-align:center;font-weight:600;">${Number(i.quantity).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(i.rate).toFixed(2)}</td>
        <td style="text-align:right;">₹${Number(i.taxable_amount).toFixed(2)}</td>
        ${
          isInterState
            ? `<td style="text-align:right;">
                <div>₹${Number(i.igst_amount).toFixed(2)}</div>
                <div style="font-size:10px;color:#64748b;">${Number(i.igst_rate).toFixed(2)}%</div>
              </td>`
            : `<td style="text-align:right;">
                <div>₹${Number(i.cgst_amount).toFixed(2)}</div>
                <div style="font-size:10px;color:#64748b;">${Number(i.cgst_rate).toFixed(2)}%</div>
              </td>
              <td style="text-align:right;">
                <div>₹${Number(i.sgst_amount).toFixed(2)}</div>
                <div style="font-size:10px;color:#64748b;">${Number(i.sgst_rate).toFixed(2)}%</div>
              </td>`
        }
        <td style="text-align:right;font-weight:700;color:#0f172a;">₹${Number(i.total_amount).toFixed(2)}</td>
      </tr>`
    )
    .join("");

  const slabRows = Array.from(slabMap.entries())
    .map(
      ([rate, s]) => `
      <tr class="slab-row">
        <td></td>
        <td></td>
        <td style="text-align:center;color:#475569;font-weight:600;">@${rate}%</td>
        <td></td>
        <td></td>
        <td style="text-align:right;font-weight:600;">₹${s.taxable.toFixed(2)}</td>
        ${
          isInterState
            ? `<td style="text-align:right;font-weight:600;">₹${s.igst.toFixed(2)}</td>`
            : `<td style="text-align:right;font-weight:600;">₹${s.cgst.toFixed(2)}</td>
               <td style="text-align:right;font-weight:600;">₹${s.sgst.toFixed(2)}</td>`
        }
        <td style="text-align:right;font-weight:700;">₹${s.total.toFixed(2)}</td>
      </tr>`
    )
    .join("");

  const addr = invoice.customer_address
    ? typeof invoice.customer_address === "string"
      ? escHtml(invoice.customer_address)
      : `${escHtml(invoice.customer_address.street || "")}${invoice.customer_address.landmark ? ", " + escHtml(invoice.customer_address.landmark) : ""}<br/>${escHtml(invoice.customer_address.city || "")}, ${escHtml(invoice.customer_address.state || "")} - ${escHtml(invoice.customer_address.pincode || "")}`
    : "";

  const grandTotal = Number(invoice.grand_total || 0);
  const roundedTotal = Math.round(grandTotal);
  const roundOff = round2(roundedTotal - grandTotal);
  const isPaid = invoice.payment_status === "paid";
  return `
        <div class="page${addPageBreak ? " page-break" : ""}">
          <!-- Header -->
          <div class="top-bar">
            <div class="brand-wrap">
              <img src="${logoUrl}" alt="${settings.company_name || "RNRFoods"}" style="width:52px;height:52px;object-fit:contain;border-radius:10px;border:1px solid #e2e8f0;background:#fff;padding:3px;" />
              <div>
                <div class="brand-title">${settings.company_name || "RNRFoods"}</div>
                <div style="font-size:11px;color:#64748b;">Pure & Authentic Spices</div>
              </div>
            </div>
            <div style="text-align:right;">
              <div style="font-size:11px;color:#64748b;font-weight:600;">Original for Recipient</div>
              <div class="inv-title">INVOICE ${invoice.invoice_number || invoice.id}</div>
              <div style="margin-top:4px;font-size:11.5px;color:#334155;">
                <div><strong>Date:</strong> ${new Date(invoice.invoice_date || invoice.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</div>
                ${invoice.due_date ? `<div><strong>Due Date:</strong> ${new Date(invoice.due_date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</div>` : ""}
                ${invoice.po_number ? `<div><strong>P.O. No:</strong> ${invoice.po_number}</div>` : ""}
                ${invoice.order_id ? `<div><strong>Order Ref:</strong> #${invoice.order_id}</div>` : ""}
              </div>
            </div>
          </div>

          <!-- 3-Column Party & Supply Details -->
          <div class="info-grid">
            <div>
              <div class="info-label">From</div>
              <div style="font-weight:700;color:#0f172a;">${settings.company_name || "RNRFoods"}</div>
              <div style="color:#475569;margin-top:2px;">${settings.address || ""}</div>
              ${settings.phone ? `<div style="color:#475569;">Ph: ${settings.phone}</div>` : ""}
              ${settings.email ? `<div style="color:#475569;">${settings.email}</div>` : ""}
              ${settings.gstin ? `<div style="margin-top:4px;"><strong>GSTIN:</strong> ${settings.gstin}</div>` : ""}
              ${settings.fssai_number ? `<div><strong>FSSAI:</strong> ${settings.fssai_number}</div>` : ""}
            </div>

            <div>
              <div class="info-label">Bill To / Ship To</div>
              <div style="font-weight:700;color:#0f172a;">${escHtml(invoice.customer_name || "")}</div>
              ${addr ? `<div style="color:#475569;margin-top:2px;">${addr}</div>` : ""}
              <div style="color:#475569;">Ph: ${escHtml(invoice.customer_phone || "")}</div>
              ${invoice.customer_email ? `<div style="color:#475569;">${escHtml(invoice.customer_email)}</div>` : ""}
              <div style="margin-top:4px;"><strong>Place of Supply:</strong> ${escHtml(invoice.customer_state || settings.state || "Maharashtra")}</div>
              ${invoice.customer_gstin ? `<div><strong>GSTIN:</strong> ${escHtml(invoice.customer_gstin)}</div>` : ""}
            </div>

            <div>
              <div class="info-label">Dispatch & Tax Info</div>
              <div><strong>Supply:</strong> ${isInterState ? "Inter-State (IGST)" : "Intra-State (CGST + SGST)"}</div>
              <div><strong>Tax Mode:</strong> ${invoice.tax_inclusive !== false ? "MRP Inclusive" : "Tax Exclusive"}</div>
              ${invoice.payment_mode ? `<div><strong>Mode:</strong> ${escHtml(invoice.payment_mode)}</div>` : ""}
              ${invoice.reverse_charge ? `<div><strong>Reverse Charge:</strong> Yes</div>` : ""}
              ${invoice.waybill_no ? `<div><strong>Waybill No:</strong> ${escHtml(invoice.waybill_no)}</div>` : ""}
              ${invoice.vehicle_no ? `<div><strong>Vehicle No:</strong> ${escHtml(invoice.vehicle_no)}</div>` : ""}
              ${invoice.shipping_method ? `<div><strong>Shipping:</strong> ${escHtml(invoice.shipping_method)}</div>` : ""}
              <div style="margin-top:6px;">
                <span style="display:inline-block;padding:2px 10px;border-radius:999px;font-size:10.5px;font-weight:700;text-transform:uppercase;${isPaid ? "background:#dcfce7;color:#166534;" : "background:#fef3c7;color:#92400e;"}">
                  ${escHtml(invoice.payment_status || "unpaid")}
                </span>
              </div>
              ${invoice.notes ? `<div style="margin-top:6px;font-size:11px;color:#475569;"><strong>Note:</strong> ${escHtml(invoice.notes)}</div>` : ""}
            </div>
          </div>

          <!-- Items Table -->
          <table>
            <thead>
              <tr>
                <th style="text-align:center;width:30px;">No</th>
                <th>Product / Item</th>
                <th style="text-align:center;">HSN</th>
                <th style="text-align:center;">Qty</th>
                <th style="text-align:right;">Unit Price</th>
                <th style="text-align:right;">Taxable</th>
                ${
                  isInterState
                    ? `<th style="text-align:right;">IGST</th>`
                    : `<th style="text-align:right;">CGST</th><th style="text-align:right;">SGST</th>`
                }
                <th style="text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
              ${
                Number(invoice.delivery_charge || 0) > 0
                  ? `<tr>
                      <td></td>
                      <td style="font-weight:600;color:#334155;">Shipping & Packaging</td>
                      <td></td>
                      <td></td>
                      <td style="text-align:right;">₹${Number(invoice.delivery_charge).toFixed(2)}</td>
                      <td style="text-align:right;">₹${Number(invoice.delivery_charge).toFixed(2)}</td>
                      ${isInterState ? `<td></td>` : `<td></td><td></td>`}
                      <td style="text-align:right;font-weight:600;">₹${Number(invoice.delivery_charge).toFixed(2)}</td>
                    </tr>`
                  : ""
              }
              ${slabRows}
              <tr class="total-row">
                <td colspan="5" style="text-align:right;text-transform:uppercase;font-size:11px;color:#0284c7;">Total</td>
                <td style="text-align:right;">₹${Number(invoice.taxable_total || 0).toFixed(2)}</td>
                ${
                  isInterState
                    ? `<td style="text-align:right;">₹${Number(invoice.igst_total || 0).toFixed(2)}</td>`
                    : `<td style="text-align:right;">₹${Number(invoice.cgst_total || 0).toFixed(2)}</td>
                       <td style="text-align:right;">₹${Number(invoice.sgst_total || 0).toFixed(2)}</td>`
                }
                <td style="text-align:right;">₹${grandTotal.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>

          <!-- Bottom Summary (never splits across pages) -->
          <div class="summary-block">
          <div class="bottom-grid">
            <div>
              <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:700;">Total in Words</div>
              <div style="font-weight:700;color:#0f172a;margin-top:3px;font-size:12.5px;">
                ₹ ${numberToWords(roundedTotal)}
              </div>

              ${
                settings.bank_name || settings.upi_id
                  ? `<div style="margin-top:14px;padding:10px 12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;font-size:11px;">
                      <div style="font-weight:700;color:#0284c7;text-transform:uppercase;font-size:10px;margin-bottom:3px;">Bank / UPI Payment Details</div>
                      ${settings.bank_name ? `<div>${settings.bank_name} • A/C: <strong>${settings.account_number}</strong> • IFSC: <strong>${settings.ifsc_code}</strong></div>` : ""}
                      ${settings.upi_id ? `<div>UPI ID: <strong>${settings.upi_id}</strong></div>` : ""}
                    </div>`
                  : ""
              }

              <div style="margin-top:26px;">
                <div style="font-size:10.5px;font-weight:700;color:#0284c7;text-transform:uppercase;">Authorized Signatory</div>
                <div style="margin-top:32px;width:180px;border-top:1px solid #94a3b8;padding-top:4px;font-size:11px;color:#475569;">
                  For ${settings.company_name || "RNRFoods"}
                </div>
              </div>
            </div>

            <div class="totals-box">
              <div class="totals-row">
                <span class="totals-label">Total Before Tax</span>
                <span>₹${Number(invoice.taxable_total || 0).toFixed(2)}</span>
              </div>
              ${
                isInterState
                  ? `<div class="totals-row"><span class="totals-label">IGST</span><span>₹${Number(invoice.igst_total || 0).toFixed(2)}</span></div>`
                  : `<div class="totals-row"><span class="totals-label">CGST</span><span>₹${Number(invoice.cgst_total || 0).toFixed(2)}</span></div>
                     <div class="totals-row"><span class="totals-label">SGST</span><span>₹${Number(invoice.sgst_total || 0).toFixed(2)}</span></div>`
              }
              <div class="totals-row">
                <span class="totals-label">Total Tax Amount</span>
                <span>₹${Number(invoice.tax_total || 0).toFixed(2)}</span>
              </div>
              ${
                Number(invoice.discount_amount || 0) > 0
                  ? `<div class="totals-row" style="color:#16a34a;"><span>DISCOUNT</span><span>(-) ₹${Number(invoice.discount_amount).toFixed(2)}</span></div>`
                  : ""
              }
              ${
                Number(invoice.delivery_charge || 0) > 0
                  ? `<div class="totals-row"><span class="totals-label">Delivery Charge</span><span>₹${Number(invoice.delivery_charge).toFixed(2)}</span></div>`
                  : ""
              }
              ${
                Math.abs(roundOff) > 0
                  ? `<div class="totals-row"><span class="totals-label">Rounded Off</span><span>${roundOff >= 0 ? "+" : ""}₹${roundOff.toFixed(2)}</span></div>`
                  : ""
              }
              <div class="totals-row" style="border-top:2px solid #0284c7;padding-top:6px;margin-top:6px;font-size:15px;font-weight:800;color:#0f172a;">
                <span style="color:#0284c7;">TOTAL AMOUNT</span>
                <span>₹${roundedTotal.toLocaleString("en-IN")}.00</span>
              </div>
              <div class="totals-row" style="font-size:13px;font-weight:700;color:${isPaid ? "#166534" : "#0f172a"};">
                <span class="totals-label">${isPaid ? "Amount Paid" : "Amount Due"}</span>
                <span>₹${isPaid ? "0.00" : `${roundedTotal.toLocaleString("en-IN")}.00`}</span>
              </div>
            </div>
          </div>

          <div class="note-box">
            ${invoice.remarks ? `<div style="margin-bottom:6px;"><strong style="color:#0284c7;text-transform:uppercase;font-size:10px;">Remarks:</strong> ${escHtml(invoice.remarks)}</div>` : ""}
            <strong style="color:#0284c7;text-transform:uppercase;font-size:10px;">Note / Terms & Conditions:</strong><br/>
            ${escHtml(invoice.terms || settings.terms || "Thank you for your business.")}
          </div>
          </div>
        </div>
  `;
}

function deliverPrintableHtml(win: Window | null, html: string): boolean {
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }
  if (typeof document !== "undefined") {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    const idoc = iframe.contentWindow?.document;
    if (idoc) {
      idoc.open();
      idoc.write(html);
      idoc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => iframe.remove(), 2000);
      }, 300);
      return true;
    }
    iframe.remove();
  }
  return false;
}

export function openPrintableBulkGstInvoices(
  invoices: any[],
  settings: BillingSettings
): boolean {
  if (!invoices.length) return false;
  const win = typeof window !== "undefined" ? window.open("", "_blank", "width=960,height=1000") : null;

  const logoUrl =
    typeof window !== "undefined" ? `${window.location.origin}/logo.png` : "/logo.png";

  const pagesHtml = invoices
    .map((inv, idx) =>
      renderGstInvoicePageHtml(inv, settings, logoUrl, idx < invoices.length - 1)
    )
    .join("\n");

  const docTitle =
    invoices.length === 1
      ? `Tax Invoice ${invoices[0].invoice_number || invoices[0].id}`
      : `Tax Invoices (${invoices.length} Bills)`;

  const html = `
    <html>
      <head>
        <title>${docTitle}</title>
        <style>${GST_INVOICE_STYLES}</style>
      </head>
      <body>
        <div class="no-print" style="max-width:820px;margin:0 auto 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div style="font-size:12px;font-weight:600;color:#475569;">
            ${invoices.length === 1 ? "1 Tax Invoice ready" : `${invoices.length} Tax Invoices ready — click Print / Save as PDF to export all in 1 PDF`}
          </div>
          <button onclick="window.print()" style="padding:10px 20px;background:#0f172a;color:#fff;border:none;border-radius:8px;font-weight:700;font-size:12px;cursor:pointer;">Print / Save as PDF</button>
        </div>
        ${pagesHtml}
      </body>
    </html>
  `;
  return deliverPrintableHtml(win, html);
}

export function openPrintableGstInvoice(invoice: any, settings: BillingSettings) {
  return openPrintableBulkGstInvoices([invoice], settings);
}

export async function openPrintableDeliveryLabel(data: {
  orderId: string;
  customerName: string;
  phone: string;
  address: any;
  items: { name: string; weight?: string; quantity: number }[];
  totalAmount: number;
  paymentStatus?: string;
  notes?: string;
  createdAt?: string;
  settings: BillingSettings;
}) {
  return openPrintableBulkDeliveryLabels([data], data.settings);
}

export async function openPrintableBulkDeliveryLabels(
  labels: {
    orderId: string;
    customerName: string;
    phone: string;
    address: any;
    items: { name: string; weight?: string; quantity: number }[];
    totalAmount: number;
    paymentStatus?: string;
    notes?: string;
    createdAt?: string;
  }[],
  settings: BillingSettings
) {
  if (!labels || labels.length === 0) return false;
  const win = typeof window !== "undefined" ? window.open("", "_blank", "width=950,height=1000") : null;
  if (win) {
    win.document.open();
    win.document.write(
      `<!DOCTYPE html><html><body style="font-family:system-ui;padding:32px;text-align:center;color:#333;">Generating ${labels.length} delivery slip(s)...</body></html>`
    );
    win.document.close();
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const qrUrls = await Promise.all(
    labels.map((data) => {
      const payload = origin
        ? `${origin}/box/${data.orderId}`
        : `RNR-BOX:${data.orderId}`;
      return QRCode.toDataURL(payload, {
        width: 240,
        margin: 1,
        errorCorrectionLevel: "L",
      });
    })
  );

  const cardsHtml = labels
    .map((data, idx) => {
      const addr = data.address
        ? typeof data.address === "string"
          ? escHtml(data.address)
          : `${escHtml(data.address.street || "")}${data.address.landmark ? ", " + escHtml(data.address.landmark) : ""}<br/>${escHtml(data.address.city || "")}, ${escHtml(data.address.state || "")} - <strong>${escHtml(data.address.pincode || "")}</strong>`
        : "";

      const totalQty = (data.items || []).reduce(
        (s, i) => s + (Number(i.quantity) || 1),
        0
      );
      const isCod = data.paymentStatus === "cod";
      const dateStr = data.createdAt
        ? new Date(data.createdAt).toLocaleDateString("en-IN")
        : new Date().toLocaleDateString("en-IN");
      const qrDataUrl = qrUrls[idx];

      return `
        <div class="label">
          <!-- Top Payment & Order Banner -->
          <div class="pay-bar">
            <div style="font-weight:800;font-size:11.5px;">
              ${isCod ? `COD COLLECT AMOUNT: Rs. ${Number(data.totalAmount || 0).toFixed(2)}` : `PREPAID ORDER • VALUE: Rs. ${Number(data.totalAmount || 0).toFixed(2)}`}
            </div>
            <div style="font-family:monospace;font-weight:800;font-size:11px;">#${data.orderId}</div>
          </div>

          <!-- Delivery Address + Box QR -->
          <div class="sec">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div style="flex:1;min-width:0;">
                <div class="lbl-head">DELIVERY ADDRESS (TO):</div>
                <div style="font-size:15px;font-weight:800;color:#000;">${escHtml(data.customerName)}</div>
                <div style="font-size:12px;line-height:1.4;margin-top:3px;">${addr}</div>
                <div style="font-size:12.5px;font-weight:800;margin-top:4px;">Ph: ${escHtml(data.phone)}</div>
                ${data.notes ? `<div style="font-size:10.5px;background:#f3f4f6;padding:4px 7px;margin-top:5px;border-left:2.5px solid #111;"><strong>Note:</strong> ${escHtml(data.notes)}</div>` : ""}
              </div>
              <div style="display:flex;flex-direction:column;gap:4px;align-items:center;flex-shrink:0;">
                <img src="${qrDataUrl}" alt="Order QR" style="width:108px;height:108px;border:1px solid #ddd;padding:3px;background:#fff;image-rendering:pixelated;" />
                <div style="font-size:8px;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;text-align:center;">
                  SCAN FOR ITEMS &amp; DISPATCH
                </div>
              </div>
            </div>
          </div>

          <!-- Sold By / Seller Details -->
          <div class="sec" style="font-size:10.5px;line-height:1.35;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <img src="${origin ? `${origin}/logo.png` : "/logo.png"}" alt="Logo" style="width:28px;height:28px;object-fit:contain;border-radius:4px;" />
                <div>
                  <div><strong>Sold By / Ship From:</strong> ${settings.company_name || "RNR Foods"}</div>
                  <div>${settings.address || ""}${settings.phone ? ` • Ph: ${settings.phone}` : ""}</div>
                </div>
              </div>
              <div style="text-align:right;flex-shrink:0;">
                <div class="surface-box">
                  <div style="font-size:9px;font-weight:800;letter-spacing:0.6px;">SURFACE</div>
                  <div style="font-size:8px;border-top:1px solid #111;margin-top:2px;padding-top:2px;">${isCod ? "COD" : "PREPAID"}</div>
                </div>
              </div>
            </div>
            <div style="display:flex;gap:12px;margin-top:3px;">
              ${settings.gstin ? `<span><strong>GSTIN:</strong> ${settings.gstin}</span>` : ""}
              ${settings.fssai_number ? `<span><strong>FSSAI:</strong> ${settings.fssai_number}</span>` : ""}
            </div>
          </div>

          <!-- Compact Summary (Full Item List inside QR) -->
          <div class="sec" style="background:#f9fafb;display:flex;justify-content:space-between;align-items:center;font-size:10.5px;font-weight:700;">
            <span>Total Units in Box: ${totalQty} pcs (${(data.items || []).length} SKUs)</span>
            <span style="font-size:9.5px;color:#444;">Full list inside QR</span>
          </div>

          <!-- Footer Meta & Declaration -->
          <div class="foot">
            <div style="display:flex;justify-content:space-between;font-size:9.5px;font-weight:700;margin-bottom:2px;">
              <span>Order ID: #${data.orderId}</span>
              <span>Date: ${dateStr}</span>
            </div>
            <div style="font-size:8.5px;color:#444;">
              Customer Self Declaration: The goods sold are intended for end user consumption. Not for resale.
            </div>
            <div style="text-align:right;font-size:9.5px;font-weight:800;margin-top:3px;">
              Ordered Through: ${settings.company_name || "RNR Foods"}
            </div>
          </div>
        </div>
      `;
    })
    .join("");

  const html = `<!DOCTYPE html>
    <html>
      <head>
        <title>Delivery Labels (${labels.length})</title>
        <style>
          @page { size: A4 portrait; margin: 0; }
          * { box-sizing: border-box; }
          body { font-family: Arial, sans-serif; margin: 0; padding: 14px; background: #fff; color: #111; }
          .toolbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid #ddd; }
          .grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 6mm;
            align-content: start;
          }
          .grid .label {
            border: 1.5px dashed #111;
            display: flex;
            flex-direction: column;
            break-inside: avoid;
            page-break-inside: avoid;
            background: #fff;
            overflow: hidden;
          }
          .grid.thermal { grid-template-columns: 1fr; max-width: 105mm; margin: 0 auto; }
          .grid.thermal .label { page-break-after: always; }
          .pay-bar {
            background: #e5e7eb;
            border-bottom: 1.5px solid #111;
            padding: 6px 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .sec { padding: 7px 10px; border-bottom: 1px solid #111; }
          .lbl-head { font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 2px; }
          .surface-box {
            border: 1.5px solid #111;
            padding: 3px 7px;
            text-align: center;
            flex-shrink: 0;
          }
          .items-tbl { width: 100%; border-collapse: collapse; font-size: 10px; border-bottom: 1px solid #111; }
          .items-tbl th { background: #f3f4f6; text-align: left; padding: 4px 10px; border-bottom: 1px solid #111; font-size: 9.5px; }
          .items-tbl td { padding: 3.5px 10px; border-bottom: 1px solid #e5e7eb; }
          .foot { padding: 6px 10px; background: #fafafa; margin-top: auto; }
          .btn { padding: 8px 14px; border-radius: 6px; font-weight: 700; font-size: 12px; cursor: pointer; border: 1px solid #111; background: #fff; color: #111; }
          .btn.primary { background: #111; color: #fff; }
          @media print {
            .no-print { display: none !important; }
            body { padding: 8mm; }
          }
        </style>
      </head>
      <body>
        <div class="toolbar no-print">
          <div style="font-size:13px;font-weight:700;">${labels.length} Delivery Slip${labels.length > 1 ? "s" : ""} (4 per A4 Sheet)</div>
          <div style="display:flex;gap:8px;">
            <button class="btn" onclick="document.getElementById('lblGrid').classList.remove('thermal')">A4 Sheet (4 Labels / Page)</button>
            <button class="btn" onclick="document.getElementById('lblGrid').classList.add('thermal')">Thermal (1 / Page)</button>
            <button class="btn primary" onclick="window.print()">Print All (${labels.length})</button>
          </div>
        </div>
        <div id="lblGrid" class="grid">
          ${cardsHtml}
        </div>
      </body>
    </html>
  `;
  return deliverPrintableHtml(win, html);
}
