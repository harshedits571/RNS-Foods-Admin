import QRCode from "qrcode";

export type BarcodeLabelItem = {
  productId: string;
  productName: string;
  weightLabel: string;
  price: number;
  barcode: string;
  batchNo?: string;
  expiryDate?: string;
  copies?: number;
};

export type StickerLayoutConfig = {
  preset: "65" | "48" | "24" | "custom";
  columns: number;
  rows: number;
  pageMarginTopMm: number;
  pageMarginLeftMm: number;
  colGapMm: number;
  rowGapMm: number;
  labelHeightMm: number;
  displayMode: "qr_with_info" | "qr_only";
  qrSizePx: number;
  showProductName: boolean;
  showWeightPrice: boolean;
  showBatch: boolean;
  showExpiry: boolean;
  showBarcodeText: boolean;
  showBorder: boolean;
};

export const STICKER_PRESETS: Record<
  "65" | "48" | "24",
  Omit<StickerLayoutConfig, "displayMode" | "showProductName" | "showWeightPrice" | "showBatch" | "showExpiry" | "showBarcodeText" | "showBorder">
> = {
  "65": {
    preset: "65",
    columns: 5,
    rows: 13,
    pageMarginTopMm: 10.7,
    pageMarginLeftMm: 4.7,
    colGapMm: 2.5,
    rowGapMm: 0,
    labelHeightMm: 21.2,
    qrSizePx: 54,
  },
  "48": {
    preset: "48",
    columns: 4,
    rows: 12,
    pageMarginTopMm: 13,
    pageMarginLeftMm: 8,
    colGapMm: 2,
    rowGapMm: 0,
    labelHeightMm: 22.5,
    qrSizePx: 60,
  },
  "24": {
    preset: "24",
    columns: 3,
    rows: 8,
    pageMarginTopMm: 12.9,
    pageMarginLeftMm: 7,
    colGapMm: 2.5,
    rowGapMm: 0,
    labelHeightMm: 33.9,
    qrSizePx: 76,
  },
};

export const DEFAULT_STICKER_CONFIG: StickerLayoutConfig = {
  ...STICKER_PRESETS["65"],
  displayMode: "qr_with_info",
  showProductName: true,
  showWeightPrice: true,
  showBatch: true,
  showExpiry: false,
  showBarcodeText: false,
  showBorder: false,
};

/**
 * Builds the QR string for a product label.
 * When batchNo or expiryDate is present, encodes `RNR-QR|<barcode>|<batchNo>|<expiryDate>`
 * so scanning recovers both the product variant AND batch details.
 */
export function buildQrPayload(item: {
  barcode: string;
  batchNo?: string;
  expiryDate?: string;
}): string {
  const b = (item.batchNo || "").trim();
  const e = (item.expiryDate || "").trim();
  if (!b && !e) return item.barcode;
  return `RNR-QR|${item.barcode}|${b}|${e}`;
}

export function parseScannedQrPayload(raw: string): {
  code: string;
  batchNo?: string;
  expiryDate?: string;
} {
  const trimmed = raw.trim();
  if (trimmed.toUpperCase().startsWith("RNR-QR|")) {
    const parts = trimmed.split("|");
    return {
      code: (parts[1] || "").trim(),
      batchNo: (parts[2] || "").trim() || undefined,
      expiryDate: (parts[3] || "").trim() || undefined,
    };
  }
  if (trimmed.startsWith("{")) {
    try {
      const obj = JSON.parse(trimmed);
      if (obj?.code || obj?.barcode) {
        return {
          code: String(obj.code || obj.barcode).trim(),
          batchNo: obj.batchNo || obj.batch_no || undefined,
          expiryDate: obj.expiryDate || obj.expiry_date || undefined,
        };
      }
    } catch {
      // not JSON
    }
  }
  return { code: trimmed };
}

/**
 * Generates a clean, uppercase SKU/barcode identifier for a product variant
 * when no factory EAN/UPC barcode is provided.
 */
export function generateVariantBarcode(
  slugOrName: string,
  weightLabel: string
): string {
  const cleanSlug = (slugOrName || "ITEM")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 14);
  const cleanWeight = (weightLabel || "STD")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "")
    .slice(0, 8);
  return `RNR-${cleanSlug}-${cleanWeight}`;
}

export function getEffectiveVariantBarcode(
  product: { name?: string; slug?: string },
  variant: { weight_label?: string; barcode?: string }
): string {
  const explicit = (variant.barcode || "").trim();
  if (explicit) return explicit;
  return generateVariantBarcode(
    product.slug || product.name || "ITEM",
    variant.weight_label || "STD"
  );
}

export function findProductVariantByBarcode<
  T extends {
    id: string;
    name: string;
    slug?: string;
    variants?: Array<{
      weight_label: string;
      price: number;
      stock_quantity?: number;
      barcode?: string;
    }>;
  }
>(products: T[], scannedCode: string) {
  const parsed = parseScannedQrPayload(scannedCode);
  const needle = parsed.code.trim().toUpperCase();
  if (!needle) return null;

  for (const product of products) {
    const variants = Array.isArray(product.variants) ? product.variants : [];
    for (let idx = 0; idx < variants.length; idx++) {
      const v = variants[idx];
      const explicit = (v.barcode || "").trim().toUpperCase();
      const generated = generateVariantBarcode(
        product.slug || product.name,
        v.weight_label
      ).toUpperCase();

      if (explicit === needle || generated === needle) {
        return {
          product,
          variant: v,
          variantIndex: idx,
          barcode: explicit || generated,
          batchNo: parsed.batchNo,
          expiryDate: parsed.expiryDate,
        };
      }
    }
  }
  return null;
}

/**
 * Opens a customizable print-ready A4 sticker sheet of QR labels (65, 48, 24, or custom).
 */
export async function openPrintableBarcodeLabels(
  items: BarcodeLabelItem[],
  config: StickerLayoutConfig = DEFAULT_STICKER_CONFIG
): Promise<boolean> {
  if (items.length === 0) return false;

  // Open window synchronously before async QR rendering so browsers never block it as a popup
  const win = typeof window !== "undefined" ? window.open("", "_blank") : null;
  if (win) {
    win.document.open();
    win.document.write(
      `<!DOCTYPE html><html><body style="font-family:system-ui;padding:32px;text-align:center;color:#333;">Generating ${items.length} QR label(s)...</body></html>`
    );
    win.document.close();
  }

  // Expand copies and pre-render unique QR data URLs
  const expanded: BarcodeLabelItem[] = [];
  for (const item of items) {
    const count = Math.max(1, Math.min(500, Number(item.copies) || 1));
    for (let i = 0; i < count; i++) {
      expanded.push(item);
    }
  }

  const qrCache = new Map<string, string>();
  await Promise.all(
    items.map(async (item) => {
      const payload = buildQrPayload(item);
      if (!qrCache.has(payload)) {
        const dataUrl = await QRCode.toDataURL(payload, {
          width: Math.max(140, config.qrSizePx * 3),
          margin: 0,
          errorCorrectionLevel: "M",
        });
        qrCache.set(payload, dataUrl);
      }
    })
  );

  const perPage = Math.max(1, config.columns * config.rows);
  const pages: BarcodeLabelItem[][] = [];
  for (let i = 0; i < expanded.length; i += perPage) {
    pages.push(expanded.slice(i, i + perPage));
  }

  const pagesHtml = pages
    .map((pageItems, pageIdx) => {
      const cardsHtml = pageItems
        .map((item) => {
          const payload = buildQrPayload(item);
          const qrDataUrl = qrCache.get(payload) || "";
          if (config.displayMode === "qr_only") {
            return `
              <div class="label-card qr-only">
                <img src="${qrDataUrl}" alt="${escapeHtml(item.barcode)}" class="qr" />
              </div>`;
          }
          return `
            <div class="label-card">
              <img src="${qrDataUrl}" alt="${escapeHtml(item.barcode)}" class="qr" />
              <div class="meta">
                ${config.showProductName ? `<div class="name">${escapeHtml(item.productName)}</div>` : ""}
                ${
                  config.showWeightPrice
                    ? `<div class="row"><span class="weight">${escapeHtml(item.weightLabel)}</span><span class="price">₹${Number(item.price || 0).toLocaleString("en-IN")}</span></div>`
                    : ""
                }
                ${config.showBatch && item.batchNo ? `<div class="batch">B: ${escapeHtml(item.batchNo)}</div>` : ""}
                ${config.showExpiry && item.expiryDate ? `<div class="exp">Exp: ${escapeHtml(item.expiryDate)}</div>` : ""}
                ${config.showBarcodeText ? `<div class="code">${escapeHtml(item.barcode)}</div>` : ""}
              </div>
            </div>`;
        })
        .join("");

      return `<div class="sheet${pageIdx < pages.length - 1 ? " page-break" : ""}">${cardsHtml}</div>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>RNRFoods QR Sticker Sheet (${expanded.length} labels)</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; color: #111; background: #f3f4f6; }
    .toolbar {
      display: flex; justify-content: space-between; align-items: center; gap: 12px;
      padding: 12px 18px; background: #111; color: #fff; position: sticky; top: 0; z-index: 10;
    }
    .toolbar button {
      background: #fff; color: #111; border: none; padding: 8px 18px;
      border-radius: 6px; font-weight: 700; cursor: pointer; font-size: 13px;
    }
    .sheet {
      width: 210mm;
      min-height: 297mm;
      margin: 12px auto;
      background: #fff;
      padding: ${config.pageMarginTopMm}mm ${config.pageMarginLeftMm}mm;
      display: grid;
      grid-template-columns: repeat(${config.columns}, 1fr);
      grid-auto-rows: ${config.labelHeightMm}mm;
      column-gap: ${config.colGapMm}mm;
      row-gap: ${config.rowGapMm}mm;
      align-content: start;
      box-shadow: 0 2px 12px rgba(0,0,0,0.08);
    }
    .sheet.page-break { page-break-after: always; break-after: page; }
    .label-card {
      height: ${config.labelHeightMm}mm;
      padding: 1.5mm 2mm;
      display: flex;
      align-items: center;
      gap: 2mm;
      overflow: hidden;
      border: ${config.showBorder ? "0.3mm dashed #bbb" : "none"};
      border-radius: ${config.showBorder ? "1.5mm" : "0"};
    }
    .label-card.qr-only {
      justify-content: center;
      padding: 1mm;
    }
    .qr {
      width: ${config.qrSizePx}px;
      height: ${config.qrSizePx}px;
      max-height: calc(${config.labelHeightMm}mm - 2.5mm);
      max-width: calc(${config.labelHeightMm}mm - 2.5mm);
      object-fit: contain;
      flex-shrink: 0;
      image-rendering: pixelated;
    }
    .meta { min-width: 0; flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 1px; }
    .name { font-size: 8.5px; font-weight: 700; line-height: 1.15; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .row { display: flex; align-items: center; gap: 4px; font-size: 8px; }
    .weight { font-weight: 700; background: #efefef; padding: 0.5px 3px; border-radius: 2px; }
    .price { font-weight: 800; }
    .batch { font-family: monospace; font-size: 7.5px; font-weight: 700; color: #111; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .exp { font-size: 7px; color: #555; }
    .code { font-family: monospace; font-size: 6.5px; color: #555; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    @media print {
      body { background: #fff; }
      .toolbar { display: none; }
      .sheet { margin: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <div>
      <strong>RNRFoods Sticker Sheet</strong> · ${expanded.length} labels (${config.columns}×${config.rows} = ${perPage}/page, ${pages.length} page${pages.length > 1 ? "s" : ""})
    </div>
    <button onclick="window.print()">Print / Save PDF</button>
  </div>
  ${pagesHtml}
</body>
</html>`;

  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    return true;
  }

  // Fallback if browser popup blocker still blocked window.open: print via hidden iframe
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

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
