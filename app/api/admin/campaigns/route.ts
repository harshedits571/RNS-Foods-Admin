import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/admin-guard";
import {
  collectCampaignAudience,
  getCampaignLogs,
  getEmailProviderStatus,
  getWhatsAppProviderStatus,
  type AudienceSegment,
} from "@/lib/campaigns";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;

  try {
    const { searchParams } = new URL(request.url);
    const segment = (searchParams.get("segment") || "all") as AudienceSegment;

    const [{ recipients, unsubscribedCount }, logs] = await Promise.all([
      collectCampaignAudience(segment),
      getCampaignLogs(),
    ]);

    return NextResponse.json({
      emailStatus: getEmailProviderStatus(),
      whatsappStatus: getWhatsAppProviderStatus(),
      recipients,
      unsubscribedCount,
      logs,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load campaign data" },
      { status: 500 }
    );
  }
}
