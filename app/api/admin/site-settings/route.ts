import { NextResponse } from "next/server";
import { getSiteSettings, updateSiteSettings } from "@/lib/firebase/db";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export async function GET() {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const data = await getSiteSettings();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;
  try {
    const body = await request.json();
    const data = await updateSiteSettings({
      hero_title: String(body.hero_title ?? ""),
      hero_heading: String(body.hero_heading ?? ""),
      hero_description: String(body.hero_description ?? ""),
      hero_image_url: String(body.hero_image_url ?? "/hero-spice-bg.jpg"),
      hero_cta_text: String(body.hero_cta_text ?? "Shop All Masalas"),
      hero_cta_link: String(body.hero_cta_link ?? "/products"),
      whatsapp_cta_text: String(body.whatsapp_cta_text ?? "Order on WhatsApp"),
      free_delivery_threshold: Number(body.free_delivery_threshold ?? 1000),
      delivery_charge: Number(body.delivery_charge ?? 60),
      telegram_bot_token: String(body.telegram_bot_token ?? ""),
      telegram_chat_id: String(body.telegram_chat_id ?? ""),
    });
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
