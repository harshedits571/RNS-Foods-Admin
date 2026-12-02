import QRCode from "qrcode";

export type BarcodeLabelItem = {
  productId: string;
  productName: string;
  weightLabel: string;
  price: number;
  barcode: string;
};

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
  const needle = scannedCode.trim().toUpperCase();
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
        };
      }
    }
  }
  return null;
}

/**
 * Opens a print-ready A4 sticker sheet of QR/Barcode labels for pouches & boxes.
 */
export async function openPrintableBarcodeLabels(items: BarcodeLabelItem[]) {
  if (items.length === 0) return;

  const rendered = await Promise.all(
    items.map(async (item) => {
      const qrDataUrl = await QRCode.toDataURL(item.barcode, {
        width: 180,
        margin: 1,
      });
      return { ...item, qrDataUrl };
    })
  );

  const cardsHtml = rendered
    .map(
      (item) => `
      <div class="label-card">
        <img src="${item.qrDataUrl}" alt="${escapeHtml(item.barcode)}" class="qr" />
        <div class="meta">
          <div class="brand">RNRFOODS</div>
          <div class="name">${escapeHtml(item.productName)}</div>
          <div class="row">
            <span class="weight">${escapeHtml(item.weightLabel)}</span>
            <span class="price">₹${Number(item.price || 0).toLocaleString("en-IN")}</span>
          </div>
          <div class="code">${escapeHtml(item.barcode)}</div>
        </div>
      </div>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>RNRFoods Product QR & Barcode Labels</title>
  <style>
    @page { size: A4; margin: 10mm; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; color: #111; }
    .toolbar {
      display: flex; justify-content: space-between; align-items: center;
      padding: 12px 16px; background: #111; color: #fff; margin-bottom: 12px;
      border-radius: 8px;
    }
    .toolbar button {
      background: #fff; color: #111; border: none; padding: 8px 16px;
      border-radius: 6px; font-weight: 700; cursor: pointer;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8mm;
    }
    .label-card {
      border: 1px dashed #bbb; border-radius: 8px; padding: 8px;
      display: flex; align-items: center; gap: 10px; break-inside: avoid;
      background: #fff;
    }
    .qr { width: 68px; height: 68px; flex-shrink: 0; }
    .meta { min-width: 0; flex: 1; }
    .brand { font-size: 9px; font-weight: 800; letter-spacing: 0.08em; color: #666; }
    .name { font-size: 12px; font-weight: 700; line-height: 1.25; margin: 2px 0 4px; word-break: break-word; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-bottom: 3px; }
    .weight { font-size: 10px; font-weight: 700; background: #f3f3f3; padding: 2px 6px; border-radius: 4px; }
    .price { font-size: 12px; font-weight: 800; }
    .code { font-family: monospace; font-size: 9px; color: #444; word-break: break-all; }
    @media print { .toolbar { display: none; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <div><strong>RNRFoods QR / Barcode Labels</strong> (${rendered.length} labels)</div>
    <button onclick="window.print()">Print Labels</button>
  </div>
  <div class="grid">${cardsHtml}</div>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}

function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
