import crypto from "crypto";
import nodemailer from "nodemailer";
import { collection, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export type AudienceSegment =
  | "all"
  | "customers"
  | "wholesalers"
  | "repeat_buyers";

export type CampaignRecipient = {
  key: string;
  name: string;
  email: string;
  phone: string;
  isWholesaler: boolean;
  orderCount: number;
};

export type CampaignProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  weight?: string;
  image?: string;
};

export type CampaignLog = {
  id: string;
  channel: "email" | "whatsapp";
  campaignType: "promotional" | "custom";
  segment: string;
  subject: string;
  message: string;
  productNames: string[];
  provider: string;
  totalTargets: number;
  sentCount: number;
  failedCount: number;
  created_at: string;
};

const CAMPAIGN_LOGS_DOC = "campaign_logs_v1";
const UNSUB_DOC = "email_unsubscribes_v1";

export function escHtml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getUnsubSecret(): string {
  return (
    process.env.UNSUBSCRIBE_SECRET ||
    process.env.RESEND_API_KEY ||
    process.env.GMAIL_APP_PASSWORD ||
    process.env.SMTP_PASS ||
    "rnrfoods-unsub-key"
  );
}

export function signUnsubscribeToken(email: string): string {
  return crypto
    .createHmac("sha256", getUnsubSecret())
    .update(email.trim().toLowerCase())
    .digest("hex")
    .slice(0, 24);
}

export function getStorefrontUrl(): string {
  return (
    process.env.NEXT_PUBLIC_STOREFRONT_URL ||
    process.env.STOREFRONT_URL ||
    "https://rnrfoods.com"
  ).replace(/\/$/, "");
}

export function getEmailProviderStatus() {
  if (process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL) {
    return {
      configured: true,
      provider: "resend" as const,
      label: `Resend (${process.env.RESEND_FROM_EMAIL})`,
    };
  }
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    return {
      configured: true,
      provider: "smtp" as const,
      label: `Custom SMTP (${process.env.SMTP_FROM || process.env.SMTP_USER})`,
    };
  }
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    return {
      configured: true,
      provider: "gmail" as const,
      label: `Gmail (${process.env.GMAIL_USER})`,
    };
  }
  return {
    configured: false,
    provider: "none" as const,
    label: "Not configured (add GMAIL_USER + GMAIL_APP_PASSWORD or RESEND_API_KEY)",
  };
}

export function getWhatsAppProviderStatus() {
  if (process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
    return {
      configured: true,
      provider: "meta_cloud" as const,
      label: "Meta WhatsApp Cloud API Connected",
    };
  }
  return {
    configured: false,
    provider: "manual_links" as const,
    label: "Quick WhatsApp Links (Add WHATSAPP_TOKEN for 1-click auto-send)",
  };
}

export async function getUnsubscribedEmails(): Promise<Set<string>> {
  const snap = await getDoc(doc(db, "site_settings", UNSUB_DOC));
  if (!snap.exists()) return new Set();
  const list = snap.data()?.emails;
  if (!Array.isArray(list)) return new Set();
  return new Set(list.map((e: unknown) => String(e || "").trim().toLowerCase()).filter(Boolean));
}

export async function collectCampaignAudience(
  segment: AudienceSegment = "all"
): Promise<{
  recipients: CampaignRecipient[];
  unsubscribedCount: number;
}> {
  const [ordersSnap, profilesSnap, wholesalersSnap, unsubSet] = await Promise.all([
    getDocs(collection(db, "orders")),
    getDocs(collection(db, "customer_profiles")),
    getDoc(doc(db, "site_settings", "wholesalers_v1")),
    getUnsubscribedEmails(),
  ]);

  const map = new Map<string, CampaignRecipient>();

  const upsert = (raw: {
    name?: string;
    email?: string;
    phone?: string;
    isWholesaler?: boolean;
    addOrder?: boolean;
  }) => {
    const email = String(raw.email || "").trim().toLowerCase();
    const phoneDigits = String(raw.phone || "").replace(/\D/g, "").slice(-10);
    const phone = phoneDigits.length === 10 ? phoneDigits : String(raw.phone || "").trim();
    if (!email && !phone) return;
    if (email && unsubSet.has(email)) return;

    const key = email || `ph:${phone}`;
    const existing = map.get(key);
    if (existing) {
      if (!existing.name && raw.name) existing.name = raw.name.trim();
      if (!existing.phone && phone) existing.phone = phone;
      if (!existing.email && email) existing.email = email;
      if (raw.isWholesaler) existing.isWholesaler = true;
      if (raw.addOrder) existing.orderCount += 1;
    } else {
      map.set(key, {
        key,
        name: String(raw.name || "Customer").trim() || "Customer",
        email,
        phone,
        isWholesaler: Boolean(raw.isWholesaler),
        orderCount: raw.addOrder ? 1 : 0,
      });
    }
  };

  ordersSnap.docs.forEach((d) => {
    const o = d.data();
    upsert({
      name: o.customer_name,
      email: o.email,
      phone: o.phone,
      addOrder: true,
    });
  });

  profilesSnap.docs.forEach((d) => {
    const p = d.data();
    const firstAddr = Array.isArray(p.addresses) ? p.addresses[0] : null;
    upsert({
      name: p.name || firstAddr?.name,
      email: p.email,
      phone: p.phone || firstAddr?.phone,
    });
  });

  const wholesalersList = wholesalersSnap.exists()
    ? wholesalersSnap.data()?.items
    : [];
  if (Array.isArray(wholesalersList)) {
    wholesalersList.forEach((w: any) => {
      upsert({
        name: w.contact_name || w.business_name,
        email: w.email,
        phone: w.phone,
        isWholesaler: true,
      });
    });
  }

  let recipients = Array.from(map.values());
  if (segment === "wholesalers") {
    recipients = recipients.filter((r) => r.isWholesaler);
  } else if (segment === "customers") {
    recipients = recipients.filter((r) => !r.isWholesaler);
  } else if (segment === "repeat_buyers") {
    recipients = recipients.filter((r) => r.orderCount >= 2);
  }

  return { recipients, unsubscribedCount: unsubSet.size };
}

export function buildCampaignEmailHtml(params: {
  recipientName: string;
  recipientEmail: string;
  subject: string;
  headline: string;
  message: string;
  products: CampaignProduct[];
  ctaText?: string;
  ctaUrl?: string;
  inboxStyle?: "primary" | "promo";
  bannerImageUrl?: string;
  bannerImages?: string[];
}): string {
  const storeUrl = getStorefrontUrl();
  const token = signUnsubscribeToken(params.recipientEmail);
  const unsubUrl = `${storeUrl}/api/v1/unsubscribe?e=${encodeURIComponent(
    params.recipientEmail
  )}&t=${encodeURIComponent(token)}`;
  const safeBody = escHtml(params.message).replace(/\n/g, "<br/>");
  const ctaHref = params.ctaUrl?.trim() || `${storeUrl}/products`;
  const ctaLabel = params.ctaText?.trim() || "Visit RNRFoods Store";
  const rawList = Array.isArray(params.bannerImages) && params.bannerImages.length > 0
    ? params.bannerImages
    : params.bannerImageUrl
    ? [params.bannerImageUrl]
    : [];
  const bannerHtml = rawList
    .map((raw, idx) => {
      const s = String(raw || "").trim();
      const isData = /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(s);
      const src = isData
        ? `cid:rnr_banner_${idx}`
        : /^https?:\/\//i.test(s)
        ? s
        : "";
      if (!src) return "";
      return `<div style="margin:0 0 14px;">
        <img src="${escHtml(src)}" alt="${escHtml(
        params.headline || params.subject || "RNRFoods"
      )}" style="width:100%;height:auto;display:block;border-radius:12px;border:1px solid #e5e7eb;" />
      </div>`;
    })
    .filter(Boolean)
    .join("");

  if (params.inboxStyle === "primary") {
    const simpleProducts =
      params.products.length > 0
        ? `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0;border-collapse:separate;border-spacing:0 10px;">
            ${params.products
              .map((p) => {
                const prodUrl = `${storeUrl}/products/${encodeURIComponent(
                  p.slug || p.id
                )}`;
                const rawImg = String(p.image || "").trim();
                const absImg =
                  rawImg && !rawImg.startsWith("http")
                    ? `${storeUrl}${rawImg.startsWith("/") ? "" : "/"}${rawImg}`
                    : rawImg;
                return `<tr>
                  <td style="padding:12px 14px;border:1px solid #e5e7eb;border-radius:10px;background:#fafafa;">
                    <table width="100%" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        ${
                          absImg && absImg.startsWith("https://")
                            ? `<td width="68" valign="middle" style="padding-right:14px;">
                                <img src="${escHtml(absImg)}" alt="${escHtml(p.name)}" width="56" height="56" style="width:56px;height:56px;object-fit:cover;border-radius:8px;display:block;border:1px solid #e5e7eb;" />
                              </td>`
                            : ""
                        }
                        <td valign="middle">
                          <div style="font-size:14.5px;font-weight:700;color:#111827;margin-bottom:2px;">${escHtml(
                            p.name
                          )}</div>
                          <div style="font-size:13px;color:#4b5563;">
                            ${p.weight ? `${escHtml(p.weight)} &middot; ` : ""}<strong style="color:#111827;">₹${Number(
                              p.price || 0
                            ).toLocaleString("en-IN")}</strong>
                          </div>
                        </td>
                        <td width="110" align="right" valign="middle">
                          <a href="${escHtml(
                            prodUrl
                          )}" style="display:inline-block;padding:7px 12px;border:1px solid #d1d5db;border-radius:7px;background:#ffffff;color:#111827;text-decoration:none;font-size:12.5px;font-weight:600;">View &rarr;</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>`;
              })
              .join("")}
          </table>`
        : "";

    return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:14.5px;line-height:1.65;color:#1f2937;background:#ffffff;margin:0;padding:24px 14px;">
  <div style="max-width:580px;margin:0 auto;border:1px solid #e5e7eb;border-radius:12px;padding:28px 30px;background:#ffffff;">
    <div style="padding-bottom:14px;margin-bottom:20px;border-bottom:1px solid #f1f5f9;">
      <div style="font-size:17px;font-weight:800;color:#111827;letter-spacing:-0.2px;">RNRFoods</div>
      <div style="font-size:12px;color:#6b7280;margin-top:2px;">Pure &amp; Authentic Spices</div>
    </div>
    ${bannerHtml}
    ${params.headline ? `<h2 style="font-size:18px;font-weight:700;color:#111827;margin:0 0 14px;line-height:1.35;">${escHtml(params.headline)}</h2>` : ""}
    <p style="margin:0 0 12px;color:#1f2937;">Hi ${escHtml(params.recipientName || "there")},</p>
    <p style="margin:0 0 14px;color:#374151;">${safeBody}</p>
    ${simpleProducts}
    <p style="margin:18px 0 22px;">
      <a href="${escHtml(ctaHref)}" style="color:#b91c1c;font-weight:700;text-decoration:underline;">${escHtml(ctaLabel)} &rarr;</a>
    </p>
    <div style="padding-top:16px;border-top:1px solid #f1f5f9;font-size:13.5px;color:#4b5563;">
      Warm regards,<br/>
      <strong style="color:#111827;">RNRFoods Team</strong>
    </div>
    <p style="margin:16px 0 0;font-size:11.5px;color:#9ca3af;">
      Prefer not to receive these updates? <a href="${escHtml(unsubUrl)}" style="color:#6b7280;text-decoration:underline;">Opt out here</a>.
    </p>
  </div>
</body>
</html>`;
  }

  const productsHtml =
    params.products.length > 0
      ? `<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;">
          ${params.products
            .map((p) => {
              const prodUrl = `${storeUrl}/products/${encodeURIComponent(
                p.slug || p.id
              )}`;
              return `<tr>
                <td style="padding:12px;border:1px solid #eeeeee;border-radius:12px;background:#fafafa;">
                  <table width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      ${
                        p.image
                          ? `<td width="88" valign="top" style="padding-right:14px;">
                              <img src="${escHtml(p.image)}" alt="${escHtml(p.name)}" width="80" height="80" style="width:80px;height:80px;object-fit:cover;border-radius:10px;display:block;border:1px solid #e5e5e5;" />
                            </td>`
                          : ""
                      }
                      <td valign="middle">
                        <div style="font-size:15px;font-weight:700;color:#111111;margin-bottom:4px;">${escHtml(
                          p.name
                        )}</div>
                        ${
                          p.weight
                            ? `<div style="font-size:12px;color:#666666;margin-bottom:4px;">Pack: ${escHtml(
                                p.weight
                              )}</div>`
                            : ""
                        }
                        <div style="font-size:16px;font-weight:800;color:#b91c1c;">₹${Number(
                          p.price || 0
                        ).toLocaleString("en-IN")}</div>
                      </td>
                      <td width="110" align="right" valign="middle">
                        <a href="${escHtml(
                          prodUrl
                        )}" style="display:inline-block;padding:9px 14px;background:#111111;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;border-radius:8px;">Shop Now</a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr><td height="10"></td></tr>`;
            })
            .join("")}
        </table>`
      : "";

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escHtml(params.subject)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#111111;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e5e5;">
          <tr>
            <td style="background:#111111;padding:22px 28px;color:#ffffff;">
              <div style="font-size:20px;font-weight:800;letter-spacing:0.5px;">RNRFoods</div>
              <div style="font-size:12px;color:#d4d4d8;margin-top:2px;">Pure &amp; Authentic Spices</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bannerHtml}
              ${
                params.headline
                  ? `<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;color:#111111;">${escHtml(
                      params.headline
                    )}</h1>`
                  : ""
              }
              <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#222222;">
                Hi ${escHtml(params.recipientName || "Customer")},
              </p>
              <p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:#333333;">
                ${safeBody}
              </p>
              ${productsHtml}
              <div style="text-align:center;margin:24px 0 8px;">
                <a href="${escHtml(
                  ctaHref
                )}" style="display:inline-block;padding:13px 26px;background:#b91c1c;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;border-radius:10px;">${escHtml(
    ctaLabel
  )}</a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background:#fafafa;padding:18px 28px;border-top:1px solid #eeeeee;font-size:12px;color:#71717a;text-align:center;line-height:1.6;">
              <div>You received this email because you ordered or registered with RNRFoods.</div>
              <div style="margin-top:6px;">
                <a href="${escHtml(
                  unsubUrl
                )}" style="color:#52525b;text-decoration:underline;">Unsubscribe from promotional emails</a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildCampaignEmailText(params: {
  recipientName: string;
  recipientEmail: string;
  headline: string;
  message: string;
  products: CampaignProduct[];
  ctaUrl?: string;
}): string {
  const storeUrl = getStorefrontUrl();
  const token = signUnsubscribeToken(params.recipientEmail);
  const unsubUrl = `${storeUrl}/api/v1/unsubscribe?e=${encodeURIComponent(
    params.recipientEmail
  )}&t=${encodeURIComponent(token)}`;

  const productLines = params.products
    .map(
      (p) =>
        `- ${p.name}${p.weight ? ` (${p.weight})` : ""}: Rs. ${p.price} -> ${storeUrl}/products/${p.slug || p.id}`
    )
    .join("\n");

  return [
    params.headline || "RNRFoods Update",
    "",
    `Hi ${params.recipientName || "Customer"},`,
    "",
    params.message,
    productLines ? `\nFeatured Products:\n${productLines}` : "",
    "",
    `Shop now: ${params.ctaUrl?.trim() || `${storeUrl}/products`}`,
    "",
    `Unsubscribe: ${unsubUrl}`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export async function sendCampaignEmails(params: {
  recipients: { name: string; email: string }[];
  subject: string;
  headline: string;
  message: string;
  products: CampaignProduct[];
  ctaText?: string;
  ctaUrl?: string;
  inboxStyle?: "primary" | "promo";
  bannerImageUrl?: string;
  bannerImages?: string[];
}): Promise<{ provider: string; sentCount: number; failedCount: number; error?: string }> {
  const status = getEmailProviderStatus();
  if (!status.configured) {
    return {
      provider: "none",
      sentCount: 0,
      failedCount: params.recipients.length,
      error: status.label,
    };
  }

  const storeUrl = getStorefrontUrl();

  const rawList =
    Array.isArray(params.bannerImages) && params.bannerImages.length > 0
      ? params.bannerImages
      : params.bannerImageUrl
      ? [params.bannerImageUrl]
      : [];

  const resendAttachments: {
    filename: string;
    content: string;
    content_id: string;
  }[] = [];
  const nodemailerAttachments: {
    filename: string;
    content: Buffer;
    contentType: string;
    cid: string;
  }[] = [];

  rawList.forEach((raw, idx) => {
    const s = String(raw || "").trim();
    const match = s.match(
      /^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$/i
    );
    if (!match) return;
    const ext = match[1].split("/")[1].replace("jpeg", "jpg");
    const cid = `rnr_banner_${idx}`;
    resendAttachments.push({
      filename: `banner_${idx + 1}.${ext}`,
      content: match[2],
      content_id: cid,
    });
    nodemailerAttachments.push({
      filename: `banner_${idx + 1}.${ext}`,
      content: Buffer.from(match[2], "base64"),
      contentType: match[1],
      cid,
    });
  });

  // 1. High-scale Resend Batch API (100 emails per request)
  if (status.provider === "resend") {
    const apiKey = process.env.RESEND_API_KEY!;
    const fromEmail = process.env.RESEND_FROM_EMAIL!;
    let sentCount = 0;
    let failedCount = 0;

    for (let i = 0; i < params.recipients.length; i += 100) {
      const batch = params.recipients.slice(i, i + 100).map((r) => {
        const token = signUnsubscribeToken(r.email);
        const unsubUrl = `${storeUrl}/api/v1/unsubscribe?e=${encodeURIComponent(
          r.email
        )}&t=${encodeURIComponent(token)}`;
        return {
          from: fromEmail,
          to: [r.email],
          subject: params.subject,
          html: buildCampaignEmailHtml({
            recipientName: r.name,
            recipientEmail: r.email,
            subject: params.subject,
            headline: params.headline,
            message: params.message,
            products: params.products,
            ctaText: params.ctaText,
            ctaUrl: params.ctaUrl,
            inboxStyle: params.inboxStyle,
            bannerImageUrl: params.bannerImageUrl,
            bannerImages: params.bannerImages,
          }),
          text: buildCampaignEmailText({
            recipientName: r.name,
            recipientEmail: r.email,
            headline: params.headline,
            message: params.message,
            products: params.products,
            ctaUrl: params.ctaUrl,
          }),
          headers: {
            "List-Unsubscribe": `<${unsubUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
          ...(resendAttachments.length > 0
            ? { attachments: resendAttachments }
            : {}),
        };
      });

      const res = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(batch),
      });
      if (res.ok) {
        sentCount += batch.length;
      } else {
        failedCount += batch.length;
      }
    }

    return { provider: "resend", sentCount, failedCount };
  }

  // 2. Gmail SMTP or Custom SMTP via Nodemailer (pooled + individualized)
  const transporter =
    status.provider === "gmail"
      ? nodemailer.createTransport({
          service: "gmail",
          pool: true,
          maxConnections: 3,
          rateDelta: 1000,
          rateLimit: 4,
          auth: {
            user: process.env.GMAIL_USER,
            pass: process.env.GMAIL_APP_PASSWORD,
          },
        })
      : nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT || 587) === 465,
          pool: true,
          maxConnections: 3,
          rateDelta: 1000,
          rateLimit: 10,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

  const fromAddress =
    status.provider === "gmail"
      ? `RNRFoods <${process.env.GMAIL_USER}>`
      : process.env.SMTP_FROM || `RNRFoods <${process.env.SMTP_USER}>`;

  let sentCount = 0;
  let failedCount = 0;

  for (const r of params.recipients) {
    const token = signUnsubscribeToken(r.email);
    const unsubUrl = `${storeUrl}/api/v1/unsubscribe?e=${encodeURIComponent(
      r.email
    )}&t=${encodeURIComponent(token)}`;
    try {
      await transporter.sendMail({
        from: fromAddress,
        to: r.email,
        subject: params.subject,
        html: buildCampaignEmailHtml({
          recipientName: r.name,
          recipientEmail: r.email,
          subject: params.subject,
          headline: params.headline,
          message: params.message,
          products: params.products,
          ctaText: params.ctaText,
          ctaUrl: params.ctaUrl,
          inboxStyle: params.inboxStyle,
          bannerImageUrl: params.bannerImageUrl,
          bannerImages: params.bannerImages,
        }),
        text: buildCampaignEmailText({
          recipientName: r.name,
          recipientEmail: r.email,
          headline: params.headline,
          message: params.message,
          products: params.products,
          ctaUrl: params.ctaUrl,
        }),
        ...(params.inboxStyle === "primary"
          ? {}
          : {
              headers: {
                "List-Unsubscribe": `<${unsubUrl}>`,
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            }),
        ...(nodemailerAttachments.length > 0
          ? { attachments: nodemailerAttachments }
          : {}),
      });
      sentCount += 1;
    } catch {
      failedCount += 1;
    }
  }

  transporter.close();
  return { provider: status.provider, sentCount, failedCount };
}

export async function getCampaignLogs(): Promise<CampaignLog[]> {
  const snap = await getDoc(doc(db, "site_settings", CAMPAIGN_LOGS_DOC));
  if (!snap.exists()) return [];
  const items = snap.data()?.items;
  return Array.isArray(items) ? items : [];
}

export async function saveCampaignLog(log: CampaignLog) {
  const existing = await getCampaignLogs();
  const next = [log, ...existing].slice(0, 50);
  await setDoc(doc(db, "site_settings", CAMPAIGN_LOGS_DOC), {
    items: next,
    updated_at: new Date().toISOString(),
  });
}
