"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import {
  QrCode,
  Save,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Copy,
  Mail,
  Smartphone,
  Clock,
  ShieldCheck,
  Loader2,
  Send,
  KeyRound,
  ExternalLink,
  Server,
} from "lucide-react";

interface ReceivingAccount {
  id: string;
  label: string;
  upi_id: string;
  active: boolean;
  daily_limit: number;
  today_count: number;
  last_reset_date: string;
}

interface GatewayConfig {
  enabled: boolean;
  youpi_mode: "external" | "builtin";
  youpi_api_url: string;
  youpi_admin_url: string;
  youpi_merchant_id: string;
  youpi_merchant_key: string;
  merchant_name: string;
  receiving_accounts: ReceivingAccount[];
  gmail_observer_enabled: boolean;
  sms_observer_enabled: boolean;
  observer_secret: string;
  pay_window_seconds: number;
}

interface PaymentSession {
  id: string;
  paymentRefId: string;
  customer_name: string;
  phone: string;
  email?: string;
  totalAmount: number;
  upi_id: string;
  status: string;
  fulfilled?: boolean;
  orderId?: string | null;
  transactionId?: string | null;
  verified_by?: string | null;
  created_at: string;
  expires_at: string;
}

interface BankAlert {
  id: string;
  source: string;
  sender: string;
  raw_snippet: string;
  amount_paise: number;
  utr: string | null;
  consumed_by_session: string | null;
  created_at: string;
}

const DEFAULT_CONFIG: GatewayConfig = {
  enabled: false,
  youpi_mode: "external",
  youpi_api_url: "http://localhost:6100",
  youpi_admin_url: "http://localhost:6001",
  youpi_merchant_id: "",
  youpi_merchant_key: "",
  merchant_name: "RNRFoods",
  receiving_accounts: [],
  gmail_observer_enabled: true,
  sms_observer_enabled: true,
  observer_secret: "",
  pay_window_seconds: 300,
};

function statusBadge(status: string) {
  switch (status) {
    case "OBSERVED_SUCCESS":
    case "ADMIN_APPROVED":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "ACTIVE":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "EXPIRED":
    case "CANCELLED":
      return "bg-stone-100 text-stone-600 border-stone-200";
    case "REJECTED":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-stone-100 text-stone-600 border-stone-200";
  }
}

export default function UpiGatewayPage() {
  const [config, setConfig] = useState<GatewayConfig>(DEFAULT_CONFIG);
  const [sessions, setSessions] = useState<PaymentSession[]>([]);
  const [alerts, setAlerts] = useState<BankAlert[]>([]);
  const [gmailConfigured, setGmailConfigured] = useState(false);
  const [gmailUser, setGmailUser] = useState("");
  const [storefrontUrl, setStorefrontUrl] = useState("http://localhost:3000");
  const [externalApiOnline, setExternalApiOnline] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const [newLabel, setNewLabel] = useState("");
  const [newUpiId, setNewUpiId] = useState("");
  const [newLimit, setNewLimit] = useState(20);

  const [testAlertText, setTestAlertText] = useState("");
  const [sendingAlert, setSendingAlert] = useState(false);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/admin/youpi-gateway", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setConfig(data.config || DEFAULT_CONFIG);
      setSessions(data.sessions || []);
      setAlerts(data.alerts || []);
      setGmailConfigured(Boolean(data.gmail_configured));
      setGmailUser(data.gmail_user || "");
      setStorefrontUrl(data.storefront_url || "http://localhost:3000");
      setExternalApiOnline(Boolean(data.external_api_online));
    } catch (err: any) {
      toast.error(err.message || "Failed to load UPI Gateway data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveConfig = async (nextConfig?: GatewayConfig) => {
    let payload = nextConfig || config;
    if (!nextConfig && newUpiId.trim().includes("@")) {
      const pendingUpi = newUpiId.trim();
      const alreadyExists = payload.receiving_accounts.some(
        (a) => a.upi_id.toLowerCase() === pendingUpi.toLowerCase()
      );
      if (!alreadyExists) {
        const account: ReceivingAccount = {
          id: `vpa_${Date.now()}`,
          label: newLabel.trim() || "Personal UPI",
          upi_id: pendingUpi,
          active: true,
          daily_limit: Math.max(1, Math.min(200, Number(newLimit) || 20)),
          today_count: 0,
          last_reset_date: new Date().toISOString().slice(0, 10),
        };
        payload = {
          ...payload,
          receiving_accounts: [...payload.receiving_accounts, account],
        };
        setNewLabel("");
        setNewUpiId("");
        setNewLimit(20);
      }
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/youpi-gateway", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setConfig(data.config);
      toast.success("UPI Gateway settings saved!");
    } catch (err: any) {
      toast.error(err.message || "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleAddAccount = async () => {
    const upi = newUpiId.trim();
    if (!upi || !upi.includes("@")) {
      toast.error("Enter a valid UPI ID (e.g. yourname@okaxis)");
      return;
    }
    const account: ReceivingAccount = {
      id: `vpa_${Date.now()}`,
      label: newLabel.trim() || "Personal UPI",
      upi_id: upi,
      active: true,
      daily_limit: Math.max(1, Math.min(200, Number(newLimit) || 20)),
      today_count: 0,
      last_reset_date: new Date().toISOString().slice(0, 10),
    };
    const updated = {
      ...config,
      receiving_accounts: [...config.receiving_accounts, account],
    };
    setConfig(updated);
    setNewLabel("");
    setNewUpiId("");
    setNewLimit(20);
    await handleSaveConfig(updated);
  };

  const handleRemoveAccount = async (id: string) => {
    const updated = {
      ...config,
      receiving_accounts: config.receiving_accounts.filter((a) => a.id !== id),
    };
    setConfig(updated);
    await handleSaveConfig(updated);
  };

  const handleToggleAccount = async (id: string) => {
    const updated = {
      ...config,
      receiving_accounts: config.receiving_accounts.map((a) =>
        a.id === id ? { ...a, active: !a.active } : a
      ),
    };
    setConfig(updated);
    await handleSaveConfig(updated);
  };

  const handleSessionAction = async (
    sessionId: string,
    action: "approve_session" | "reject_session"
  ) => {
    let utr = "";
    if (action === "approve_session") {
      utr = window.prompt("Optional UTR / Reference number (leave blank if none):") || "";
    }
    setActionId(sessionId);
    try {
      const res = await fetch("/api/admin/youpi-gateway", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, sessionId, utr }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      toast.success(
        action === "approve_session"
          ? "Payment approved! Customer checkout will complete automatically."
          : "Payment session rejected."
      );
      await loadData(true);
    } catch (err: any) {
      toast.error(err.message || "Failed to update session");
    } finally {
      setActionId(null);
    }
  };

  const handleLogTestAlert = async () => {
    if (!testAlertText.trim()) {
      toast.error("Paste a bank credit SMS or alert message first.");
      return;
    }
    setSendingAlert(true);
    try {
      const res = await fetch("/api/admin/youpi-gateway", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "record_test_alert",
          rawText: testAlertText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      toast.success(
        `Bank alert logged for ₹${(data.amount_paise / 100).toFixed(2)}${
          data.utr ? ` (UTR: ${data.utr})` : ""
        }`
      );
      setTestAlertText("");
      await loadData(true);
    } catch (err: any) {
      toast.error(err.message || "Could not parse alert");
    } finally {
      setSendingAlert(false);
    }
  };

  const handleRegenerateSecret = async () => {
    if (!window.confirm("Regenerate SMS observer secret? Existing Android webhooks will need the new secret.")) {
      return;
    }
    try {
      const res = await fetch("/api/admin/youpi-gateway", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "regenerate_secret" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setConfig((prev) => ({ ...prev, observer_secret: data.observer_secret }));
      toast.success("Observer secret regenerated.");
    } catch (err: any) {
      toast.error(err.message || "Failed to regenerate secret");
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  const webhookUrl = `${storefrontUrl.replace(/\/$/, "")}/api/v1/youpi/sms-observer`;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-stone-500">
        <Loader2 className="w-6 h-6 animate-spin mr-2" />
        Loading UPI Gateway...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 flex items-center gap-2.5">
            <QrCode className="w-6 h-6 text-emerald-700" />
            UPI Payment Gateway (YOUPI)
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Accept direct UPI payments on your normal personal or business UPI ID with automatic bank alert verification.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => loadData(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-200 bg-white text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button
            onClick={() => handleSaveConfig()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Settings
          </button>
        </div>
      </div>

      {/* Master Gateway Settings */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-stone-100">
          <div>
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Gateway Status
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              When enabled and at least one active UPI ID is added, &ldquo;Pay Online (UPI)&rdquo; appears at checkout.
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, enabled: e.target.checked }))
              }
              className="w-5 h-5 accent-emerald-700 rounded"
            />
            <span className="text-sm font-semibold text-stone-800">
              {config.enabled ? "Enabled" : "Disabled"}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Merchant / Store Display Name
            </label>
            <input
              type="text"
              value={config.merchant_name}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, merchant_name: e.target.value }))
              }
              placeholder="RNRFoods"
              className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Payment Timer Window (seconds)
            </label>
            <input
              type="number"
              min={120}
              max={900}
              value={config.pay_window_seconds}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  pay_window_seconds: Number(e.target.value) || 300,
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
            />
            <p className="text-[11px] text-stone-400 mt-1">
              Default 300s (5 minutes). Only one customer pays per UPI ID at a time.
            </p>
          </div>
        </div>
      </div>

      {/* Link Full YOUPI PG Server (YouPI-PG-main) */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-stone-100">
          <div>
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-700" />
              Full YOUPI PG Server Link (YouPI-PG-main)
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                  externalApiOnline
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-red-50 text-red-700 border-red-200"
                }`}
              >
                {externalApiOnline ? "SERVER ONLINE" : "SERVER OFFLINE"}
              </span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Connects your RNRFoods Checkout directly to your untouched YOUPI PG Checkout Portal (UPI ID + QR + Waiting Queue + POS Cashier + Observers + Security).
            </p>
          </div>

          <a
            href={config.youpi_admin_url || "http://localhost:6001"}
            target="_blank"
            rel="noopener noreferrer"
            style={{ backgroundColor: "#111827", color: "#ffffff" }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold hover:opacity-90 shrink-0"
          >
            Open YOUPI PG Hub
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              type="radio"
              name="youpi_mode"
              checked={config.youpi_mode === "external"}
              onChange={() =>
                setConfig((prev) => ({ ...prev, youpi_mode: "external" }))
              }
              className="accent-emerald-700"
            />
            Full YOUPI PG Server (Exact Folder Checkout &amp; Hub)
          </label>
          <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input
              type="radio"
              name="youpi_mode"
              checked={config.youpi_mode === "builtin"}
              onChange={() =>
                setConfig((prev) => ({ ...prev, youpi_mode: "builtin" }))
              }
              className="accent-emerald-700"
            />
            Built-in Storefront UPI (Standalone)
          </label>
        </div>

        {config.youpi_mode === "external" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                YOUPI Payment API URL
              </label>
              <input
                type="text"
                value={config.youpi_api_url}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, youpi_api_url: e.target.value }))
                }
                placeholder="http://localhost:6100"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                YOUPI Merchant Hub URL
              </label>
              <input
                type="text"
                value={config.youpi_admin_url}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, youpi_admin_url: e.target.value }))
                }
                placeholder="http://localhost:6001"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                YOUPI Merchant ID
              </label>
              <input
                type="text"
                value={config.youpi_merchant_id}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, youpi_merchant_id: e.target.value }))
                }
                placeholder="Paste Merchant ID from YOUPI PG -> Developer Hub"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                YOUPI Merchant API Key
              </label>
              <input
                type="password"
                value={config.youpi_merchant_key}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, youpi_merchant_key: e.target.value }))
                }
                placeholder="Paste Merchant API Key from YOUPI PG -> Developer Hub"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono"
              />
            </div>
            <p className="sm:col-span-2 text-xs text-stone-500 bg-stone-50 p-3 rounded-lg border border-stone-200">
              In your <strong>YOUPI PG Hub</strong> (<code>http://localhost:6001</code>), open <strong>Developer &amp; Infrastructure Hub</strong> to copy your <strong>Merchant ID</strong> and <strong>Merchant API Key</strong>, paste them above, and click <strong>Save Settings</strong>.
            </p>
          </div>
        )}
      </div>

      {/* Receiving UPI Accounts */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
        <div>
          <h2 className="font-semibold text-stone-900">Receiving UPI Accounts</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Add your normal personal or business UPI ID (e.g. <code className="bg-stone-100 px-1 rounded">yourname@okaxis</code>). Recommended daily limit: 20 transactions per personal UPI ID.
          </p>
        </div>

        {/* Add form */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 bg-stone-50 p-3 rounded-lg border border-stone-200">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Label (e.g. Main GPay)"
            className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm"
          />
          <input
            type="text"
            value={newUpiId}
            onChange={(e) => setNewUpiId(e.target.value)}
            placeholder="UPI ID (e.g. name@okicici)"
            className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm"
          />
          <input
            type="number"
            min={1}
            max={200}
            value={newLimit}
            onChange={(e) => setNewLimit(Number(e.target.value) || 20)}
            placeholder="Daily Limit"
            className="px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm"
          />
          <button
            type="button"
            onClick={handleAddAccount}
            style={{ backgroundColor: "#047857", color: "#ffffff" }}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add UPI ID
          </button>
        </div>

        {/* Account list */}
        {config.receiving_accounts.length === 0 ? (
          <p className="text-sm text-stone-500 py-4 text-center border border-dashed border-stone-200 rounded-lg">
            No UPI accounts added yet. Add your UPI ID above to start accepting online payments.
          </p>
        ) : (
          <div className="divide-y divide-stone-100 border border-stone-200 rounded-lg">
            {config.receiving_accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-stone-900">
                      {acc.label}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                        acc.active
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-stone-100 text-stone-500 border-stone-200"
                      }`}
                    >
                      {acc.active ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-stone-600 mt-0.5">
                    {acc.upi_id}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-stone-500">
                    Today: <strong>{acc.today_count}</strong> / {acc.daily_limit}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleAccount(acc.id)}
                    className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium hover:bg-stone-50"
                  >
                    {acc.active ? "Pause" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveAccount(acc.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    title="Remove UPI account"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Observers: Gmail + Android SMS + Manual Test */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gmail Observer */}
        <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <Mail className="w-4 h-4 text-emerald-700" />
              Gmail Bank Alert Observer
            </h2>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.gmail_observer_enabled}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    gmail_observer_enabled: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-emerald-700"
              />
              <span className="text-xs font-semibold">Enabled</span>
            </label>
          </div>
          <p className="text-xs text-stone-500">
            Automatically checks your Gmail inbox via IMAP for bank UPI credit alert emails matching the customer&apos;s exact payment amount.
          </p>
          <div
            className={`text-xs px-3 py-2 rounded-lg border ${
              gmailConfigured
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-amber-50 border-amber-200 text-amber-800"
            }`}
          >
            {gmailConfigured
              ? `Connected Gmail: ${gmailUser}`
              : "GMAIL_USER / GMAIL_APP_PASSWORD not detected in .env.local"}
          </div>
        </div>

        {/* Android SMS Observer */}
        <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-700" />
              Android SMS Forwarder Webhook
            </h2>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.sms_observer_enabled}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    sms_observer_enabled: e.target.checked,
                  }))
                }
                className="w-4 h-4 accent-emerald-700"
              />
              <span className="text-xs font-semibold">Enabled</span>
            </label>
          </div>
          <p className="text-xs text-stone-500">
            Point any Android SMS forwarder app to POST incoming bank credit SMS to this URL:
          </p>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs bg-stone-100 px-2.5 py-1.5 rounded border border-stone-200 truncate">
                {webhookUrl}
              </code>
              <button
                type="button"
                onClick={() => copyText(webhookUrl, "Webhook URL")}
                className="p-1.5 rounded border border-stone-200 hover:bg-stone-50"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-xs bg-stone-100 px-2.5 py-1.5 rounded border border-stone-200 truncate">
                x-observer-secret: {config.observer_secret}
              </code>
              <button
                type="button"
                onClick={() => copyText(config.observer_secret, "Observer Secret")}
                className="p-1.5 rounded border border-stone-200 hover:bg-stone-50"
                title="Copy secret"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRegenerateSecret}
                className="p-1.5 rounded border border-stone-200 hover:bg-stone-50"
                title="Regenerate secret"
              >
                <KeyRound className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Test / Log Bank Credit SMS */}
      <div className="bg-white rounded-xl border border-stone-200 p-5 space-y-3">
        <h2 className="font-semibold text-stone-900">
          Log / Test Bank Credit Alert
        </h2>
        <p className="text-xs text-stone-500">
          Paste a bank credit SMS (e.g. <code className="bg-stone-100 px-1 rounded">Rs.499.00 credited to A/c XX1234 via UPI Ref No 412345678901</code>) to test matching or manually record an incoming SMS alert.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={testAlertText}
            onChange={(e) => setTestAlertText(e.target.value)}
            placeholder="Paste bank credit SMS text..."
            className="flex-1 px-3 py-2 rounded-lg border border-stone-200 text-sm"
          />
          <button
            type="button"
            disabled={sendingAlert}
            onClick={handleLogTestAlert}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60"
          >
            {sendingAlert ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Log Bank Alert
          </button>
        </div>
      </div>

      {/* Live Payment Sessions */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <div className="p-5 border-b border-stone-100 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-stone-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-700" />
              Live Payment Sessions
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Recent UPI checkout sessions. Pending sessions can also be approved or rejected manually here.
            </p>
          </div>
          <span className="text-xs text-stone-500">{sessions.length} recent</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-stone-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Ref / Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">UPI ID</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-stone-400">
                    No payment sessions yet.
                  </td>
                </tr>
              ) : (
                sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-stone-50/50">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs font-semibold text-stone-900">
                        {s.paymentRefId}
                      </div>
                      {s.orderId && (
                        <div className="text-[11px] text-emerald-700 font-medium">
                          Order: {s.orderId}
                        </div>
                      )}
                      {s.transactionId && (
                        <div className="text-[11px] text-stone-500">
                          UTR: {s.transactionId}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-stone-900">
                        {s.customer_name}
                      </div>
                      <div className="text-xs text-stone-500">{s.phone}</div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-stone-900">
                      ₹{Number(s.totalAmount || 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-stone-600">
                      {s.upi_id}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusBadge(
                          s.status
                        )}`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {s.status === "ACTIVE" ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={actionId === s.id}
                            onClick={() =>
                              handleSessionAction(s.id, "approve_session")
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={actionId === s.id}
                            onClick={() =>
                              handleSessionAction(s.id, "reject_session")
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-stone-400">
                          {s.verified_by ? `By ${s.verified_by}` : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Bank Alerts */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <div className="p-5 border-b border-stone-100 flex items-center justify-between">
          <h2 className="font-semibold text-stone-900">Recent Bank Credit Alerts</h2>
          <span className="text-xs text-stone-500">{alerts.length} recorded</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-stone-600 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">UTR</th>
                <th className="px-4 py-3">Matched Session</th>
                <th className="px-4 py-3">Message Snippet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {alerts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-stone-400">
                    No bank alerts recorded yet.
                  </td>
                </tr>
              ) : (
                alerts.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 text-xs font-medium text-stone-700">
                      {a.source}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-stone-900">
                      ₹{(Number(a.amount_paise || 0) / 100).toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-stone-600">
                      {a.utr || "—"}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-emerald-700">
                      {a.consumed_by_session || "Unmatched"}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-stone-500 max-w-md truncate">
                      {a.raw_snippet}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
