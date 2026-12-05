import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-guard";
import {
  collectCampaignAudience,
  getStorefrontUrl,
  getWhatsAppProviderStatus,
  saveCampaignLog,
  sendCampaignEmails,
  type AudienceSegment,
  type CampaignProduct,
} from "@/lib/campaigns";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;

  try {
    const body = await request.json();
    const channel = body?.channel === "whatsapp" ? "whatsapp" : "email";
    const campaignType =
      body?.campaignType === "custom" ? "custom" : "promotional";
    const segment = (body?.segment || "all") as AudienceSegment;
    const subject = String(body?.subject || "").trim().slice(0, 180);
    const headline = String(body?.headline || "").trim().slice(0, 180);
    const message = String(body?.message || "").trim().slice(0, 5000);
    const ctaText = String(body?.ctaText || "").trim().slice(0, 60);
    const ctaUrl = String(body?.ctaUrl || "").trim().slice(0, 300);
    const testEmail = String(body?.testEmail || "").trim().toLowerCase();
    const inboxStyle = body?.inboxStyle === "promo" ? "promo" : "primary";
    const isValidBanner = (raw: unknown) => {
      const s = String(raw || "").trim();
      if (/^https?:\/\//i.test(s) && s.length <= 600) return s;
      if (
        /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s) &&
        s.length <= 2_500_000
      ) {
        return s;
      }
      return "";
    };
    const bannerImages: string[] = Array.isArray(body?.bannerImages)
      ? body.bannerImages.slice(0, 5).map(isValidBanner).filter(Boolean)
      : isValidBanner(body?.bannerImageUrl)
      ? [isValidBanner(body?.bannerImageUrl)]
      : [];
    const templateName = String(body?.templateName || "").trim();
    const selectedKeys: string[] | null = Array.isArray(body?.selectedKeys)
      ? body.selectedKeys.map(String)
      : null;

    const products: CampaignProduct[] = Array.isArray(body?.products)
      ? body.products.slice(0, 12).map((p: any) => ({
          id: String(p?.id || ""),
          name: String(p?.name || "Product"),
          slug: String(p?.slug || ""),
          price: Number(p?.price || 0),
          weight: p?.weight ? String(p.weight) : undefined,
          image: p?.image ? String(p.image) : undefined,
        }))
      : [];

    if (!message) {
      return NextResponse.json(
        { error: "Please enter a campaign message." },
        { status: 400 }
      );
    }

    if (channel === "email") {
      if (!subject) {
        return NextResponse.json(
          { error: "Please enter an email subject line." },
          { status: 400 }
        );
      }

      if (testEmail) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(testEmail)) {
          return NextResponse.json(
            { error: "Please enter a valid test email address." },
            { status: 400 }
          );
        }
        const result = await sendCampaignEmails({
          recipients: [{ name: "Admin (Test)", email: testEmail }],
          subject,
          headline,
          message,
          products,
          ctaText,
          ctaUrl,
          inboxStyle,
          bannerImages,
        });
        if (result.provider === "none" || result.sentCount === 0) {
          return NextResponse.json(
            { error: result.error || "Failed to send test email." },
            { status: 400 }
          );
        }
        return NextResponse.json({
          ok: true,
          isTest: true,
          ...result,
        });
      }

      const { recipients } = await collectCampaignAudience(segment);
      const emailTargets = recipients
        .filter((r) => r.email && (!selectedKeys || selectedKeys.includes(r.key)))
        .map((r) => ({ name: r.name, email: r.email }));

      if (emailTargets.length === 0) {
        return NextResponse.json(
          { error: "No eligible email recipients found in this audience." },
          { status: 400 }
        );
      }

      const result = await sendCampaignEmails({
        recipients: emailTargets,
        subject,
        headline,
        message,
        products,
        ctaText,
        ctaUrl,
        inboxStyle,
        bannerImages,
      });

      if (result.provider === "none") {
        return NextResponse.json(
          { error: result.error || "Email sender not configured." },
          { status: 400 }
        );
      }

      await saveCampaignLog({
        id: `cmp_${Date.now().toString(36)}`,
        channel: "email",
        campaignType,
        segment,
        subject,
        message: message.slice(0, 300),
        productNames: products.map((p) => p.name),
        provider: result.provider,
        totalTargets: emailTargets.length,
        sentCount: result.sentCount,
        failedCount: result.failedCount,
        created_at: new Date().toISOString(),
      });

      return NextResponse.json({
        ok: true,
        totalTargets: emailTargets.length,
        ...result,
      });
    }

    // WhatsApp channel
    const { recipients } = await collectCampaignAudience(segment);
    const phoneTargets = recipients.filter(
      (r) =>
        r.phone.replace(/\D/g, "").length >= 10 &&
        (!selectedKeys || selectedKeys.includes(r.key))
    );

    if (phoneTargets.length === 0) {
      return NextResponse.json(
        { error: "No phone numbers found in this audience." },
        { status: 400 }
      );
    }

    const storeUrl = getStorefrontUrl();
    const productText =
      products.length > 0
        ? `\n\nFeatured:\n${products
            .map((p) => `• ${p.name} - ₹${p.price} (${storeUrl}/products/${p.slug || p.id})`)
            .join("\n")}`
        : `\n\nShop now: ${ctaUrl || `${storeUrl}/products`}`;

    const waStatus = getWhatsAppProviderStatus();
    if (!waStatus.configured) {
      const links = phoneTargets.slice(0, 100).map((r) => {
        const digits = r.phone.replace(/\D/g, "").slice(-10);
        const fullMsg = `Hi ${r.name},\n\n${message}${productText}`;
        return {
          name: r.name,
          phone: digits,
          url: `https://wa.me/91${digits}?text=${encodeURIComponent(fullMsg)}`,
        };
      });
      return NextResponse.json({
        ok: true,
        mode: "manual_links",
        totalTargets: phoneTargets.length,
        links,
      });
    }

    const token = process.env.WHATSAPP_TOKEN!;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
    let sentCount = 0;
    let failedCount = 0;

    for (const r of phoneTargets) {
      const digits = r.phone.replace(/\D/g, "").slice(-10);
      const to = `91${digits}`;
      const payload = templateName
        ? {
            messaging_product: "whatsapp",
            to,
            type: "template",
            template: {
              name: templateName,
              language: { code: "en" },
              components: [
                {
                  type: "body",
                  parameters: [{ type: "text", text: r.name }, { type: "text", text: message }],
                },
              ],
            },
          }
        : {
            messaging_product: "whatsapp",
            to,
            type: "text",
            text: { body: `Hi ${r.name},\n\n${message}${productText}` },
          };

      const res = await fetch(
        `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      if (res.ok) sentCount += 1;
      else failedCount += 1;
    }

    await saveCampaignLog({
      id: `cmp_${Date.now().toString(36)}`,
      channel: "whatsapp",
      campaignType,
      segment,
      subject: templateName || "WhatsApp Broadcast",
      message: message.slice(0, 300),
      productNames: products.map((p) => p.name),
      provider: "meta_cloud",
      totalTargets: phoneTargets.length,
      sentCount,
      failedCount,
      created_at: new Date().toISOString(),
    });

    return NextResponse.json({
      ok: true,
      mode: "meta_cloud",
      totalTargets: phoneTargets.length,
      sentCount,
      failedCount,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to send campaign" },
      { status: 500 }
    );
  }
}
