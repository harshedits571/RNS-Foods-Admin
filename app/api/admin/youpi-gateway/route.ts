import { NextResponse } from "next/server";
import crypto from "crypto";
import {
  doc,
  getDoc,
  runTransaction,
  setDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { requireAdminSession } from "@/lib/auth/admin-guard";

const YOUPI_CONFIG_DOC = "youpi_gateway_v1";
const YOUPI_SESSIONS_DOC = "youpi_sessions_v1";
const YOUPI_ALERTS_DOC = "youpi_bank_alerts_v1";

export interface YoupiReceivingAccount {
  id: string;
  label: string;
  upi_id: string;
  active: boolean;
  daily_limit: number;
  today_count: number;
  last_reset_date: string;
}

export interface YoupiGatewayConfig {
  enabled: boolean;
  youpi_mode: "external" | "builtin";
  youpi_api_url: string;
  youpi_admin_url: string;
  youpi_merchant_id: string;
  youpi_merchant_key: string;
  merchant_name: string;
  receiving_accounts: YoupiReceivingAccount[];
  gmail_observer_enabled: boolean;
  sms_observer_enabled: boolean;
  observer_secret: string;
  pay_window_seconds: number;
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function generateSecret(): string {
  return crypto.randomBytes(18).toString("hex");
}

function parseBankCreditText(rawText: string): {
  amountPaise: number | null;
  utr: string | null;
} {
  const normalized = rawText.replace(/,/g, "");
  const creditSignal =
    /(credited|received|deposited|upi\s*credit|cr\s*by|has\s*been\s*credited|rcvd)/i.test(
      normalized
    );

  // Even for manual test alerts, require either a credit keyword or explicit Rs/INR/₹ amount
  const amountMatch =
    normalized.match(/(?:rs\.?|inr|₹)\s*([0-9]+(?:\.[0-9]{1,2})?)/i) ||
    (creditSignal
      ? normalized.match(/\b([0-9]+(?:\.[0-9]{1,2})?)\b/)
      : null);

  let amountPaise: number | null = null;
  if (amountMatch && amountMatch[1]) {
    const parsed = Number(amountMatch[1]);
    if (Number.isFinite(parsed) && parsed > 0) {
      amountPaise = Math.round(parsed * 100);
    }
  }

  const utrMatch =
    normalized.match(/(?:utr|rrn|ref(?:\s*no\.?)?|upi\s*ref)[:\s#-]*([A-Za-z0-9]{8,22})/i) ||
    normalized.match(/\b([0-9]{12})\b/);
  const utr = utrMatch && utrMatch[1] ? utrMatch[1].toUpperCase() : null;

  return { amountPaise, utr };
}

async function getOrInitConfig(): Promise<YoupiGatewayConfig> {
  const ref = doc(db, "site_settings", YOUPI_CONFIG_DOC);
  const snap = await getDoc(ref);
  const existing = snap.exists() ? (snap.data() as Partial<YoupiGatewayConfig>) : {};

  const secret =
    typeof existing.observer_secret === "string" && existing.observer_secret.trim()
      ? existing.observer_secret.trim()
      : generateSecret();

  const config: YoupiGatewayConfig = {
    enabled: Boolean(existing.enabled ?? false),
    youpi_mode: existing.youpi_mode === "builtin" ? "builtin" : "external",
    youpi_api_url: String(existing.youpi_api_url || "http://localhost:6100").trim(),
    youpi_admin_url: String(existing.youpi_admin_url || "http://localhost:6001").trim(),
    youpi_merchant_id: String(existing.youpi_merchant_id || "").trim(),
    youpi_merchant_key: String(existing.youpi_merchant_key || "").trim(),
    merchant_name: String(existing.merchant_name || "RNRFoods"),
    receiving_accounts: Array.isArray(existing.receiving_accounts)
      ? existing.receiving_accounts.map((acc) => ({
          id: String(acc.id || crypto.randomUUID()),
          label: String(acc.label || "Primary UPI"),
          upi_id: String(acc.upi_id || "").trim(),
          active: Boolean(acc.active ?? true),
          daily_limit: Math.max(1, Math.min(200, Number(acc.daily_limit || 20))),
          today_count:
            acc.last_reset_date === todayIsoDate()
              ? Math.max(0, Number(acc.today_count || 0))
              : 0,
          last_reset_date: todayIsoDate(),
        }))
      : [],
    gmail_observer_enabled: Boolean(existing.gmail_observer_enabled ?? true),
    sms_observer_enabled: Boolean(existing.sms_observer_enabled ?? true),
    observer_secret: secret,
    pay_window_seconds: Math.max(
      120,
      Math.min(900, Number(existing.pay_window_seconds || 300))
    ),
  };

  if (!snap.exists() || !existing.observer_secret) {
    await setDoc(ref, config, { merge: true });
  }

  return config;
}

export async function GET() {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;

  try {
    const config = await getOrInitConfig();

    const sessionsSnap = await getDoc(doc(db, "site_settings", YOUPI_SESSIONS_DOC));
    const sessions = (
      sessionsSnap.exists() && Array.isArray(sessionsSnap.data()?.items)
        ? sessionsSnap.data().items
        : []
    )
      .slice(0, 30)
      .map((s: any) => ({ id: s.paymentRefId || s.id, ...s }));

    const alertsSnap = await getDoc(doc(db, "site_settings", YOUPI_ALERTS_DOC));
    const alerts = (
      alertsSnap.exists() && Array.isArray(alertsSnap.data()?.items)
        ? alertsSnap.data().items
        : []
    ).slice(0, 20);

    let externalApiOnline = false;
    try {
      const apiUrl = (config.youpi_api_url || "http://localhost:6100").replace(/\/+$/, "");
      const ping = await fetch(`${apiUrl}/health`, {
        signal: AbortSignal.timeout(1500),
      });
      externalApiOnline = ping.ok;
    } catch {
      externalApiOnline = false;
    }

    return NextResponse.json({
      config,
      sessions,
      alerts,
      external_api_online: externalApiOnline,
      gmail_configured: Boolean(
        (process.env.YOUPI_GMAIL_USER || process.env.GMAIL_USER) &&
          (process.env.YOUPI_GMAIL_APP_PASSWORD || process.env.GMAIL_APP_PASSWORD)
      ),
      gmail_user:
        process.env.YOUPI_GMAIL_USER || process.env.GMAIL_USER || "",
      storefront_url:
        process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to load YOUPI gateway data." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;

  try {
    const body = await request.json();
    const current = await getOrInitConfig();

    const existingMap = new Map(
      current.receiving_accounts.map((a) => [a.id, a])
    );

    const rawAccounts = Array.isArray(body.receiving_accounts)
      ? body.receiving_accounts
      : current.receiving_accounts;

    const cleanedAccounts: YoupiReceivingAccount[] = rawAccounts
      .filter((acc: any) => String(acc?.upi_id || "").trim().includes("@"))
      .map((acc: any) => {
        const id = String(acc.id || crypto.randomUUID());
        const prev = existingMap.get(id);
        const today = todayIsoDate();
        return {
          id,
          label: String(acc.label || "UPI Account").trim().slice(0, 60),
          upi_id: String(acc.upi_id || "").trim(),
          active: Boolean(acc.active ?? true),
          daily_limit: Math.max(1, Math.min(200, Number(acc.daily_limit || 20))),
          today_count:
            prev && prev.last_reset_date === today
              ? prev.today_count
              : Math.max(0, Number(acc.today_count || 0)),
          last_reset_date: today,
        };
      });

    const updated: YoupiGatewayConfig = {
      enabled: Boolean(body.enabled ?? current.enabled),
      youpi_mode: body.youpi_mode === "builtin" ? "builtin" : "external",
      youpi_api_url:
        String(body.youpi_api_url || current.youpi_api_url || "http://localhost:6100")
          .trim()
          .replace(/\/+$/, ""),
      youpi_admin_url:
        String(body.youpi_admin_url || current.youpi_admin_url || "http://localhost:6001")
          .trim()
          .replace(/\/+$/, ""),
      youpi_merchant_id: String(
        body.youpi_merchant_id ?? current.youpi_merchant_id ?? ""
      ).trim(),
      youpi_merchant_key: String(
        body.youpi_merchant_key ?? current.youpi_merchant_key ?? ""
      ).trim(),
      merchant_name:
        String(body.merchant_name || current.merchant_name || "RNRFoods")
          .trim()
          .slice(0, 50) || "RNRFoods",
      receiving_accounts: cleanedAccounts,
      gmail_observer_enabled: Boolean(
        body.gmail_observer_enabled ?? current.gmail_observer_enabled
      ),
      sms_observer_enabled: Boolean(
        body.sms_observer_enabled ?? current.sms_observer_enabled
      ),
      observer_secret:
        typeof body.observer_secret === "string" && body.observer_secret.trim()
          ? body.observer_secret.trim()
          : current.observer_secret,
      pay_window_seconds: Math.max(
        120,
        Math.min(900, Number(body.pay_window_seconds || current.pay_window_seconds || 300))
      ),
    };

    await setDoc(doc(db, "site_settings", YOUPI_CONFIG_DOC), updated, {
      merge: true,
    });

    return NextResponse.json({ success: true, config: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Failed to save YOUPI gateway config." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;

  try {
    const body = await request.json();
    const action = String(body.action || "");

    if (action === "approve_session") {
      const sessionId = String(body.sessionId || "").trim();
      const utr = String(body.utr || "").trim();
      if (!sessionId) {
        return NextResponse.json({ error: "sessionId required" }, { status: 400 });
      }
      const sessionsRef = doc(db, "site_settings", YOUPI_SESSIONS_DOC);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(sessionsRef);
        const items: any[] = snap.exists() && Array.isArray(snap.data()?.items)
          ? snap.data().items
          : [];
        const next = items.map((s) =>
          s.paymentRefId === sessionId
            ? {
                ...s,
                status: "ADMIN_APPROVED",
                transactionId: utr || "ADMIN_VERIFIED",
                verified_by: "admin",
                verified_at: new Date().toISOString(),
              }
            : s
        );
        tx.set(sessionsRef, { items: next }, { merge: true });
      });
      return NextResponse.json({ success: true });
    }

    if (action === "reject_session") {
      const sessionId = String(body.sessionId || "").trim();
      if (!sessionId) {
        return NextResponse.json({ error: "sessionId required" }, { status: 400 });
      }
      const sessionsRef = doc(db, "site_settings", YOUPI_SESSIONS_DOC);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(sessionsRef);
        const items: any[] = snap.exists() && Array.isArray(snap.data()?.items)
          ? snap.data().items
          : [];
        const next = items.map((s) =>
          s.paymentRefId === sessionId
            ? {
                ...s,
                status: "REJECTED",
                verified_by: "admin",
                verified_at: new Date().toISOString(),
              }
            : s
        );
        tx.set(sessionsRef, { items: next }, { merge: true });
      });
      return NextResponse.json({ success: true });
    }

    if (action === "record_test_alert") {
      const rawText = String(body.rawText || "").trim();
      if (!rawText) {
        return NextResponse.json(
          { error: "Paste a bank credit SMS or alert text first." },
          { status: 400 }
        );
      }
      const parsed = parseBankCreditText(rawText);
      if (!parsed.amountPaise) {
        return NextResponse.json(
          {
            error:
              "Could not detect an amount (e.g. 'Rs. 499' or 'INR 499.00') in that message.",
          },
          { status: 400 }
        );
      }
      const alertId = `manual_${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      const entry = {
        id: alertId,
        source: "admin_manual",
        sender: "Admin Console",
        raw_snippet: rawText.slice(0, 280),
        amount_paise: parsed.amountPaise,
        utr: parsed.utr,
        consumed_by_session: null,
        created_at: new Date().toISOString(),
      };
      const alertsRef = doc(db, "site_settings", YOUPI_ALERTS_DOC);
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(alertsRef);
        const items: any[] = snap.exists() && Array.isArray(snap.data()?.items)
          ? snap.data().items
          : [];
        tx.set(alertsRef, { items: [entry, ...items].slice(0, 100) }, { merge: true });
      });
      return NextResponse.json({
        success: true,
        alertId,
        amount_paise: parsed.amountPaise,
        utr: parsed.utr,
      });
    }

    if (action === "regenerate_secret") {
      const newSecret = generateSecret();
      await setDoc(
        doc(db, "site_settings", YOUPI_CONFIG_DOC),
        { observer_secret: newSecret },
        { merge: true }
      );
      return NextResponse.json({ success: true, observer_secret: newSecret });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || "Action failed" },
      { status: 500 }
    );
  }
}
