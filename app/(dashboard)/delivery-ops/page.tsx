"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Truck,
  AlertTriangle,
  MessageSquareWarning,
  UserPlus,
  Settings,
  ExternalLink,
  Phone,
  MapPin,
  CheckCircle2,
  Clock,
  RefreshCw,
  Trash2,
  FlaskConical,
  Store,
  PackageCheck,
  Search,
} from "lucide-react";
import { doc, collection, onSnapshot, query, orderBy, limit } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

type DeliveryConfig = {
  city: string;
  pincodes: string[];
  access_pin: string;
  app_url: string;
};

type FieldLog = {
  id: string;
  type: "expired_collection" | "complaint" | "inquiry";
  shop_name: string;
  contact_name: string;
  phone: string;
  city?: string;
  address?: string;
  product_name?: string;
  batch_no?: string;
  expiry_date?: string;
  quantity?: number;
  category?: string;
  severity?: "low" | "medium" | "high";
  notes?: string;
  follow_up_date?: string;
  logged_by?: string;
  status: string;
  created_at: string;
};

function extractAddressStrings(addr: any): string[] {
  if (!addr) return [];
  if (typeof addr === "string") return [addr];
  if (typeof addr === "object") {
    return [
      addr.street,
      addr.landmark,
      addr.city,
      addr.state,
      addr.pincode,
      addr.zip,
      addr.postal_code,
    ].filter(Boolean);
  }
  return [];
}

function matchesCity(item: any, city: string, pincodes: string[]) {
  const c = city.trim().toLowerCase();
  const pins = pincodes
    .map((p) => p.replace(/\s+/g, "").toLowerCase())
    .filter(Boolean);
  if (!c && pins.length === 0) return true;

  const parts = [
    item.city,
    item.pincode,
    ...extractAddressStrings(item.address),
    ...extractAddressStrings(item.shipping_address),
    ...extractAddressStrings(item.customer_address),
  ].filter(Boolean);

  const haystack = parts.join(" ").toLowerCase();
  const compactHaystack = haystack.replace(/\s+/g, "");

  if (c && haystack.includes(c)) return true;
  if (pins.some((p) => compactHaystack.includes(p))) return true;
  return false;
}

export default function DeliveryOpsPage() {
  const [config, setConfig] = useState<DeliveryConfig>({
    city: "Ranebennur",
    pincodes: ["581115"],
    access_pin: "1234",
    app_url: "/delivery",
  });
  const [pincodeInput, setPincodeInput] = useState("581115");
  const [logs, setLogs] = useState<FieldLog[]>([]);
  const [onlineOrders, setOnlineOrders] = useState<any[]>([]);
  const [wholesaleOrders, setWholesaleOrders] = useState<any[]>([]);
  const [samplesCount, setSamplesCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "deliveries" | "expired" | "complaints" | "inquiries"
  >("deliveries");
  const [search, setSearch] = useState("");

  const fetchInitial = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/delivery-ops");
      if (res.ok) {
        const data = await res.json();
        if (data.config) {
          setConfig(data.config);
          setPincodeInput((data.config.pincodes || []).join(", "));
        }
        if (Array.isArray(data.logs)) setLogs(data.logs);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInitial();

    // Real-time Firestore listeners for instant sync with Delivery App
    const unsubConfig = onSnapshot(
      doc(db, "site_settings", "delivery_config_v1"),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as DeliveryConfig;
          setConfig((prev) => ({ ...prev, ...d }));
          if (Array.isArray(d.pincodes)) setPincodeInput(d.pincodes.join(", "));
        }
      }
    );

    const unsubLogs = onSnapshot(
      doc(db, "site_settings", "delivery_field_logs_v1"),
      (snap) => {
        if (snap.exists()) {
          const items = snap.data()?.items;
          if (Array.isArray(items)) setLogs(items);
        }
      }
    );

    const unsubSamples = onSnapshot(
      doc(db, "site_settings", "free_samples_v1"),
      (snap) => {
        if (snap.exists()) {
          const items = snap.data()?.items;
          if (Array.isArray(items)) setSamplesCount(items.length);
        }
      }
    );

    const unsubWholesale = onSnapshot(
      doc(db, "site_settings", "wholesale_orders_v1"),
      (snap) => {
        if (snap.exists()) {
          const items = snap.data()?.items;
          if (Array.isArray(items)) setWholesaleOrders(items);
        }
      }
    );

    const unsubOrders = onSnapshot(
      query(collection(db, "orders"), orderBy("created_at", "desc"), limit(150)),
      (snap) => {
        setOnlineOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );

    return () => {
      unsubConfig();
      unsubLogs();
      unsubSamples();
      unsubWholesale();
      unsubOrders();
    };
  }, [fetchInitial]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const payload = {
        ...config,
        pincodes: pincodeInput
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean),
      };
      const res = await fetch("/api/admin/delivery-ops", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to save settings");
      const saved = await res.json();
      setConfig(saved);
      toast.success("Delivery App settings updated");
      setShowSettings(false);
    } catch (err: any) {
      toast.error(err.message || "Error saving settings");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleUpdateLogStatus = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/delivery-ops/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      toast.success("Status updated");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDeleteLog = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/delivery-ops/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete log");
      toast.success("Entry deleted");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleConvertInquiryToWholesaler = async (log: FieldLog) => {
    try {
      const res = await fetch("/api/admin/wholesalers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shop_name: log.shop_name,
          contact_name: log.contact_name,
          phone: log.phone,
          city: log.city || config.city,
          address: log.address || "",
          order_frequency: "on_demand",
          notes: `Converted from field inquiry (${log.notes || ""})`,
        }),
      });
      if (!res.ok) throw new Error("Failed to convert to wholesaler");
      await handleUpdateLogStatus(log.id, "converted");
      toast.success(`${log.shop_name} added to Wholesalers!`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const cityDeliveries = useMemo(() => {
    const online = onlineOrders
      .filter((o) => matchesCity(o, config.city, config.pincodes))
      .map((o) => ({
        kind: "online" as const,
        id: o.id,
        title: o.customer_name || "Customer",
        subtitle: `Online Order #${String(o.id).slice(-6).toUpperCase()}`,
        phone: o.customer_phone || "",
        address:
          typeof o.shipping_address === "string"
            ? o.shipping_address
            : [
                o.shipping_address?.street,
                o.shipping_address?.landmark,
                o.shipping_address?.city,
                o.shipping_address?.pincode,
              ]
                .filter(Boolean)
                .join(", "),
        amount: Number(o.total_amount || 0),
        status: o.status || "pending",
        delivered_by: o.delivered_by || "",
        delivered_at: o.delivered_at || "",
        delivery_note: o.delivery_note || "",
        created_at: o.created_at || "",
      }));

    const wholesale = wholesaleOrders
      .filter((w) => matchesCity(w, config.city, config.pincodes))
      .map((w) => ({
        kind: "wholesale" as const,
        id: w.id,
        title: w.shop_name || w.wholesaler_name || "Wholesaler",
        subtitle: `B2B Order${w.invoice_number ? ` · ${w.invoice_number}` : ""}`,
        phone: w.phone || "",
        address: [w.address, w.city].filter(Boolean).join(", "),
        amount: Number(w.total_amount || 0),
        status: w.delivery_status || "pending",
        delivered_by: w.delivered_by || "",
        delivered_at: w.delivered_at || "",
        delivery_note: w.delivery_note || "",
        created_at: w.created_at || "",
      }));

    const combined = [...wholesale, ...online].sort((a, b) =>
      String(b.created_at).localeCompare(String(a.created_at))
    );

    if (!search.trim()) return combined;
    const q = search.toLowerCase();
    return combined.filter(
      (x) =>
        x.title.toLowerCase().includes(q) ||
        x.phone.toLowerCase().includes(q) ||
        x.address.toLowerCase().includes(q)
    );
  }, [onlineOrders, wholesaleOrders, config.city, config.pincodes, search]);

  const expiredLogs = useMemo(
    () =>
      logs.filter(
        (l) =>
          l.type === "expired_collection" &&
          (!search.trim() ||
            `${l.shop_name} ${l.phone} ${l.product_name}`
              .toLowerCase()
              .includes(search.toLowerCase()))
      ),
    [logs, search]
  );

  const complaintLogs = useMemo(
    () =>
      logs.filter(
        (l) =>
          l.type === "complaint" &&
          (!search.trim() ||
            `${l.shop_name} ${l.phone} ${l.notes}`
              .toLowerCase()
              .includes(search.toLowerCase()))
      ),
    [logs, search]
  );

  const inquiryLogs = useMemo(
    () =>
      logs.filter(
        (l) =>
          l.type === "inquiry" &&
          (!search.trim() ||
            `${l.shop_name} ${l.contact_name} ${l.phone} ${l.notes}`
              .toLowerCase()
              .includes(search.toLowerCase()))
      ),
    [logs, search]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#111111]">
              Delivery & Field Ops
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-[#007D48] border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-[#007D48] animate-pulse" />
              Live Sync
            </span>
          </div>
          <p className="text-sm text-[#707072] mt-1">
            City deliveries ({config.city}), expired stock pickups, complaints &
            field inquiries synced in real time with the Delivery App.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/free-samples"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[#EAEAEA] bg-white hover:bg-[#F5F5F5] text-[#111111]"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Free Samples ({samplesCount})
          </Link>
          <button
            onClick={() => setShowSettings((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-[#EAEAEA] bg-white hover:bg-[#F5F5F5] text-[#111111]"
          >
            <Settings className="w-3.5 h-3.5" />
            City & PIN Settings
          </button>
          <a
            href={
              !config.app_url ||
              /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.)/i.test(
                config.app_url.trim()
              )
                ? "/delivery"
                : config.app_url
            }
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl bg-[#111111] text-white hover:bg-black"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Delivery App
          </a>
        </div>
      </div>

      {/* Config Panel */}
      {showSettings && (
        <form
          onSubmit={handleSaveConfig}
          className="bg-white border border-[#EAEAEA] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-[#555] mb-1">
              Target Delivery City
            </label>
            <input
              type="text"
              required
              value={config.city}
              onChange={(e) => setConfig({ ...config, city: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E5E5E5] rounded-xl"
              placeholder="Ranebennur"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#555] mb-1">
              City Pincodes (comma-separated)
            </label>
            <input
              type="text"
              value={pincodeInput}
              onChange={(e) => setPincodeInput(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5E5E5] rounded-xl"
              placeholder="581115"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#555] mb-1">
              Delivery App Staff PIN
            </label>
            <input
              type="text"
              required
              value={config.access_pin}
              onChange={(e) =>
                setConfig({ ...config, access_pin: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-[#E5E5E5] rounded-xl"
              placeholder="1234"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#555] mb-1">
              Delivery App URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={config.app_url}
                onChange={(e) =>
                  setConfig({ ...config, app_url: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#E5E5E5] rounded-xl"
                placeholder="/delivery"
              />
              <button
                type="submit"
                disabled={savingConfig}
                className="px-4 py-2 bg-[#111111] text-white text-xs font-semibold rounded-xl whitespace-nowrap"
              >
                {savingConfig ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => setActiveTab("deliveries")}
          className={`text-left p-4 rounded-2xl border transition ${
            activeTab === "deliveries"
              ? "bg-[#111111] text-white border-[#111111]"
              : "bg-white border-[#EAEAEA] hover:border-[#CCC]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold opacity-75">
              {config.city} Deliveries
            </span>
            <Truck className="w-4 h-4 opacity-80" />
          </div>
          <div className="text-2xl font-bold mt-2">{cityDeliveries.length}</div>
          <div className="text-[11px] opacity-70 mt-0.5">
            {
              cityDeliveries.filter(
                (d) => d.status !== "delivered" && d.status !== "cancelled"
              ).length
            }{" "}
            pending delivery
          </div>
        </button>

        <button
          onClick={() => setActiveTab("expired")}
          className={`text-left p-4 rounded-2xl border transition ${
            activeTab === "expired"
              ? "bg-[#111111] text-white border-[#111111]"
              : "bg-white border-[#EAEAEA] hover:border-[#CCC]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold opacity-75">
              Expired Collections
            </span>
            <AlertTriangle className="w-4 h-4 opacity-80" />
          </div>
          <div className="text-2xl font-bold mt-2">{expiredLogs.length}</div>
          <div className="text-[11px] opacity-70 mt-0.5">
            {expiredLogs.filter((l) => l.status !== "resolved").length} pending
            adjustment
          </div>
        </button>

        <button
          onClick={() => setActiveTab("complaints")}
          className={`text-left p-4 rounded-2xl border transition ${
            activeTab === "complaints"
              ? "bg-[#111111] text-white border-[#111111]"
              : "bg-white border-[#EAEAEA] hover:border-[#CCC]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold opacity-75">
              Complaints
            </span>
            <MessageSquareWarning className="w-4 h-4 opacity-80" />
          </div>
          <div className="text-2xl font-bold mt-2">{complaintLogs.length}</div>
          <div className="text-[11px] opacity-70 mt-0.5">
            {complaintLogs.filter((l) => l.status !== "resolved").length} open
          </div>
        </button>

        <button
          onClick={() => setActiveTab("inquiries")}
          className={`text-left p-4 rounded-2xl border transition ${
            activeTab === "inquiries"
              ? "bg-[#111111] text-white border-[#111111]"
              : "bg-white border-[#EAEAEA] hover:border-[#CCC]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold opacity-75">
              Shop Inquiries
            </span>
            <UserPlus className="w-4 h-4 opacity-80" />
          </div>
          <div className="text-2xl font-bold mt-2">{inquiryLogs.length}</div>
          <div className="text-[11px] opacity-70 mt-0.5">
            {inquiryLogs.filter((l) => l.status === "new").length} new leads
          </div>
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 bg-white border border-[#EAEAEA] rounded-2xl px-4 py-2.5">
        <Search className="w-4 h-4 text-[#707072]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search shop, customer, phone, or product..."
          className="flex-1 text-sm bg-transparent outline-none"
        />
        <button
          onClick={fetchInitial}
          className="text-xs font-semibold text-[#555] hover:text-[#111] inline-flex items-center gap-1"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-10 text-center text-sm text-[#707072]">
          Loading delivery & field operations...
        </div>
      ) : activeTab === "deliveries" ? (
        <div className="space-y-3">
          {cityDeliveries.length === 0 ? (
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-10 text-center text-sm text-[#707072]">
              No orders found for {config.city}.
            </div>
          ) : (
            cityDeliveries.map((d) => (
              <div
                key={`${d.kind}-${d.id}`}
                className="bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        d.kind === "wholesale"
                          ? "bg-indigo-50 text-indigo-700"
                          : "bg-sky-50 text-sky-700"
                      }`}
                    >
                      {d.kind === "wholesale" ? "Wholesale / B2B" : "Online"}
                    </span>
                    <span className="font-bold text-sm text-[#111111]">
                      {d.title}
                    </span>
                    <span className="text-xs text-[#707072]">{d.subtitle}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#555]">
                    {d.phone && (
                      <a
                        href={`tel:${d.phone}`}
                        className="inline-flex items-center gap-1 hover:text-[#111] font-medium"
                      >
                        <Phone className="w-3.5 h-3.5" /> {d.phone}
                      </a>
                    )}
                    {d.address && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {d.address}
                      </span>
                    )}
                  </div>
                  {d.delivered_by && (
                    <div className="text-[11px] text-[#007D48] font-medium">
                      Delivered by {d.delivered_by}
                      {d.delivery_note ? ` — "${d.delivery_note}"` : ""}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-bold text-sm">
                      ₹{d.amount.toLocaleString("en-IN")}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                        d.status === "delivered"
                          ? "bg-emerald-50 text-[#007D48]"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {d.status === "delivered" ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {d.status}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : activeTab === "expired" ? (
        <div className="space-y-3">
          {expiredLogs.length === 0 ? (
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-10 text-center text-sm text-[#707072]">
              No expired product collections logged yet.
            </div>
          ) : (
            expiredLogs.map((log) => (
              <div
                key={log.id}
                className="bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#111111]">
                      {log.shop_name}
                    </span>
                    <span className="text-xs text-[#707072]">
                      ({log.contact_name})
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800">
                      {log.product_name} × {log.quantity || 1}
                    </span>
                  </div>
                  <div className="text-xs text-[#555] flex flex-wrap gap-3">
                    {log.batch_no && <span>Batch: {log.batch_no}</span>}
                    {log.expiry_date && <span>Exp: {log.expiry_date}</span>}
                    {log.phone && <span>Ph: {log.phone}</span>}
                    {log.logged_by && <span>Collected by: {log.logged_by}</span>}
                  </div>
                  {log.notes && (
                    <p className="text-xs text-[#707072]">{log.notes}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={log.status}
                    onChange={(e) =>
                      handleUpdateLogStatus(log.id, e.target.value)
                    }
                    className="px-3 py-1.5 text-xs font-semibold border border-[#E5E5E5] rounded-xl bg-white"
                  >
                    <option value="collected">Collected</option>
                    <option value="adjusted">Adjusted in Billing</option>
                    <option value="replaced">Replaced</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <button
                    onClick={() => handleDeleteLog(log.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-xl"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : activeTab === "complaints" ? (
        <div className="space-y-3">
          {complaintLogs.length === 0 ? (
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-10 text-center text-sm text-[#707072]">
              No complaints logged from the delivery app.
            </div>
          ) : (
            complaintLogs.map((log) => (
              <div
                key={log.id}
                className="bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#111111]">
                      {log.shop_name}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 uppercase">
                      {log.category || "Complaint"}
                    </span>
                    {log.severity && (
                      <span className="text-[10px] font-semibold uppercase text-[#707072]">
                        {log.severity} priority
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#333]">{log.notes}</p>
                  <div className="text-xs text-[#707072] flex flex-wrap gap-3">
                    {log.contact_name && <span>Contact: {log.contact_name}</span>}
                    {log.phone && <span>Ph: {log.phone}</span>}
                    {log.logged_by && <span>By: {log.logged_by}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={log.status}
                    onChange={(e) =>
                      handleUpdateLogStatus(log.id, e.target.value)
                    }
                    className="px-3 py-1.5 text-xs font-semibold border border-[#E5E5E5] rounded-xl bg-white"
                  >
                    <option value="open">Open</option>
                    <option value="in_review">In Review</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <button
                    onClick={() => handleDeleteLog(log.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-xl"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {inquiryLogs.length === 0 ? (
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-10 text-center text-sm text-[#707072]">
              No shop inquiries logged yet.
            </div>
          ) : (
            inquiryLogs.map((log) => (
              <div
                key={log.id}
                className="bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#111111]">
                      {log.shop_name}
                    </span>
                    <span className="text-xs text-[#707072]">
                      {log.contact_name}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 uppercase">
                      {log.status}
                    </span>
                  </div>
                  <div className="text-xs text-[#555] flex flex-wrap gap-3">
                    {log.phone && (
                      <a
                        href={`tel:${log.phone}`}
                        className="inline-flex items-center gap-1 font-medium hover:underline"
                      >
                        <Phone className="w-3 h-3" /> {log.phone}
                      </a>
                    )}
                    {log.address && <span>{log.address}</span>}
                    {log.logged_by && <span>Visited by: {log.logged_by}</span>}
                  </div>
                  {log.notes && (
                    <p className="text-xs text-[#707072]">{log.notes}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {log.status !== "converted" && (
                    <button
                      onClick={() => handleConvertInquiryToWholesaler(log)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-emerald-50 text-[#007D48] hover:bg-emerald-100"
                    >
                      <Store className="w-3.5 h-3.5" />
                      Add to Wholesalers
                    </button>
                  )}
                  <select
                    value={log.status}
                    onChange={(e) =>
                      handleUpdateLogStatus(log.id, e.target.value)
                    }
                    className="px-3 py-1.5 text-xs font-semibold border border-[#E5E5E5] rounded-xl bg-white"
                  >
                    <option value="new">New Lead</option>
                    <option value="followed_up">Followed Up</option>
                    <option value="converted">Converted</option>
                    <option value="closed">Closed</option>
                  </select>
                  <button
                    onClick={() => handleDeleteLog(log.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-xl"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
