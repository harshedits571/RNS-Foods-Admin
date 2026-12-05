"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ShoppingBag,
  Phone,
  Mail,
  MapPin,
  Trash2,
  Loader2,
  Search,
  Clock,
  FileText,
  Printer,
  Tag,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import DeleteConfirmModal from "@/components/admin/DeleteConfirmModal";
import {
  DEFAULT_BILLING_SETTINGS,
  openPrintableDeliveryLabel,
  openPrintableBulkDeliveryLabels,
  type BillingSettings,
} from "@/lib/gst";
import { useAutoRefresh } from "@/lib/use-auto-refresh";

type OrderItem = {
  productId: string;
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
  coupon_code?: string | null;
  discount_amount?: number;
  delivery_charge?: number;
  subtotal_amount?: number;
  total_items: number;
  total_amount: number;
  status: string;
  created_at: string;
};

const STATUS_OPTIONS = [
  "pending",
  "confirmed",
  "packed",
  "ready_for_dispatch",
  "dispatched",
  "delivered",
  "cancelled",
] as const;

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  confirmed: "bg-blue-50 text-blue-700 border-blue-200",
  packed: "bg-indigo-50 text-indigo-700 border-indigo-200",
  ready_for_dispatch: "bg-teal-50 text-teal-700 border-teal-200",
  dispatched: "bg-purple-50 text-purple-700 border-purple-200",
  delivered: "bg-emerald-50 text-[#007D48] border-emerald-200",
  cancelled: "bg-red-50 text-[#D30005] border-red-200",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchWorking, setBatchWorking] = useState(false);
  const [billingSettings, setBillingSettings] = useState<BillingSettings>(
    DEFAULT_BILLING_SETTINGS
  );
  const [catalogProducts, setCatalogProducts] = useState<
    {
      id: string;
      name: string;
      variants?: {
        weight_label: string;
        price: number;
        stock_quantity?: number;
      }[];
    }[]
  >([]);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editForm, setEditForm] = useState<{
    customer_name: string;
    phone: string;
    notes: string;
    delivery_charge: string;
    discount_amount: string;
    items: OrderItem[];
  }>({
    customer_name: "",
    phone: "",
    notes: "",
    delivery_charge: "0",
    discount_amount: "0",
    items: [],
  });
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    fetch("/api/admin/products")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        if (Array.isArray(d)) setCatalogProducts(d);
      })
      .catch(() => {});
  }, []);

  const openEditModal = (order: Order) => {
    setEditingOrder(order);
    setEditForm({
      customer_name: order.customer_name || "",
      phone: order.phone || "",
      notes: order.notes || "",
      delivery_charge: String(order.delivery_charge ?? 0),
      discount_amount: String(order.discount_amount ?? 0),
      items: Array.isArray(order.items)
        ? order.items.map((it) => ({ ...it }))
        : [],
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    const validItems = editForm.items
      .filter((it) => it.name.trim() && it.quantity > 0)
      .map((it) => ({
        productId: it.productId || "",
        name: it.name.trim(),
        weight: it.weight.trim() || "100g",
        price: Math.max(0, Number(it.price) || 0),
        quantity: Math.max(1, Number(it.quantity) || 1),
      }));
    if (validItems.length === 0) {
      toast.error("Order must have at least one item");
      return;
    }

    const subtotal = validItems.reduce(
      (s, it) => s + it.price * it.quantity,
      0
    );
    const deliveryCharge = Math.max(
      0,
      parseFloat(editForm.delivery_charge || "0") || 0
    );
    const discountAmount = Math.max(
      0,
      parseFloat(editForm.discount_amount || "0") || 0
    );
    const totalAmount = Math.max(0, subtotal + deliveryCharge - discountAmount);
    const totalItems = validItems.reduce((s, it) => s + it.quantity, 0);

    setSavingEdit(true);
    try {
      const res = await fetch(`/api/admin/orders/${editingOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: editForm.customer_name.trim(),
          phone: editForm.phone.trim(),
          notes: editForm.notes.trim(),
          items: validItems,
          subtotal_amount: subtotal,
          delivery_charge: deliveryCharge,
          discount_amount: discountAmount,
          total_items: totalItems,
          total_amount: totalAmount,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update order");
      }
      const updated = await res.json();
      setOrders((prev) =>
        prev.map((o) => (o.id === editingOrder.id ? { ...o, ...updated } : o))
      );
      toast.success("Order updated & stock adjusted!");
      setEditingOrder(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save order changes");
    } finally {
      setSavingEdit(false);
    }
  };

  const loadOrders = useCallback(
    async (opts?: { append?: boolean; cursor?: string | null; silent?: boolean }) => {
      const append = Boolean(opts?.append);
      if (!opts?.silent) {
        if (append) setLoadingMore(true);
        else setLoading(true);
      }

      try {
        const params = new URLSearchParams();
        params.set("status", statusFilter);
        params.set("limit", "15");
        if (search.trim()) params.set("search", search.trim());
        if (append && opts?.cursor) params.set("cursor", opts.cursor);

        const [res, bRes] = await Promise.all([
          fetch(`/api/admin/orders?${params.toString()}`),
          append ? Promise.resolve(null) : fetch("/api/admin/billing/settings"),
        ]);
        const data = await res.json();
        if (data && Array.isArray(data.orders)) {
          setOrders((prev) => (append ? [...prev, ...data.orders] : data.orders));
          setHasMore(Boolean(data.hasMore));
          setNextCursor(data.nextCursor || null);
        }
        if (bRes) {
          const bData = await bRes.json();
          if (bData && !bData.error) setBillingSettings(bData);
        }
      } catch {
        toast.error("Failed to load orders");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [statusFilter, search]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      loadOrders({ append: false });
    }, 220);
    return () => clearTimeout(t);
  }, [loadOrders]);

  useAutoRefresh(() => {
    loadOrders({ append: false, silent: true });
  }, 5000);

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      setOrders((prev) =>
        statusFilter !== "all" && newStatus !== statusFilter
          ? prev.filter((o) => o.id !== orderId)
          : prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      toast.success(`Order marked as ${newStatus}`);
    } catch {
      toast.error("Failed to update order status");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDeleteId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/orders/${pendingDeleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete order");
      setOrders((prev) => prev.filter((o) => o.id !== pendingDeleteId));
      toast.success("Order deleted");
      setDeleteModalOpen(false);
      setPendingDeleteId(null);
    } catch {
      toast.error("Failed to delete order");
    } finally {
      setIsDeleting(false);
    }
  };

  const escHtml = (v: unknown) =>
    String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  const handlePrintInvoice = (order: Order) => {
    const itemsRows = (order.items || [])
      .map(
        (i) => `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #eee;">${escHtml(i.name)} (${escHtml(i.weight)})</td>
          <td style="padding:10px;border-bottom:1px solid #eee;text-align:center;">${Number(i.quantity) || 0}</td>
          <td style="padding:10px;border-bottom:1px solid #eee;text-align:right;">₹${Number(i.price) || 0}</td>
          <td style="padding:10px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">₹${(Number(i.price) || 0) * (Number(i.quantity) || 0)}</td>
        </tr>`
      )
      .join("");

    const addr = order.address
      ? escHtml(`${order.address.street}${order.address.landmark ? ", " + order.address.landmark : ""}, ${order.address.city}, ${order.address.state} - ${order.address.pincode}`)
      : "";

    const html = `
      <html>
        <head>
          <title>Invoice #${escHtml(order.id)}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #111; padding: 32px; max-width: 720px; margin: 0 auto; }
            h1 { margin: 0; font-size: 24px; letter-spacing: 1px; }
            .muted { color: #666; font-size: 12px; }
            .box { border: 1px solid #ddd; padding: 16px; border-radius: 8px; margin-top: 16px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
            th { background: #f5f5f5; padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
            .totals { margin-top: 16px; text-align: right; font-size: 13px; line-height: 1.8; }
            @media print { button { display: none; } }
          </style>
        </head>
        <body>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
              <h1>ORDER INVOICE</h1>
              <p class="muted">Order ID: #${escHtml(order.id)}</p>
              <p class="muted">Date: ${escHtml(new Date(order.created_at).toLocaleString())}</p>
            </div>
            <button onclick="window.print()" style="padding:8px 16px;background:#111;color:#fff;border:none;border-radius:6px;cursor:pointer;">Print</button>
          </div>
          <div class="box">
            <strong>Customer Details</strong><br/>
            <span>${escHtml(order.customer_name)}</span><br/>
            <span>Phone: ${escHtml(order.phone)}</span><br/>
            ${order.email ? `<span>Email: ${escHtml(order.email)}</span><br/>` : ""}
            <span>Address: ${addr}</span>
            ${order.notes ? `<br/><span>Notes: ${escHtml(order.notes)}</span>` : ""}
          </div>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style="text-align:center;">Qty</th>
                <th style="text-align:right;">Price</th>
                <th style="text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>${itemsRows}</tbody>
          </table>
          <div class="totals">
            ${order.subtotal_amount !== undefined ? `<div>Subtotal: ₹${order.subtotal_amount}</div>` : ""}
            ${order.discount_amount ? `<div style="color:#007D48;">Discount (${order.coupon_code || "Coupon"}): -₹${order.discount_amount}</div>` : ""}
            ${order.delivery_charge !== undefined ? `<div>Delivery: ${order.delivery_charge === 0 ? "FREE" : "₹" + order.delivery_charge}</div>` : ""}
            <div style="font-size:18px;font-weight:bold;margin-top:6px;">Total: ₹${order.total_amount}</div>
          </div>
        </body>
      </html>
    `;
    const win = window.open("", "_blank", "width=800,height=900");
    if (win) {
      win.document.write(html);
      win.document.close();
      return;
    }
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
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
    } else {
      iframe.remove();
      toast.error("Please allow popups to print the invoice");
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      order.customer_name?.toLowerCase().includes(q) ||
      order.phone?.toLowerCase().includes(q) ||
      order.id.toLowerCase().includes(q) ||
      order.address?.city?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const handleConfirmAllAndPrint = async () => {
    const targets =
      selectedIds.length > 0
        ? filteredOrders.filter((o) => selectedIds.includes(o.id))
        : filteredOrders;
    if (targets.length === 0) return;

    // Open print window synchronously before async work
    const ok = await openPrintableBulkDeliveryLabels(
      targets.map((o) => ({
        orderId: o.id,
        customerName: o.customer_name,
        phone: o.phone,
        address: o.address,
        items: o.items || [],
        totalAmount: o.total_amount,
        notes: o.notes,
        createdAt: o.created_at,
      })),
      billingSettings
    );
    if (!ok) toast.error("Please allow popups to print labels");

    setBatchWorking(true);
    try {
      await Promise.all(
        targets.map((o) =>
          fetch(`/api/admin/orders/${o.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "confirmed" }),
          })
        )
      );
      toast.success(`Confirmed ${targets.length} order(s) & opened QR labels`);
      setSelectedIds([]);
      await loadOrders({ append: false });
    } catch {
      toast.error("Failed to confirm some orders");
    } finally {
      setBatchWorking(false);
    }
  };

  const handleCourierHandoverManifest = async () => {
    const targets =
      selectedIds.length > 0
        ? filteredOrders.filter((o) => selectedIds.includes(o.id))
        : filteredOrders;
    if (targets.length === 0) return;

    const win = window.open("", "_blank", "width=900,height=900");
    if (win) {
      const rows = targets
        .map(
          (o, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td style="font-family:monospace;font-weight:700;">#${escHtml(o.id)}</td>
            <td>${escHtml(o.customer_name)}</td>
            <td>${escHtml(o.phone)}</td>
            <td>${o.address ? escHtml(`${o.address.city || ""}, ${o.address.pincode || ""}`) : ""}</td>
            <td style="text-align:right;font-weight:700;">₹${Number(o.total_amount || 0).toLocaleString("en-IN")}</td>
          </tr>`
        )
        .join("");

      win.document.open();
      win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>RNRFoods Courier Handover Manifest</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #111; }
    h1 { margin: 0 0 4px; font-size: 20px; }
    .meta { font-size: 12px; color: #555; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #f5f5f5; font-weight: 700; }
    .sig { margin-top: 32px; display: flex; justify-content: space-between; font-size: 12px; }
    .sig-box { border-top: 1px solid #111; width: 220px; padding-top: 6px; text-align: center; }
    @media print { button { display: none; } }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:center;">
    <div>
      <h1>RNRFoods — Courier Handover Manifest</h1>
      <div class="meta">Date: ${new Date().toLocaleString("en-IN")} • Total Boxes: <strong>${targets.length}</strong></div>
    </div>
    <button onclick="window.print()" style="padding:8px 16px;background:#111;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:700;">Print Manifest</button>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Order ID</th>
        <th>Customer</th>
        <th>Phone</th>
        <th>Destination</th>
        <th style="text-align:right;">Value</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="sig">
    <div class="sig-box">Packed / Handed Over By</div>
    <div class="sig-box">Courier Driver Name &amp; Signature</div>
  </div>
</body>
</html>`);
      win.document.close();
    }

    setBatchWorking(true);
    try {
      await Promise.all(
        targets.map((o) =>
          fetch(`/api/admin/orders/${o.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "dispatched" }),
          })
        )
      );
      toast.success(`Handed over ${targets.length} box(es) — marked Dispatched!`);
      setSelectedIds([]);
      await loadOrders({ append: false });
    } catch {
      toast.error("Failed to mark some orders as dispatched");
    } finally {
      setBatchWorking(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
            Customer Orders
          </h1>
          <p className="text-sm text-[#707072]">
            View complete customer contact details, delivery addresses, and ordered items.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {statusFilter === "pending" && filteredOrders.length > 0 && (
            <button
              type="button"
              disabled={batchWorking}
              onClick={handleConfirmAllAndPrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition disabled:opacity-60"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {selectedIds.length > 0
                  ? `Confirm (${selectedIds.length}) & Print Labels`
                  : `Confirm All (${filteredOrders.length}) & Print Labels`}
              </span>
            </button>
          )}
          {statusFilter === "ready_for_dispatch" && filteredOrders.length > 0 && (
            <button
              type="button"
              disabled={batchWorking}
              onClick={handleCourierHandoverManifest}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-700 hover:bg-purple-800 text-white rounded-xl text-xs font-semibold transition disabled:opacity-60"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                {selectedIds.length > 0
                  ? `Handover (${selectedIds.length}) & Print Manifest`
                  : `Courier Handover (${filteredOrders.length}) & Manifest`}
              </span>
            </button>
          )}
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                const chosen = filteredOrders.filter((o) =>
                  selectedIds.includes(o.id)
                );
                const ok = await openPrintableBulkDeliveryLabels(
                  chosen.map((o) => ({
                    orderId: o.id,
                    customerName: o.customer_name,
                    phone: o.phone,
                    address: o.address,
                    items: o.items || [],
                    totalAmount: o.total_amount,
                    notes: o.notes,
                  })),
                  billingSettings
                );
                if (!ok) toast.error("Please allow popups to print labels");
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111111] hover:bg-[#222222] text-white rounded-xl text-xs font-semibold transition"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Print Selected Labels ({selectedIds.length})</span>
            </button>
          )}
          <div className="text-xs font-semibold px-3.5 py-2 bg-white border border-[#EAEAEA] rounded-xl text-[#111111]">
            Total Orders: {orders.length}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#9E9EA0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, city, or order ID..."
            className="w-full pl-10 pr-4 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {filteredOrders.length > 0 && (
            <label className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F5F5] rounded-xl text-xs font-semibold text-[#111111] cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={
                  filteredOrders.length > 0 &&
                  filteredOrders.every((o) => selectedIds.includes(o.id))
                }
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedIds(filteredOrders.map((o) => o.id));
                  } else {
                    setSelectedIds([]);
                  }
                }}
                className="w-3.5 h-3.5 accent-[#111111]"
              />
              Select All
            </label>
          )}
          {["all", ...STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? "bg-[#111111] text-white"
                  : "bg-[#F5F5F5] text-[#4B4B4D] hover:bg-[#EAEAEA]"
              }`}
            >
              {st.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-[#111111]" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center">
          <ShoppingBag className="w-10 h-10 text-[#9E9EA0] mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#111111]">No orders found</p>
          <p className="text-xs text-[#707072] mt-1">
            Orders placed from the storefront checkout page will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-[#EAEAEA] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
            >
              {/* Top Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F0F0F0]">
                <div className="flex items-center gap-3 flex-wrap">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(order.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds((prev) => [...prev, order.id]);
                      } else {
                        setSelectedIds((prev) =>
                          prev.filter((id) => id !== order.id)
                        );
                      }
                    }}
                    className="w-4 h-4 accent-[#111111] cursor-pointer"
                  />
                  <span className="font-mono text-xs font-bold bg-[#F5F5F5] px-2.5 py-1 rounded-lg text-[#111111]">
                    #{order.id.slice(0, 8)}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border capitalize whitespace-nowrap ${
                      STATUS_STYLES[order.status] ||
                      "bg-gray-50 text-gray-700 border-gray-200"
                    }`}
                  >
                    {order.status.replace(/_/g, " ")}
                  </span>
                  <span className="text-xs text-[#707072] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDate(order.created_at)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <select
                    value={order.status}
                    onChange={(e) =>
                      handleStatusChange(order.id, e.target.value)
                    }
                    className="flex-1 sm:flex-initial min-w-[125px] px-3 py-1.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs font-semibold text-[#111111] capitalize focus:outline-none focus:ring-2 focus:ring-[#111111]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await openPrintableDeliveryLabel({
                        orderId: order.id,
                        customerName: order.customer_name,
                        phone: order.phone,
                        address: order.address,
                        items: order.items || [],
                        totalAmount: order.total_amount,
                        notes: order.notes,
                        settings: billingSettings,
                      });
                      if (!ok) toast.error("Please allow popups to print label");
                    }}
                    className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#111111] hover:bg-[#222222] text-white rounded-xl text-xs font-semibold transition"
                    title="Print Delivery Label"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>Delivery Label</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(order)}
                    className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#111111] rounded-xl text-xs font-semibold transition"
                    title="Edit Order Items & Details"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handlePrintInvoice(order)}
                    className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#111111] rounded-xl text-xs font-semibold transition"
                    title="Print Invoice"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Invoice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPendingDeleteId(order.id);
                      setDeleteModalOpen(true);
                    }}
                    className="shrink-0 p-2 text-[#707072] hover:text-[#D30005] hover:bg-red-50 rounded-xl transition ml-auto sm:ml-0"
                    title="Delete order"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Customer Info */}
                <div className="lg:col-span-5 space-y-2.5 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#9E9EA0]">
                    Customer & Delivery Info
                  </p>
                  <Link
                    href={`/customers?search=${encodeURIComponent(order.id)}`}
                    className="inline-block text-sm font-bold text-[#111111] hover:underline"
                    title="View full customer profile & order history"
                  >
                    {order.customer_name} →
                  </Link>
                  <div className="flex items-center gap-2 text-[#4B4B4D]">
                    <Phone className="w-3.5 h-3.5 text-[#707072] shrink-0" />
                    <a
                      href={`tel:${order.phone}`}
                      className="font-semibold text-[#111111] hover:underline"
                    >
                      {order.phone}
                    </a>
                  </div>
                  {order.email && (
                    <div className="flex items-center gap-2 text-[#4B4B4D]">
                      <Mail className="w-3.5 h-3.5 text-[#707072] shrink-0" />
                      <span>{order.email}</span>
                    </div>
                  )}
                  {order.address && (
                    <div className="flex items-start gap-2 text-[#4B4B4D]">
                      <MapPin className="w-3.5 h-3.5 text-[#707072] shrink-0 mt-0.5" />
                      <span>
                        {order.address.street}
                        {order.address.landmark
                          ? `, ${order.address.landmark}`
                          : ""}
                        , {order.address.city}, {order.address.state} -{" "}
                        {order.address.pincode}
                      </span>
                    </div>
                  )}
                  {order.notes && (
                    <div className="flex items-start gap-2 text-[#4B4B4D] bg-[#FAFAFA] p-2.5 rounded-xl border border-[#EFEFEF]">
                      <FileText className="w-3.5 h-3.5 text-[#707072] shrink-0 mt-0.5" />
                      <span>Note: {order.notes}</span>
                    </div>
                  )}
                </div>

                {/* Items Ordered */}
                <div className="lg:col-span-7 bg-[#FAFAFA] rounded-xl p-4 border border-[#F0F0F0]">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#9E9EA0] mb-3">
                    Ordered Items ({order.total_items || order.items?.length || 0})
                  </p>
                  <div className="divide-y divide-[#EAEAEA]">
                    {(order.items || []).map((item, idx) => (
                      <div
                        key={idx}
                        className="py-2 flex items-center justify-between text-xs gap-4"
                      >
                        <div>
                          <span className="font-semibold text-[#111111]">
                            {item.name}
                          </span>{" "}
                          <span className="text-[#707072]">
                            ({item.weight}) × {item.quantity}
                          </span>
                        </div>
                        <span className="font-semibold text-[#111111]">
                          ₹{item.price * item.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-3 mt-2 border-t border-[#E5E5E5] text-sm font-bold text-[#111111]">
                    <span>Order Total</span>
                    <span>₹{order.total_amount}</span>
                  </div>
                  {(order as any).payment_method === "youpi" && (
                    <div className="mt-2.5 pt-2.5 border-t border-[#EAEAEA] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#707072]">
                        Paid via <strong>YOUPI PG</strong>
                        {(order as any).payment_transaction_id
                          ? ` · UTR/Txn: ${(order as any).payment_transaction_id}`
                          : ""}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#007D48] font-bold text-[11px]">
                        ✓ Paid Online
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() =>
                  loadOrders({ append: true, cursor: nextCursor })
                }
                className="px-6 py-2.5 bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] rounded-xl text-xs font-semibold text-[#111111] transition disabled:opacity-60"
              >
                {loadingMore ? "Loading..." : "Load More Orders"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F0F0]">
              <div>
                <h2 className="text-base font-bold text-[#111111]">
                  Edit Order #{String(editingOrder.id).slice(-6).toUpperCase()}
                </h2>
                <p className="text-xs text-[#707072]">
                  Replace, add, or remove items — totals &amp; stock adjust automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1 text-[#707072] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={editForm.customer_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, customer_name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, phone: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
            </div>

            {/* Items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase text-[#707072]">
                  Order Items ({editForm.items.length})
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setEditForm((prev) => ({
                      ...prev,
                      items: [
                        ...prev.items,
                        {
                          productId: "",
                          name: "",
                          weight: "100g",
                          price: 0,
                          quantity: 1,
                        },
                      ],
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#111111] hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {editForm.items.map((item, idx) => {
                  const matchedProd =
                    (item.productId &&
                      catalogProducts.find((p) => p.id === item.productId)) ||
                    catalogProducts.find(
                      (p) =>
                        p.name.trim().toLowerCase() ===
                        item.name.trim().toLowerCase()
                    );
                  const variants = matchedProd?.variants || [];

                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-[#F9F9F9] p-2.5 rounded-xl border border-[#EAEAEA]"
                    >
                      <div className="col-span-12 sm:col-span-5">
                        <input
                          list="orders-edit-products-list"
                          value={item.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            const prod = catalogProducts.find(
                              (p) =>
                                p.name.trim().toLowerCase() ===
                                val.trim().toLowerCase()
                            );
                            const v0 = prod?.variants?.[0];
                            setEditForm((prev) => ({
                              ...prev,
                              items: prev.items.map((it, i) =>
                                i === idx
                                  ? {
                                      ...it,
                                      productId: prod?.id || "",
                                      name: prod?.name || val,
                                      weight: v0?.weight_label || it.weight,
                                      price:
                                        v0?.price !== undefined
                                          ? Number(v0.price)
                                          : it.price,
                                    }
                                  : it
                              ),
                            }));
                          }}
                          placeholder="Product name"
                          className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-3">
                        {variants.length > 0 ? (
                          <select
                            value={item.weight}
                            onChange={(e) => {
                              const w = e.target.value;
                              const v = variants.find(
                                (x) => x.weight_label === w
                              );
                              setEditForm((prev) => ({
                                ...prev,
                                items: prev.items.map((it, i) =>
                                  i === idx
                                    ? {
                                        ...it,
                                        weight: w,
                                        price:
                                          v?.price !== undefined
                                            ? Number(v.price)
                                            : it.price,
                                      }
                                    : it
                                ),
                              }));
                            }}
                            className="w-full px-2 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                          >
                            {variants.map((v, vi) => (
                              <option key={vi} value={v.weight_label}>
                                {v.weight_label} (Stock: {v.stock_quantity ?? 0})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            value={item.weight}
                            onChange={(e) =>
                              setEditForm((prev) => ({
                                ...prev,
                                items: prev.items.map((it, i) =>
                                  i === idx
                                    ? { ...it, weight: e.target.value }
                                    : it
                                ),
                              }))
                            }
                            placeholder="Weight"
                            className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                          />
                        )}
                      </div>

                      <div className="col-span-3 sm:col-span-1">
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              items: prev.items.map((it, i) =>
                                i === idx
                                  ? {
                                      ...it,
                                      quantity: Math.max(
                                        1,
                                        parseInt(e.target.value || "1", 10) || 1
                                      ),
                                    }
                                  : it
                              ),
                            }))
                          }
                          title="Quantity"
                          className="w-full px-2 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs text-center"
                        />
                      </div>

                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          min={0}
                          value={item.price}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              items: prev.items.map((it, i) =>
                                i === idx
                                  ? {
                                      ...it,
                                      price: Math.max(
                                        0,
                                        parseFloat(e.target.value || "0") || 0
                                      ),
                                    }
                                  : it
                              ),
                            }))
                          }
                          title="Unit Price ₹"
                          className="w-full px-2 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                        />
                      </div>

                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setEditForm((prev) => ({
                              ...prev,
                              items:
                                prev.items.length > 1
                                  ? prev.items.filter((_, i) => i !== idx)
                                  : prev.items,
                            }))
                          }
                          className="text-[#707072] hover:text-[#D30005]"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <datalist id="orders-edit-products-list">
                {catalogProducts.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#F0F0F0]">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Delivery Charge (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editForm.delivery_charge}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      delivery_charge: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Discount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editForm.discount_amount}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      discount_amount: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  New Total
                </label>
                <div className="px-3 py-2 bg-[#F5F5F5] rounded-xl text-xs font-bold text-[#111111]">
                  ₹
                  {Math.max(
                    0,
                    editForm.items.reduce(
                      (s, it) => s + it.price * it.quantity,
                      0
                    ) +
                      (parseFloat(editForm.delivery_charge || "0") || 0) -
                      (parseFloat(editForm.discount_amount || "0") || 0)
                  ).toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                Order Notes
              </label>
              <input
                type="text"
                value={editForm.notes}
                onChange={(e) =>
                  setEditForm({ ...editForm, notes: e.target.value })
                }
                placeholder="Customer request / replacement note..."
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#E5E5E5] rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 text-xs font-bold bg-[#111111] text-white rounded-xl disabled:opacity-60"
              >
                {savingEdit ? "Saving..." : "Save Order Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteModalOpen(false);
            setPendingDeleteId(null);
          }
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete Order"
        description="Are you sure you want to permanently delete this order record?"
        isDeleting={isDeleting}
      />
    </div>
  );
}
