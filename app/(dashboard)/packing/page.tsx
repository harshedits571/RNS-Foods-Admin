"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  AlertTriangle,
  Printer,
  PackageCheck,
  Search,
  Loader2,
  Package,
  Minus,
  Plus,
  RefreshCw,
  Phone,
  MapPin,
  QrCode,
  Box,
} from "lucide-react";
import PhoneScannerPanel, {
  type ExpectedPackItem,
  type ScannedItemEvent,
} from "@/components/admin/PhoneScannerPanel";
import { findProductVariantByBarcode } from "@/lib/barcode";
import {
  DEFAULT_BILLING_SETTINGS,
  openPrintableDeliveryLabel,
  type BillingSettings,
} from "@/lib/gst";
import { useAutoRefresh } from "@/lib/use-auto-refresh";

type OrderItem = {
  productId?: string;
  name: string;
  weight: string;
  price: number;
  quantity: number;
};

type Order = {
  id: string;
  customer_name: string;
  phone: string;
  email?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    landmark?: string;
  };
  notes?: string;
  items: OrderItem[];
  total_items: number;
  total_amount: number;
  status: string;
  created_at: string;
};

type CatalogProduct = {
  id: string;
  name: string;
  slug?: string;
  variants?: { weight_label: string; price: number; barcode?: string }[];
};

type DispatchedBoxLog = {
  id: string;
  orderId: string;
  customerName: string;
  units: string;
  time: string;
};

const PACK_PROGRESS_KEY = "rnr_pack_progress_v1";

function loadAllSavedProgress(): Record<string, ExpectedPackItem[]> {
  try {
    const raw = localStorage.getItem(PACK_PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveOrderProgress(orderId: string, items: ExpectedPackItem[]) {
  try {
    const all = loadAllSavedProgress();
    all[orderId] = items;
    localStorage.setItem(PACK_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

function clearOrderProgress(orderId: string) {
  try {
    const all = loadAllSavedProgress();
    delete all[orderId];
    localStorage.setItem(PACK_PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export default function PackingStationPage() {
  const [stationTab, setStationTab] = useState<"pack" | "box_dispatch">("pack");
  const [orders, setOrders] = useState<Order[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [billingSettings, setBillingSettings] = useState<BillingSettings>(
    DEFAULT_BILLING_SETTINGS
  );
  const [loading, setLoading] = useState(true);

  const [sizeFilter, setSizeFilter] = useState<"all" | "small" | "large">("all");
  const [search, setSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [packItems, setPackItems] = useState<ExpectedPackItem[]>([]);
  const [packedSetAsideIds, setPackedSetAsideIds] = useState<Set<string>>(
    () => new Set()
  );
  const [dispatchedLogs, setDispatchedLogs] = useState<DispatchedBoxLog[]>([]);
  const [scanAlert, setScanAlert] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [markingDone, setMarkingDone] = useState(false);

  const loadQueue = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [confirmedRes, packedRes, prodRes, billRes] = await Promise.all([
        fetch("/api/admin/orders?status=confirmed&limit=50"),
        fetch("/api/admin/orders?status=packed&limit=50"),
        fetch("/api/admin/products"),
        fetch("/api/admin/billing"),
      ]);

      const confirmedData = await confirmedRes.json().catch(() => ({}));
      const packedData = await packedRes.json().catch(() => ({}));
      const combined: Order[] = [
        ...(Array.isArray(confirmedData?.orders) ? confirmedData.orders : []),
        ...(Array.isArray(packedData?.orders) ? packedData.orders : []),
      ];
      // Sort oldest first so FIFO packing order is clear
      combined.sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      setOrders(combined);
      setPackedSetAsideIds(
        new Set(combined.filter((o) => o.status === "packed").map((o) => o.id))
      );

      const prodData = await prodRes.json().catch(() => []);
      if (Array.isArray(prodData)) setCatalogProducts(prodData);

      const billData = await billRes.json().catch(() => ({}));
      if (billData?.settings) setBillingSettings(billData.settings);

      setSelectedOrderId((prev) => {
        if (prev && combined.some((o) => o.id === prev)) return prev;
        return combined[0]?.id || "";
      });
    } catch {
      toast.error("Failed to load packing queue");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  useAutoRefresh(() => {
    loadQueue(true);
  }, 5000);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const count = (o.items || []).reduce(
        (s, it) => s + (Number(it.quantity) || 1),
        0
      );
      if (sizeFilter === "small" && count > 2) return false;
      if (sizeFilter === "large" && count <= 2) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${o.id} ${o.customer_name} ${o.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, sizeFilter, search]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  // Restore saved progress when switching orders (never lose partial scans!)
  useEffect(() => {
    if (!selectedOrder) {
      setPackItems([]);
      setScanAlert(null);
      return;
    }
    const savedAll = loadAllSavedProgress();
    const savedForOrder = savedAll[selectedOrder.id];

    setPackItems(
      (selectedOrder.items || []).map((it) => {
        const prev = savedForOrder?.find(
          (s) =>
            (s.productId && s.productId === it.productId && s.weight === (it.weight || "")) ||
            (s.name === it.name && s.weight === (it.weight || ""))
        );
        const qty = Math.max(1, Number(it.quantity) || 1);
        return {
          productId: it.productId,
          name: it.name,
          weight: it.weight || "",
          quantity: qty,
          packed: prev ? Math.min(qty, Math.max(0, Number(prev.packed) || 0)) : 0,
        };
      })
    );
    setScanAlert(null);
  }, [selectedOrder]);

  // Persist packItems progress for the active order whenever it changes
  useEffect(() => {
    if (!selectedOrderId || packItems.length === 0) return;
    saveOrderProgress(selectedOrderId, packItems);
  }, [selectedOrderId, packItems]);

  const totalRequired = useMemo(
    () => packItems.reduce((s, it) => s + it.quantity, 0),
    [packItems]
  );
  const totalPacked = useMemo(
    () => packItems.reduce((s, it) => s + it.packed, 0),
    [packItems]
  );
  const allVerified = totalRequired > 0 && totalPacked >= totalRequired;

  const handleBoxDispatchedEvent = useCallback((ev: ScannedItemEvent) => {
    const orderId = ev.product_id || ev.code;
    clearOrderProgress(orderId);
    const msg =
      ev.message || `Ready for Dispatch: #${orderId} — ${ev.product_name}`;
    setScanAlert({ type: "success", text: msg });
    toast.success(msg);

    setDispatchedLogs((prev) => [
      {
        id: ev.id,
        orderId,
        customerName: ev.product_name || "Customer",
        units: ev.weight_label || `${ev.quantity} pcs`,
        time: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);

    setOrders((prev) => {
      const remaining = prev.filter((o) => o.id !== orderId);
      setSelectedOrderId((curr) =>
        curr === orderId ? remaining[0]?.id || "" : curr
      );
      return remaining;
    });
  }, []);

  const handlePackScan = useCallback(
    (ev: ScannedItemEvent) => {
      if (ev.verify_status === "box_dispatched") {
        handleBoxDispatchedEvent(ev);
        return;
      }

      if (ev.verify_status === "wrong_item" || ev.verify_status === "overpacked") {
        const msg = ev.message || `Wrong item scanned: ${ev.product_name}`;
        setScanAlert({ type: "error", text: msg });
        toast.error(msg);
        return;
      }

      const norm = (s: string) => s.trim().toLowerCase();
      setPackItems((prev) =>
        prev.map((it) => {
          const matches =
            (it.productId &&
              it.productId === ev.product_id &&
              norm(it.weight) === norm(ev.weight_label)) ||
            (norm(it.name) === norm(ev.product_name) &&
              norm(it.weight) === norm(ev.weight_label));
          if (!matches) return it;
          return {
            ...it,
            packed: Math.min(it.quantity, it.packed + (ev.quantity || 1)),
          };
        })
      );
      const okMsg =
        ev.message || `Verified: ${ev.product_name} (${ev.weight_label})`;
      setScanAlert({ type: "success", text: okMsg });
      toast.success(okMsg);
    },
    [handleBoxDispatchedEvent]
  );

  const handleDirectPackCode = useCallback(
    (code: string) => {
      const match = findProductVariantByBarcode(catalogProducts, code);
      if (!match) {
        const msg = `Unknown barcode: ${code}`;
        setScanAlert({ type: "error", text: msg });
        toast.error(msg);
        return;
      }
      const norm = (s: string) => s.trim().toLowerCase();
      const idx = packItems.findIndex(
        (it) =>
          (it.productId &&
            it.productId === match.product.id &&
            norm(it.weight) === norm(match.variant.weight_label)) ||
          (norm(it.name) === norm(match.product.name) &&
            norm(it.weight) === norm(match.variant.weight_label))
      );
      if (idx === -1) {
        const msg = `WRONG ITEM! ${match.product.name} (${match.variant.weight_label}) is NOT in this order!`;
        setScanAlert({ type: "error", text: msg });
        toast.error(msg);
        return;
      }
      if (packItems[idx].packed >= packItems[idx].quantity) {
        const msg = `ALREADY PACKED! ${match.product.name} (${match.variant.weight_label})`;
        setScanAlert({ type: "error", text: msg });
        toast.error(msg);
        return;
      }
      setPackItems((prev) =>
        prev.map((it, i) =>
          i === idx ? { ...it, packed: Math.min(it.quantity, it.packed + 1) } : it
        )
      );
      const okMsg = `Verified: ${match.product.name} (${match.variant.weight_label})`;
      setScanAlert({ type: "success", text: okMsg });
      toast.success(okMsg);
    },
    [catalogProducts, packItems]
  );

  const adjustItemPacked = (idx: number, delta: number) => {
    setPackItems((prev) =>
      prev.map((it, i) =>
        i === idx
          ? {
              ...it,
              packed: Math.max(0, Math.min(it.quantity, it.packed + delta)),
            }
          : it
      )
    );
  };

  const handlePrintLabel = () => {
    if (!selectedOrder) return;
    openPrintableDeliveryLabel({
      orderId: selectedOrder.id,
      customerName: selectedOrder.customer_name,
      phone: selectedOrder.phone,
      address: selectedOrder.address,
      items: selectedOrder.items || [],
      totalAmount: selectedOrder.total_amount,
      notes: selectedOrder.notes,
      createdAt: selectedOrder.created_at,
      settings: billingSettings,
    });
  };

  const handleSetAsideForBulkScan = async () => {
    if (!selectedOrder || markingDone) return;
    setMarkingDone(true);
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "packed" }),
      });
      if (!res.ok) throw new Error("Failed to mark order as packed");

      clearOrderProgress(selectedOrder.id);
      setPackedSetAsideIds((prev) => {
        const next = new Set(prev);
        next.add(selectedOrder.id);
        return next;
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id ? { ...o, status: "packed" } : o
        )
      );
      toast.success(
        `Order #${selectedOrder.id} marked Packed! Scan its Box QR later in Bulk Box Dispatch.`
      );
      const nextUnpacked = orders.find(
        (o) =>
          o.id !== selectedOrder.id &&
          o.status !== "packed" &&
          !packedSetAsideIds.has(o.id)
      );
      if (nextUnpacked) setSelectedOrderId(nextUnpacked.id);
    } catch (err: any) {
      toast.error(err?.message || "Failed to mark packed");
    } finally {
      setMarkingDone(false);
    }
  };

  const handleManualReadyForDelivery = useCallback(async () => {
    if (!selectedOrder || markingDone) return;
    setMarkingDone(true);
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "ready_for_dispatch" }),
      });
      if (!res.ok) throw new Error("Failed to update order status");

      clearOrderProgress(selectedOrder.id);
      toast.success(
        `Order #${selectedOrder.id} marked Ready for Dispatch!`
      );
      const remaining = orders.filter((o) => o.id !== selectedOrder.id);
      setOrders(remaining);
      setSelectedOrderId(remaining[0]?.id || "");
    } catch (err: any) {
      toast.error(err?.message || "Failed to complete order");
    } finally {
      setMarkingDone(false);
    }
  }, [selectedOrder, markingDone, orders]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
            Pack &amp; Verify Station
          </h1>
          <p className="text-sm text-[#707072] mt-0.5">
            1. Scan products → 2. Pack box → 3. Attach QR delivery label → 4. Scan box label to mark Ready for Delivery.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadQueue(false)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#F5F5F5] border border-[#E5E5E5] rounded-xl text-xs font-semibold text-[#111111] shadow-sm w-full sm:w-auto justify-center"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Confirmed ({orders.length})
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2 bg-white p-1.5 rounded-2xl border border-[#EAEAEA] w-full sm:w-fit shadow-sm">
        <button
          type="button"
          onClick={() => {
            setStationTab("pack");
            setScanAlert(null);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            stationTab === "pack"
              ? "bg-[#111111] text-white shadow-sm"
              : "text-[#4B4B4D] hover:text-[#111111]"
          }`}
        >
          <Box className="w-4 h-4" /> 1. Pack Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => {
            setStationTab("box_dispatch");
            setScanAlert(null);
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            stationTab === "box_dispatch"
              ? "bg-[#111111] text-white shadow-sm"
              : "text-[#4B4B4D] hover:text-[#111111]"
          }`}
        >
          <QrCode className="w-4 h-4" /> 2. Bulk Box Dispatch Scan ({dispatchedLogs.length})
        </button>
      </div>

      {stationTab === "box_dispatch" ? (
        <div className="bg-white rounded-2xl border border-[#EAEAEA] shadow-sm p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#111111]">
              Bulk Box Label Dispatch Scanner
            </h2>
            <p className="text-xs text-[#707072] mt-0.5">
              Walk through your packed boxes and scan each box&apos;s Delivery Label QR code one by one. Each scanned box is immediately marked <strong>Ready for Delivery (Dispatched)</strong>.
            </p>
          </div>

          <PhoneScannerPanel
            mode="box_dispatch"
            onScanItem={handlePackScan}
          />

          {scanAlert && (
            <div
              className={`px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2.5 border ${
                scanAlert.type === "error"
                  ? "bg-red-50 text-[#D30005] border-red-200"
                  : "bg-emerald-50 text-emerald-800 border-emerald-200"
              }`}
            >
              {scanAlert.type === "error" ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{scanAlert.text}</span>
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4B4B4D]">
              Boxes Scanned &amp; Marked Ready for Delivery ({dispatchedLogs.length})
            </h3>
            {dispatchedLogs.length === 0 ? (
              <p className="text-xs text-[#707072] py-8 text-center border border-dashed border-[#EAEAEA] rounded-xl">
                No box labels scanned yet in this batch. Scan any Delivery Label QR with your phone to dispatch it.
              </p>
            ) : (
              <div className="space-y-2">
                {dispatchedLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200 rounded-xl px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <p className="text-sm font-bold text-[#111111]">
                          Order #{log.orderId} — {log.customerName}
                        </p>
                        <p className="text-xs text-[#4B4B4D]">
                          {log.units} • Marked Ready for Delivery at {log.time}
                        </p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase">
                      Dispatched
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center py-24 bg-white rounded-2xl border border-[#EAEAEA]">
          <Loader2 className="w-7 h-7 animate-spin text-[#111111]" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EAEAEA] p-12 text-center">
          <PackageCheck className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
          <p className="text-base font-bold text-[#111111]">
            All Confirmed Orders Are Packed!
          </p>
          <p className="text-xs text-[#707072] mt-1">
            Move orders from Pending to Confirmed in the Orders tab to see them here for packing.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Queue */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-[#EAEAEA] shadow-sm p-4 space-y-3">
            <div className="flex items-center gap-1.5 bg-[#F5F5F5] p-1 rounded-xl">
              {[
                { key: "all", label: `All (${orders.length})` },
                { key: "small", label: "Small (1–2)" },
                { key: "large", label: "Large (3+)" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setSizeFilter(t.key as "all" | "small" | "large")}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                    sizeFilter === t.key
                      ? "bg-[#111111] text-white shadow-sm"
                      : "text-[#4B4B4D] hover:text-[#111111]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#9E9EA0] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search #ID, customer, phone..."
                className="w-full pl-9 pr-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#111111]"
              />
            </div>

            <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
              {filteredOrders.map((o) => {
                const itemCount = (o.items || []).reduce(
                  (s, it) => s + (Number(it.quantity) || 1),
                  0
                );
                const active = o.id === selectedOrderId;
                const setAside = packedSetAsideIds.has(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setSelectedOrderId(o.id)}
                    className={`w-full text-left p-3 rounded-xl border transition ${
                      active
                        ? "bg-[#111111] text-white border-[#111111] shadow-sm"
                        : setAside
                        ? "bg-emerald-50/70 border-emerald-200 text-[#111111]"
                        : "bg-[#F9F9F9] hover:bg-[#F0F0F0] text-[#111111] border-[#EAEAEA]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold">
                        #{o.id}
                      </span>
                      <div className="flex items-center gap-1">
                        {setAside && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                            Packed ✓
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            active
                              ? "bg-white/20 text-white"
                              : itemCount >= 3
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {itemCount} {itemCount === 1 ? "item" : "items"}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs font-semibold mt-1 truncate">
                      {o.customer_name}
                    </p>
                    <p
                      className={`text-[10px] mt-0.5 ${
                        active ? "text-neutral-300" : "text-[#707072]"
                      }`}
                    >
                      ₹{Number(o.total_amount || 0).toLocaleString("en-IN")} •{" "}
                      {o.status.toUpperCase()}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Active Order Verification */}
          <div className="lg:col-span-8 space-y-4">
            {selectedOrder ? (
              <>
                {/* Order Summary & Progress */}
                <div className="bg-white rounded-2xl border border-[#EAEAEA] shadow-sm p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0F0F0]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-lg font-bold text-[#111111]">
                          Order #{selectedOrder.id}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                          {selectedOrder.status}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#111111] mt-1">
                        {selectedOrder.customer_name}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#707072] mt-1">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5" /> {selectedOrder.phone}
                        </span>
                        {selectedOrder.address?.city && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />{" "}
                            {selectedOrder.address.city},{" "}
                            {selectedOrder.address.pincode}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#707072]">
                        Packed Progress
                      </p>
                      <p className="text-2xl font-bold text-[#111111]">
                        {totalPacked} / {totalRequired}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2.5 bg-[#F0F0F0] rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        allVerified ? "bg-emerald-600" : "bg-[#111111]"
                      }`}
                      style={{
                        width: `${
                          totalRequired > 0
                            ? Math.min(100, (totalPacked / totalRequired) * 100)
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  {/* Phone Scanner */}
                  <PhoneScannerPanel
                    mode="pack_verify"
                    activeOrderId={selectedOrder.id}
                    expectedItems={packItems}
                    onScanItem={handlePackScan}
                    onDirectCode={handleDirectPackCode}
                  />

                  {/* Live Scan Alert */}
                  {scanAlert && (
                    <div
                      className={`px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2.5 border ${
                        scanAlert.type === "error"
                          ? "bg-red-50 text-[#D30005] border-red-200"
                          : "bg-emerald-50 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      {scanAlert.type === "error" ? (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      )}
                      <span>{scanAlert.text}</span>
                    </div>
                  )}
                </div>

                {/* Checklist */}
                <div className="bg-white rounded-2xl border border-[#EAEAEA] shadow-sm p-5 space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#4B4B4D]">
                    Items to Pack ({packItems.length} lines)
                  </h2>
                  <div className="space-y-2.5">
                    {packItems.map((it, idx) => {
                      const done = it.packed >= it.quantity;
                      return (
                        <div
                          key={`${it.name}-${it.weight}-${idx}`}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border transition ${
                            done
                              ? "bg-emerald-50/70 border-emerald-200"
                              : "bg-[#F9F9F9] border-[#EAEAEA]"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {done ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                            ) : (
                              <Package className="w-5 h-5 text-[#9E9EA0] shrink-0" />
                            )}
                            <div>
                              <p className="text-sm font-bold text-[#111111]">
                                {it.name}
                              </p>
                              <p className="text-xs text-[#707072]">
                                Pack: <strong>{it.weight || "Standard"}</strong> • Required:{" "}
                                <strong>{it.quantity}</strong>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={() => adjustItemPacked(idx, -1)}
                              className="w-8 h-8 rounded-lg bg-white border border-[#E5E5E5] flex items-center justify-center hover:bg-[#F5F5F5]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span
                              className={`min-w-[54px] text-center text-xs font-bold px-2.5 py-1.5 rounded-lg ${
                                done
                                  ? "bg-emerald-600 text-white"
                                  : "bg-white border border-[#E5E5E5] text-[#111111]"
                              }`}
                            >
                              {it.packed} / {it.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustItemPacked(idx, 1)}
                              className="w-8 h-8 rounded-lg bg-white border border-[#E5E5E5] flex items-center justify-center hover:bg-[#F5F5F5]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Next Step Prompt */}
                  {allVerified && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs font-semibold text-emerald-900">
                      All items verified! Print the Delivery Label, stick it on the box, and <strong>scan the Box Label QR</strong> to mark Ready for Delivery — or click <strong>Box Packed — Set Aside</strong> to scan 50–100 boxes together later.
                    </div>
                  )}

                  {/* Print & Complete Actions */}
                  <div className="pt-4 mt-4 border-t border-[#F0F0F0] flex flex-wrap items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={handlePrintLabel}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-[#F5F5F5] border border-[#E5E5E5] text-[#111111] text-xs font-bold rounded-xl transition"
                    >
                      <Printer className="w-4 h-4" /> Print QR Delivery Label
                    </button>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSetAsideForBulkScan}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#F5F5F5] hover:bg-[#EAEAEA] border border-[#E5E5E5] text-[#111111] text-xs font-bold rounded-xl transition"
                      >
                        <Box className="w-4 h-4" /> Box Packed — Set Aside
                      </button>

                      <button
                        type="button"
                        disabled={markingDone}
                        onClick={handleManualReadyForDelivery}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#111111] hover:bg-[#222222] text-white text-xs font-bold rounded-xl transition shadow-sm disabled:opacity-60"
                      >
                        {markingDone ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <PackageCheck className="w-4 h-4" />
                        )}
                        Mark Ready for Delivery (Manual)
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
