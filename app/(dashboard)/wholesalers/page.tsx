"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";
import {
  Store,
  Plus,
  Search,
  Phone,
  MapPin,
  Loader2,
  Trash2,
  IndianRupee,
  CheckCircle2,
  Clock,
  Truck,
  Pencil,
  X,
  MessageCircle,
  AlertTriangle,
  Calendar,
  Layers,
  Printer,
  ScanBarcode,
} from "lucide-react";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import DeleteConfirmModal from "@/components/admin/DeleteConfirmModal";
import PhoneScannerPanel, {
  type ScannedItemEvent,
} from "@/components/admin/PhoneScannerPanel";
import { findProductVariantByBarcode } from "@/lib/barcode";
import {
  DEFAULT_BILLING_SETTINGS,
  openPrintableGstInvoice,
  type BillingSettings,
} from "@/lib/gst";

type Wholesaler = {
  id: string;
  shop_name: string;
  contact_name: string;
  phone: string;
  alt_phone?: string;
  city?: string;
  address?: string;
  gstin?: string;
  order_frequency: "weekly" | "biweekly" | "monthly" | "on_demand";
  notes?: string;
  created_at: string;
};

type OrderItem = {
  product_id?: string;
  variant_index?: number;
  name: string;
  weight: string;
  quantity: number;
  rate: number;
  batch_no?: string;
  expiry_date?: string;
  expiry_cleared?: boolean;
  cleared_reason?: string;
};

type ProductBatch = {
  id: string;
  product_name: string;
  weight?: string;
  batch_no: string;
  mfg_date?: string;
  expiry_date: string;
  notes?: string;
  created_at: string;
};

type PaymentRecord = {
  amount: number;
  mode: string;
  note?: string;
  date: string;
};

type WholesaleOrder = {
  id: string;
  wholesaler_id: string;
  shop_name: string;
  contact_name: string;
  phone: string;
  items: OrderItem[];
  total_amount: number;
  advance_paid: boolean;
  paid_amount: number;
  payment_mode: string;
  payments?: PaymentRecord[];
  delivery_status: "pending" | "packed" | "out_for_delivery" | "delivered";
  order_date: string;
  delivery_date?: string;
  invoice_id?: string;
  invoice_number?: string;
  notes?: string;
  created_at: string;
};

type CatalogProduct = {
  id: string;
  name: string;
  variants?: {
    weight_label: string;
    price: number;
    stock_quantity?: number;
    barcode?: string;
  }[];
};

const DELIVERY_STATUSES = [
  { value: "pending", label: "Pending", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  { value: "packed", label: "Packed", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { value: "out_for_delivery", label: "Out for Delivery", cls: "bg-purple-50 text-purple-700 border-purple-200" },
  { value: "delivered", label: "Delivered", cls: "bg-emerald-50 text-[#007D48] border-emerald-200" },
];

export default function WholesalersPage() {
  const [tab, setTab] = useState<"orders" | "shops" | "batches" | "expiry">("orders");
  const [wholesalers, setWholesalers] = useState<Wholesaler[]>([]);
  const [orders, setOrders] = useState<WholesaleOrder[]>([]);
  const [batches, setBatches] = useState<ProductBatch[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [billingSettings, setBillingSettings] = useState<BillingSettings>(
    DEFAULT_BILLING_SETTINGS
  );
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<"all" | "pending_pay" | "undelivered" | "settled">("all");
  const [expiryWindowDays, setExpiryWindowDays] = useState<60 | 90 | 9999>(60);

  // Batch Form Modal
  const [showBatchForm, setShowBatchForm] = useState(false);
  const [savingBatch, setSavingBatch] = useState(false);
  const [batchForm, setBatchForm] = useState({
    product_name: "",
    weight: "1kg",
    batch_no: "",
    mfg_date: new Date().toISOString().slice(0, 10),
    expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10),
    notes: "",
  });

  // Shop Form Modal
  const [showShopForm, setShowShopForm] = useState(false);
  const [editingShopId, setEditingShopId] = useState<string | null>(null);
  const [savingShop, setSavingShop] = useState(false);
  const [shopForm, setShopForm] = useState({
    shop_name: "",
    contact_name: "",
    phone: "",
    alt_phone: "",
    city: "",
    address: "",
    gstin: "",
    order_frequency: "weekly" as Wholesaler["order_frequency"],
    notes: "",
  });

  // Order Form Modal
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderForm, setOrderForm] = useState({
    wholesaler_id: "",
    order_date: new Date().toISOString().slice(0, 10),
    delivery_date: "",
    delivery_status: "pending" as WholesaleOrder["delivery_status"],
    advance_paid: false,
    paid_amount: "0",
    payment_mode: "Cash",
    notes: "",
  });
  const [orderLines, setOrderLines] = useState<
    {
      product_id?: string;
      variant_index?: number;
      name: string;
      weight: string;
      quantity: string;
      rate: string;
      batch_no: string;
      expiry_date: string;
    }[]
  >([
    {
      name: "",
      weight: "",
      quantity: "1",
      rate: "",
      batch_no: "",
      expiry_date: "",
    },
  ]);
  const [barcodeInput, setBarcodeInput] = useState("");

  const addProductVariantToOrder = useCallback(
    (
      product: CatalogProduct,
      variantIdx: number,
      qtyToAdd = 1,
      batchOverride?: { batchNo?: string; expiryDate?: string }
    ) => {
      const variant = product.variants?.[variantIdx] || product.variants?.[0];
      const weight = variant?.weight_label || "1kg";
      const rate = variant?.price !== undefined ? String(variant.price) : "";
      const matchedBatch = batches.find(
        (b) =>
          b.product_name.trim().toLowerCase() ===
          product.name.trim().toLowerCase()
      );
      const batchNo = batchOverride?.batchNo || matchedBatch?.batch_no || "";
      const expiryDate =
        batchOverride?.expiryDate || matchedBatch?.expiry_date || "";

      setOrderLines((prev) => {
        const existingIdx = prev.findIndex(
          (line) =>
            (line.product_id && line.product_id === product.id && line.variant_index === variantIdx) ||
            (line.name.trim().toLowerCase() === product.name.trim().toLowerCase() &&
              line.weight.trim().toLowerCase() === weight.trim().toLowerCase())
        );

        if (existingIdx !== -1) {
          return prev.map((line, i) =>
            i === existingIdx
              ? {
                  ...line,
                  product_id: product.id,
                  variant_index: variantIdx,
                  batch_no: batchOverride?.batchNo || line.batch_no,
                  expiry_date: batchOverride?.expiryDate || line.expiry_date,
                  quantity: String(
                    (parseInt(line.quantity || "1", 10) || 1) + qtyToAdd
                  ),
                }
              : line
          );
        }

        const newLine = {
          product_id: product.id,
          variant_index: variantIdx,
          name: product.name,
          weight,
          quantity: String(qtyToAdd),
          rate,
          batch_no: batchNo,
          expiry_date: expiryDate,
        };

        if (prev.length === 1 && !prev[0].name.trim()) {
          return [newLine];
        }
        return [...prev, newLine];
      });
    },
    [batches]
  );

  const handleWholesaleBarcodeScan = useCallback(
    (ev: ScannedItemEvent) => {
      const matchedProd =
        catalogProducts.find((p) => p.id === ev.product_id) ||
        catalogProducts.find(
          (p) =>
            p.name.trim().toLowerCase() ===
            String(ev.product_name || "").trim().toLowerCase()
        );
      if (matchedProd) {
        addProductVariantToOrder(
          matchedProd,
          typeof ev.variant_index === "number" ? ev.variant_index : 0,
          ev.quantity || 1,
          { batchNo: ev.batch_no, expiryDate: ev.expiry_date }
        );
        toast.success(
          `Added ${matchedProd.name} (${ev.weight_label}) ×${ev.quantity || 1}${ev.batch_no ? ` · Batch ${ev.batch_no}` : ""}`
        );
        return;
      }
      // Fallback if catalog wasn't matched
      const found = findProductVariantByBarcode(catalogProducts as any, ev.code);
      if (found) {
        addProductVariantToOrder(
          found.product as CatalogProduct,
          found.variantIndex,
          ev.quantity || 1,
          { batchNo: found.batchNo || ev.batch_no, expiryDate: found.expiryDate || ev.expiry_date }
        );
        toast.success(
          `Added ${found.product.name} (${found.variant.weight_label})`
        );
      } else {
        toast.error(`Product not found for barcode: ${ev.code}`);
      }
    },
    [catalogProducts, addProductVariantToOrder]
  );

  const handleManualBarcodeLookup = () => {
    const code = barcodeInput.trim();
    if (!code) return;
    const found = findProductVariantByBarcode(catalogProducts as any, code);
    if (!found) {
      toast.error(`No product found for barcode: ${code}`);
      return;
    }
    addProductVariantToOrder(
      found.product as CatalogProduct,
      found.variantIndex,
      1,
      { batchNo: found.batchNo, expiryDate: found.expiryDate }
    );
    setBarcodeInput("");
    toast.success(`Added ${found.product.name} (${found.variant.weight_label})`);
  };

  // Record Payment Modal
  const [payModalOrder, setPayModalOrder] = useState<WholesaleOrder | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMode, setPayMode] = useState("Cash");
  const [payNote, setPayNote] = useState("");
  const [savingPayment, setSavingPayment] = useState(false);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "shop" | "order";
    id: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [wRes, oRes, bRes, pRes, sRes] = await Promise.all([
        fetch("/api/admin/wholesalers"),
        fetch("/api/admin/wholesale-orders"),
        fetch("/api/admin/batches"),
        fetch("/api/admin/products"),
        fetch("/api/admin/billing/settings"),
      ]);
      const [wData, oData, bData, pData, sData] = await Promise.all([
        wRes.json().catch(() => []),
        oRes.json().catch(() => []),
        bRes.json().catch(() => []),
        pRes.json().catch(() => []),
        sRes.json().catch(() => null),
      ]);
      if (Array.isArray(wData)) setWholesalers(wData);
      if (Array.isArray(oData)) setOrders(oData);
      if (Array.isArray(bData)) setBatches(bData);
      if (Array.isArray(pData)) setCatalogProducts(pData);
      if (sData && !sData.error) setBillingSettings(sData);
    } catch {
      if (!silent) toast.error("Failed to load wholesaler records");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useAutoRefresh(() => {
    loadAll(true);
  }, 8000);

  const orderTotals = useMemo(() => {
    const totalBilled = orders.reduce((s, o) => s + (Number(o.total_amount) || 0), 0);
    const totalPaid = orders.reduce((s, o) => s + (Number(o.paid_amount) || 0), 0);
    return {
      totalBilled,
      totalPaid,
      totalPending: Math.max(0, totalBilled - totalPaid),
    };
  }, [orders]);

  const shopStatsMap = useMemo(() => {
    const map = new Map<
      string,
      { count: number; billed: number; paid: number; pending: number }
    >();
    for (const o of orders) {
      const cur = map.get(o.wholesaler_id) || {
        count: 0,
        billed: 0,
        paid: 0,
        pending: 0,
      };
      const billed = Number(o.total_amount) || 0;
      const paid = Number(o.paid_amount) || 0;
      cur.count += 1;
      cur.billed += billed;
      cur.paid += paid;
      cur.pending += Math.max(0, billed - paid);
      map.set(o.wholesaler_id, cur);
    }
    return map;
  }, [orders]);

  const draftOrderTotal = useMemo(() => {
    return orderLines.reduce((sum, l) => {
      const q = parseFloat(l.quantity || "0") || 0;
      const r = parseFloat(l.rate || "0") || 0;
      return sum + q * r;
    }, 0);
  }, [orderLines]);

  const handleSaveShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopForm.shop_name.trim() || !shopForm.phone.trim()) {
      toast.error("Shop name and phone are required");
      return;
    }
    setSavingShop(true);
    try {
      const url = editingShopId
        ? `/api/admin/wholesalers/${editingShopId}`
        : "/api/admin/wholesalers";
      const method = editingShopId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(shopForm),
      });
      if (!res.ok) throw new Error("Failed to save wholesaler");
      toast.success(editingShopId ? "Wholesaler updated" : "Wholesaler added");
      setShowShopForm(false);
      setEditingShopId(null);
      setShopForm({
        shop_name: "",
        contact_name: "",
        phone: "",
        alt_phone: "",
        city: "",
        address: "",
        gstin: "",
        order_frequency: "weekly",
        notes: "",
      });
      await loadAll(true);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save");
    } finally {
      setSavingShop(false);
    }
  };

  const generateWholesaleInvoice = useCallback(
    async (order: WholesaleOrder) => {
      const shop = wholesalers.find((w) => w.id === order.wholesaler_id);
      const total = Number(order.total_amount) || 0;
      const paid = Number(order.paid_amount) || 0;
      const paymentStatus =
        paid >= total && total > 0 ? "paid" : paid > 0 ? "partial" : "unpaid";

      const invRes = await fetch("/api/admin/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "wholesale",
          order_id: order.id,
          invoice_date: order.order_date || new Date().toISOString().slice(0, 10),
          customer_name: order.shop_name,
          customer_phone: order.phone,
          customer_gstin: shop?.gstin || "",
          customer_state: billingSettings.state || "Karnataka",
          customer_address: {
            street: shop?.address || "",
            city: shop?.city || "",
            state: billingSettings.state || "Karnataka",
            pincode: "",
          },
          items: (order.items || []).map((it) => ({
            name: it.batch_no ? `${it.name} [${it.batch_no}]` : it.name,
            weight: it.weight,
            quantity: it.quantity,
            rate: it.rate,
            hsn: billingSettings.default_hsn || "0910",
            gst_rate: billingSettings.default_gst_rate ?? 5,
          })),
          payment_status: paymentStatus,
          payment_mode: order.payment_mode || "Cash",
          tax_inclusive: billingSettings.tax_inclusive !== false,
          notes: order.notes || `Wholesale Order for ${order.shop_name}`,
        }),
      });
      const createdInv = await invRes.json();
      if (!invRes.ok) throw new Error(createdInv?.error || "Invoice failed");

      await fetch(`/api/admin/wholesale-orders/${order.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoice_id: createdInv.id,
          invoice_number: createdInv.invoice_number,
        }),
      });

      return createdInv;
    },
    [wholesalers, billingSettings]
  );

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const shop = wholesalers.find((w) => w.id === orderForm.wholesaler_id);
    if (!shop) {
      toast.error("Please select a wholesaler shop");
      return;
    }
    const validLines: OrderItem[] = orderLines
      .filter((l) => l.name.trim() && (parseFloat(l.rate || "0") || 0) >= 0)
      .map((l) => ({
        product_id: l.product_id,
        variant_index: l.variant_index,
        name: l.name.trim(),
        weight: l.weight.trim() || "1kg",
        quantity: Math.max(1, parseInt(l.quantity || "1", 10) || 1),
        rate: parseFloat(l.rate || "0") || 0,
        batch_no: l.batch_no.trim() || undefined,
        expiry_date: l.expiry_date.trim() || undefined,
      }));
    if (validLines.length === 0) {
      toast.error("Add at least one product");
      return;
    }

    const totalAmount = validLines.reduce((s, l) => s + l.quantity * l.rate, 0);
    const paidAmount = Math.min(
      totalAmount,
      Math.max(0, parseFloat(orderForm.paid_amount || "0") || 0)
    );

    const payments: PaymentRecord[] =
      paidAmount > 0
        ? [
            {
              amount: paidAmount,
              mode: orderForm.payment_mode,
              note: orderForm.advance_paid ? "Advance payment" : "Initial payment",
              date: new Date().toISOString(),
            },
          ]
        : [];

    setSavingOrder(true);
    try {
      const res = await fetch("/api/admin/wholesale-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wholesaler_id: shop.id,
          shop_name: shop.shop_name,
          contact_name: shop.contact_name,
          phone: shop.phone,
          items: validLines,
          total_amount: totalAmount,
          advance_paid: orderForm.advance_paid || paidAmount > 0,
          paid_amount: paidAmount,
          payment_mode: orderForm.payment_mode,
          payments,
          delivery_status: orderForm.delivery_status,
          order_date: orderForm.order_date,
          delivery_date: orderForm.delivery_date || null,
          notes: orderForm.notes,
        }),
      });
      if (!res.ok) throw new Error("Failed to save wholesale order");
      const createdOrder: WholesaleOrder = await res.json();
      if (orderForm.delivery_status === "packed") {
        try {
          const inv = await generateWholesaleInvoice(createdOrder);
          toast.success(
            `Order added & Invoice ${inv.invoice_number} auto-generated!`
          );
        } catch {
          toast.success(`Order added for ${shop.shop_name}`);
        }
      } else {
        toast.success(`Order added for ${shop.shop_name}`);
      }
      setShowOrderForm(false);
      setOrderLines([
        {
          name: "",
          weight: "",
          quantity: "1",
          rate: "",
          batch_no: "",
          expiry_date: "",
        },
      ]);
      setOrderForm({
        wholesaler_id: "",
        order_date: new Date().toISOString().slice(0, 10),
        delivery_date: "",
        delivery_status: "pending",
        advance_paid: false,
        paid_amount: "0",
        payment_mode: "Cash",
        notes: "",
      });
      await loadAll(true);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save order");
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDeliveryStatusChange = async (
    orderId: string,
    nextStatus: WholesaleOrder["delivery_status"]
  ) => {
    try {
      const res = await fetch(`/api/admin/wholesale-orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ delivery_status: nextStatus }),
      });
      if (!res.ok) throw new Error();

      const targetOrder = orders.find((o) => o.id === orderId);
      if (nextStatus === "packed" && targetOrder && !targetOrder.invoice_id) {
        try {
          const inv = await generateWholesaleInvoice(targetOrder);
          setOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? {
                    ...o,
                    delivery_status: nextStatus,
                    invoice_id: inv.id,
                    invoice_number: inv.invoice_number,
                  }
                : o
            )
          );
          toast.success(`Marked Packed & Auto-Generated Invoice ${inv.invoice_number}!`);
          return;
        } catch {
          // fallback toast below
        }
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, delivery_status: nextStatus } : o
        )
      );
      toast.success("Delivery status updated");
    } catch {
      toast.error("Failed to update delivery status");
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalOrder) return;
    const amt = parseFloat(payAmount || "0");
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid payment amount");
      return;
    }

    const nextPaid = Math.min(
      payModalOrder.total_amount,
      (Number(payModalOrder.paid_amount) || 0) + amt
    );
    const nextPayments: PaymentRecord[] = [
      ...(Array.isArray(payModalOrder.payments) ? payModalOrder.payments : []),
      {
        amount: amt,
        mode: payMode,
        note: payNote.trim() || "Balance payment",
        date: new Date().toISOString(),
      },
    ];

    setSavingPayment(true);
    try {
      const res = await fetch(`/api/admin/wholesale-orders/${payModalOrder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paid_amount: nextPaid,
          payment_mode: payMode,
          payments: nextPayments,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Recorded ₹${amt.toLocaleString("en-IN")} payment`);
      setPayModalOrder(null);
      setPayAmount("");
      setPayNote("");
      await loadAll(true);
    } catch {
      toast.error("Failed to record payment");
    } finally {
      setSavingPayment(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const url =
        deleteTarget.type === "shop"
          ? `/api/admin/wholesalers/${deleteTarget.id}`
          : `/api/admin/wholesale-orders/${deleteTarget.id}`;
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok) throw new Error();
      toast.success(deleteTarget.type === "shop" ? "Wholesaler deleted" : "Order deleted");
      setDeleteTarget(null);
      await loadAll(true);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setIsDeleting(false);
    }
  };

  const expiryAlerts = useMemo(() => {
    const todayMs = new Date().setHours(0, 0, 0, 0);
    const list: {
      orderId: string;
      itemIndex: number;
      wholesalerId: string;
      shopName: string;
      contactName: string;
      phone: string;
      productName: string;
      weight: string;
      quantity: number;
      batchNo: string;
      expiryDate: string;
      daysLeft: number;
    }[] = [];

    for (const o of orders) {
      (o.items || []).forEach((it, idx) => {
        if (it.expiry_cleared || !it.expiry_date) return;
        const expMs = new Date(it.expiry_date).setHours(0, 0, 0, 0);
        if (Number.isNaN(expMs)) return;
        const daysLeft = Math.ceil((expMs - todayMs) / (1000 * 60 * 60 * 24));
        list.push({
          orderId: o.id,
          itemIndex: idx,
          wholesalerId: o.wholesaler_id,
          shopName: o.shop_name,
          contactName: o.contact_name,
          phone: o.phone,
          productName: it.name,
          weight: it.weight,
          quantity: it.quantity,
          batchNo: it.batch_no || "N/A",
          expiryDate: it.expiry_date,
          daysLeft,
        });
      });
    }

    list.sort((a, b) => a.daysLeft - b.daysLeft);
    return list;
  }, [orders]);

  const urgentExpiryCount = useMemo(
    () => expiryAlerts.filter((a) => a.daysLeft <= 60).length,
    [expiryAlerts]
  );

  const handleClearExpiryAlert = async (orderId: string, itemIndex: number) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    const nextItems = (order.items || []).map((it, idx) =>
      idx === itemIndex
        ? { ...it, expiry_cleared: true, cleared_reason: "Marked sold out / cleared" }
        : it
    );
    try {
      const res = await fetch(`/api/admin/wholesale-orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: nextItems }),
      });
      if (!res.ok) throw new Error();
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, items: nextItems } : o))
      );
      toast.success("Old batch alert cleared");
    } catch {
      toast.error("Failed to clear alert");
    }
  };

  const handleSaveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchForm.product_name.trim() || !batchForm.batch_no.trim() || !batchForm.expiry_date) {
      toast.error("Product name, batch number, and expiry date are required");
      return;
    }
    setSavingBatch(true);
    try {
      const res = await fetch("/api/admin/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(batchForm),
      });
      if (!res.ok) throw new Error();
      toast.success(`Batch ${batchForm.batch_no} saved`);
      setShowBatchForm(false);
      setBatchForm({
        product_name: "",
        weight: "1kg",
        batch_no: "",
        mfg_date: new Date().toISOString().slice(0, 10),
        expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10),
        notes: "",
      });
      await loadAll(true);
    } catch {
      toast.error("Failed to save batch");
    } finally {
      setSavingBatch(false);
    }
  };

  const handleDeleteBatch = async (batchId: string) => {
    try {
      const res = await fetch(`/api/admin/batches/${batchId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setBatches((prev) => prev.filter((b) => b.id !== batchId));
      toast.success("Batch deleted");
    } catch {
      toast.error("Failed to delete batch");
    }
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const pending = Math.max(
        0,
        (Number(o.total_amount) || 0) - (Number(o.paid_amount) || 0)
      );
      if (orderFilter === "pending_pay" && pending <= 0) return false;
      if (orderFilter === "undelivered" && o.delivery_status === "delivered")
        return false;
      if (
        orderFilter === "settled" &&
        (pending > 0 || o.delivery_status !== "delivered")
      )
        return false;

      if (!q) return true;
      const itemsText = (o.items || []).map((i) => i.name).join(" ");
      return `${o.shop_name} ${o.contact_name} ${o.phone} ${itemsText}`
        .toLowerCase()
        .includes(q);
    });
  }, [orders, orderFilter, search]);

  const filteredShops = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return wholesalers;
    return wholesalers.filter((w) =>
      `${w.shop_name} ${w.contact_name} ${w.phone} ${w.city || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [wholesalers, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
            Wholesalers &amp; B2B Supplies
          </h1>
          <p className="text-sm text-[#707072] mt-0.5">
            Track regular shop orders (phone/direct), delivery status, advances, and pending balances.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowBatchForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#F5F5F5] border border-[#E5E5E5] text-[#111111] text-xs font-semibold rounded-xl shadow-sm"
          >
            <Layers className="w-4 h-4" /> + New Batch
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingShopId(null);
              setShowShopForm(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#F5F5F5] border border-[#E5E5E5] text-[#111111] text-xs font-semibold rounded-xl shadow-sm"
          >
            <Store className="w-4 h-4" /> Add Wholesaler Shop
          </button>
          <button
            type="button"
            onClick={() => {
              if (wholesalers.length === 0) {
                toast.error("Add a wholesaler shop first");
                setShowShopForm(true);
                return;
              }
              setOrderForm((f) => ({
                ...f,
                wholesaler_id: f.wholesaler_id || wholesalers[0].id,
              }));
              setShowOrderForm(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl shadow-sm"
          >
            <Plus className="w-4 h-4" /> New Wholesale Order
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-[#707072]">
            Regular Shops
          </p>
          <p className="text-2xl font-bold text-[#111111] mt-1">
            {wholesalers.length}
          </p>
        </div>
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-[#707072]">
            Total Supplied
          </p>
          <p className="text-2xl font-bold text-[#111111] mt-1">
            ₹{orderTotals.totalBilled.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-[#007D48]">
            Total Paid / Advances
          </p>
          <p className="text-2xl font-bold text-[#007D48] mt-1">
            ₹{orderTotals.totalPaid.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-[#D30005]">
            Total Pending Balance
          </p>
          <p className="text-2xl font-bold text-[#D30005] mt-1">
            ₹{orderTotals.totalPending.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          <button
            type="button"
            onClick={() => setTab("orders")}
            className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === "orders"
                ? "bg-[#111111] text-white"
                : "bg-[#F5F5F5] text-[#4B4B4D]"
            }`}
          >
            Wholesale Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("shops")}
            className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === "shops"
                ? "bg-[#111111] text-white"
                : "bg-[#F5F5F5] text-[#4B4B4D]"
            }`}
          >
            Wholesaler Shops ({wholesalers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("batches")}
            className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === "batches"
                ? "bg-[#111111] text-white"
                : "bg-[#F5F5F5] text-[#4B4B4D]"
            }`}
          >
            Batches ({batches.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("expiry")}
            className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === "expiry"
                ? "bg-[#111111] text-white"
                : urgentExpiryCount > 0
                ? "bg-red-50 text-[#D30005] border border-red-200"
                : "bg-[#F5F5F5] text-[#4B4B4D]"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Expiry Alerts ({urgentExpiryCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
          {tab === "orders" && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1 w-full sm:w-auto">
              {[
                { key: "all", label: "All" },
                { key: "pending_pay", label: "Pending Balance" },
                { key: "undelivered", label: "Undelivered" },
                { key: "settled", label: "Settled" },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setOrderFilter(f.key as any)}
                  className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    orderFilter === f.key
                      ? "bg-[#111111] text-white"
                      : "bg-[#F5F5F5] text-[#4B4B4D] hover:bg-[#EAEAEA]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#9E9EA0] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search shop, phone, product..."
              className="w-full pl-9 pr-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#111111]"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-20 bg-white rounded-2xl border border-[#EAEAEA]">
          <Loader2 className="w-7 h-7 animate-spin text-[#111111]" />
        </div>
      ) : tab === "orders" ? (
        filteredOrders.length === 0 ? (
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center">
            <Store className="w-10 h-10 text-[#9E9EA0] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#111111]">
              No wholesale orders found
            </p>
            <p className="text-xs text-[#707072] mt-1">
              Click &quot;New Wholesale Order&quot; when a regular shop calls to order.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((o) => {
              const total = Number(o.total_amount) || 0;
              const paid = Number(o.paid_amount) || 0;
              const pending = Math.max(0, total - paid);
              const statusStyle =
                DELIVERY_STATUSES.find((s) => s.value === o.delivery_status)?.cls ||
                "bg-gray-50 text-gray-700 border-gray-200";
              const cleanPhone = String(o.phone || "").replace(/\D/g, "");

              return (
                <div
                  key={o.id}
                  className="bg-white border border-[#EAEAEA] rounded-2xl p-5 shadow-sm space-y-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#F0F0F0]">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-bold text-[#111111]">
                          {o.shop_name}
                        </span>
                        {o.advance_paid && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            Advance Paid
                          </span>
                        )}
                        <span className="text-xs text-[#707072]">
                          Order Date: {o.order_date}
                          {o.delivery_date ? ` • Delivery: ${o.delivery_date}` : ""}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[#4B4B4D] mt-1">
                        <span>{o.contact_name}</span>
                        <a
                          href={`tel:${o.phone}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#111111] hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" /> {o.phone}
                        </a>
                        {cleanPhone && (
                          <a
                            href={`https://wa.me/91${cleanPhone.slice(-10)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <select
                        value={o.delivery_status}
                        onChange={(e) =>
                          handleDeliveryStatusChange(
                            o.id,
                            e.target.value as WholesaleOrder["delivery_status"]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${statusStyle}`}
                      >
                        {DELIVERY_STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>

                      {o.invoice_id && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const r = await fetch(`/api/admin/billing/${o.invoice_id}`);
                              const inv = await r.json();
                              if (r.ok && inv) {
                                openPrintableGstInvoice(inv, billingSettings);
                              } else {
                                toast.error("Invoice not found");
                              }
                            } catch {
                              toast.error("Failed to open invoice");
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#111111] text-xs font-bold"
                        >
                          <Printer className="w-3.5 h-3.5" /> {o.invoice_number || "Invoice"}
                        </button>
                      )}

                      {pending > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setPayModalOrder(o);
                            setPayAmount(String(pending));
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#111111] hover:bg-[#222222] text-white text-xs font-bold"
                        >
                          <IndianRupee className="w-3.5 h-3.5" /> Record Payment
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ type: "order", id: o.id })}
                        className="p-2 rounded-xl text-[#707072] hover:text-[#D30005] hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Items & Payment Summary */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-7 space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#707072]">
                        Ordered Products
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(o.items || []).map((it, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1.5 rounded-xl bg-[#F9F9F9] border border-[#EAEAEA] text-xs font-semibold text-[#111111]"
                          >
                            {it.name} ({it.weight}) × {it.quantity} — ₹
                            {(it.quantity * it.rate).toLocaleString("en-IN")}
                            {(it.batch_no || it.expiry_date) && (
                              <span className="ml-1.5 text-[10px] font-mono text-[#707072]">
                                [{it.batch_no ? `Batch: ${it.batch_no}` : ""}
                                {it.batch_no && it.expiry_date ? " • " : ""}
                                {it.expiry_date ? `Exp: ${it.expiry_date}` : ""}
                                {it.expiry_cleared ? " • Superseded ✓" : ""}]
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                      {o.notes && (
                        <p className="text-xs text-[#4B4B4D] bg-[#F9F9F9] px-3 py-2 rounded-xl mt-2">
                          <strong>Note:</strong> {o.notes}
                        </p>
                      )}
                    </div>

                    <div className="lg:col-span-5 bg-[#F9F9F9] border border-[#EAEAEA] rounded-xl p-3.5 grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-[10px] font-bold uppercase text-[#707072]">
                          Total
                        </p>
                        <p className="text-sm font-bold text-[#111111] mt-0.5">
                          ₹{total.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-[#007D48]">
                          Paid ({o.payment_mode})
                        </p>
                        <p className="text-sm font-bold text-[#007D48] mt-0.5">
                          ₹{paid.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase text-[#707072]">
                          Pending
                        </p>
                        <p
                          className={`text-sm font-bold mt-0.5 ${
                            pending > 0 ? "text-[#D30005]" : "text-[#007D48]"
                          }`}
                        >
                          {pending > 0
                            ? `₹${pending.toLocaleString("en-IN")}`
                            : "Settled ✓"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === "batches" ? (
        batches.length === 0 ? (
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center space-y-3">
            <Layers className="w-10 h-10 text-[#9E9EA0] mx-auto" />
            <p className="text-sm font-bold text-[#111111]">No batches added yet</p>
            <p className="text-xs text-[#707072]">
              Create a batch number &amp; expiry date whenever you pack or receive a new masala lot.
            </p>
            <button
              type="button"
              onClick={() => setShowBatchForm(true)}
              className="px-4 py-2 bg-[#111111] text-white text-xs font-bold rounded-xl"
            >
              + Create First Batch
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {batches.map((b) => {
              const daysLeft = Math.ceil(
                (new Date(b.expiry_date).setHours(0, 0, 0, 0) -
                  new Date().setHours(0, 0, 0, 0)) /
                  (1000 * 60 * 60 * 24)
              );
              return (
                <div
                  key={b.id}
                  className="bg-white border border-[#EAEAEA] rounded-2xl p-4 shadow-sm space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#111111] text-white">
                        {b.batch_no}
                      </span>
                      <h3 className="text-sm font-bold text-[#111111] mt-1.5">
                        {b.product_name}{" "}
                        {b.weight && (
                          <span className="text-xs font-normal text-[#707072]">
                            ({b.weight})
                          </span>
                        )}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteBatch(b.id)}
                      className="p-1.5 text-[#707072] hover:text-[#D30005] rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-[#4B4B4D] space-y-0.5">
                    {b.mfg_date && <p>Mfg: {b.mfg_date}</p>}
                    <p className="font-semibold">
                      Expiry: {b.expiry_date}{" "}
                      <span
                        className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          daysLeft <= 0
                            ? "bg-red-100 text-[#D30005]"
                            : daysLeft <= 60
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {daysLeft <= 0 ? "EXPIRED" : `${daysLeft}d left`}
                      </span>
                    </p>
                    {b.notes && <p className="text-[#707072]">{b.notes}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : tab === "expiry" ? (
        <div className="space-y-4">
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#111111]">
                Wholesaler Batch Expiry Call List
              </h2>
              <p className="text-xs text-[#707072]">
                Auto-clears automatically when a wholesaler re-orders a newer batch of the same masala.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {[
                { days: 60 as const, label: "≤ 60 Days" },
                { days: 90 as const, label: "≤ 90 Days" },
                { days: 9999 as const, label: "All Active" },
              ].map((w) => (
                <button
                  key={w.days}
                  type="button"
                  onClick={() => setExpiryWindowDays(w.days)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    expiryWindowDays === w.days
                      ? "bg-[#111111] text-white"
                      : "bg-[#F5F5F5] text-[#4B4B4D]"
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          {expiryAlerts.filter((a) => a.daysLeft <= expiryWindowDays).length === 0 ? (
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-bold text-[#111111]">
                No batches expiring in this window!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {expiryAlerts
                .filter((a) => a.daysLeft <= expiryWindowDays)
                .map((a) => {
                  const cleanPhone = String(a.phone || "").replace(/\D/g, "");
                  const waText = encodeURIComponent(
                    `Hello ${a.contactName || a.shopName}, this is RNRFoods. Your batch ${a.batchNo} of ${a.productName} (${a.weight}) expires on ${a.expiryDate}. Let us know if you need a replacement or fresh stock!`
                  );
                  return (
                    <div
                      key={`${a.orderId}-${a.itemIndex}`}
                      className={`bg-white border rounded-2xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                        a.daysLeft <= 30 ? "border-red-300" : "border-[#EAEAEA]"
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#111111]">
                            {a.shopName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              a.daysLeft <= 0
                                ? "bg-red-100 text-[#D30005]"
                                : a.daysLeft <= 60
                                ? "bg-amber-100 text-amber-800"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            {a.daysLeft <= 0
                              ? `EXPIRED (${Math.abs(a.daysLeft)}d ago)`
                              : `${a.daysLeft} days left`}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#111111]">
                          {a.productName} ({a.weight}) × {a.quantity} •{" "}
                          <span className="font-mono">Batch: {a.batchNo}</span> • Exp:{" "}
                          <strong>{a.expiryDate}</strong>
                        </p>
                        <div className="flex items-center gap-3 text-xs text-[#4B4B4D]">
                          <span>{a.contactName}</span>
                          <a
                            href={`tel:${a.phone}`}
                            className="inline-flex items-center gap-1 font-semibold text-[#111111] hover:underline"
                          >
                            <Phone className="w-3.5 h-3.5" /> {a.phone}
                          </a>
                          {cleanPhone && (
                            <a
                              href={`https://wa.me/91${cleanPhone.slice(-10)}?text=${waText}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                            >
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Offer
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleClearExpiryAlert(a.orderId, a.itemIndex)
                          }
                          className="px-3 py-2 rounded-xl bg-[#F5F5F5] hover:bg-[#EAEAEA] text-xs font-bold text-[#111111]"
                        >
                          Mark Sold Out / Clear
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOrderForm((f) => ({
                              ...f,
                              wholesaler_id: a.wholesalerId,
                            }));
                            setOrderLines([
                              {
                                name: a.productName,
                                weight: a.weight,
                                quantity: String(a.quantity),
                                rate: "",
                                batch_no: "",
                                expiry_date: "",
                              },
                            ]);
                            setShowOrderForm(true);
                          }}
                          className="px-3 py-2 rounded-xl bg-[#111111] hover:bg-[#222222] text-white text-xs font-bold"
                        >
                          + Supply New Batch
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      ) : tab === "shops" && filteredShops.length === 0 ? (
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center">
          <Store className="w-10 h-10 text-[#9E9EA0] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#111111]">No wholesaler shops yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredShops.map((w) => {
            const st = shopStatsMap.get(w.id) || {
              count: 0,
              billed: 0,
              paid: 0,
              pending: 0,
            };
            const cleanPhone = String(w.phone || "").replace(/\D/g, "");
            return (
              <div
                key={w.id}
                className="bg-white border border-[#EAEAEA] rounded-2xl p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-[#111111]">
                        {w.shop_name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-[#F5F5F5] text-[10px] font-bold uppercase text-[#4B4B4D]">
                        {(w.order_frequency || "on_demand").replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-xs text-[#4B4B4D] mt-0.5">
                      Contact: <strong>{w.contact_name}</strong>
                    </p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#707072] mt-1">
                      <a
                        href={`tel:${w.phone}`}
                        className="inline-flex items-center gap-1 text-[#111111] font-semibold"
                      >
                        <Phone className="w-3.5 h-3.5" /> {w.phone}
                      </a>
                      {cleanPhone && (
                        <a
                          href={`https://wa.me/91${cleanPhone.slice(-10)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-700 font-semibold"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                        </a>
                      )}
                      {w.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {w.city}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingShopId(w.id);
                        setShopForm({
                          shop_name: w.shop_name,
                          contact_name: w.contact_name,
                          phone: w.phone,
                          alt_phone: w.alt_phone || "",
                          city: w.city || "",
                          address: w.address || "",
                          gstin: w.gstin || "",
                          order_frequency: w.order_frequency,
                          notes: w.notes || "",
                        });
                        setShowShopForm(true);
                      }}
                      className="p-2 rounded-lg text-[#707072] hover:text-[#111111] hover:bg-[#F5F5F5]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: "shop", id: w.id })}
                      className="p-2 rounded-lg text-[#707072] hover:text-[#D30005] hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {w.address && (
                  <p className="text-xs text-[#707072]">{w.address}</p>
                )}

                <div className="grid grid-cols-3 gap-2 bg-[#F9F9F9] rounded-xl p-3 text-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-[#707072]">
                      Orders
                    </p>
                    <p className="text-sm font-bold text-[#111111]">{st.count}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-[#007D48]">
                      Paid
                    </p>
                    <p className="text-sm font-bold text-[#007D48]">
                      ₹{st.paid.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-[#707072]">
                      Pending
                    </p>
                    <p
                      className={`text-sm font-bold ${
                        st.pending > 0 ? "text-[#D30005]" : "text-[#007D48]"
                      }`}
                    >
                      ₹{st.pending.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOrderForm((f) => ({ ...f, wholesaler_id: w.id }));
                    setShowOrderForm(true);
                  }}
                  className="w-full py-2 rounded-xl bg-[#111111] hover:bg-[#222222] text-white text-xs font-bold"
                >
                  + Add Order for {w.shop_name}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Add/Edit Wholesaler Shop */}
      {showShopForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveShop}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F0F0]">
              <h2 className="text-base font-bold text-[#111111]">
                {editingShopId ? "Edit Wholesaler Shop" : "Add Wholesaler Shop"}
              </h2>
              <button
                type="button"
                onClick={() => setShowShopForm(false)}
                className="p-1 text-[#707072] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Shop Name *
                </label>
                <input
                  required
                  value={shopForm.shop_name}
                  onChange={(e) =>
                    setShopForm({ ...shopForm, shop_name: e.target.value })
                  }
                  placeholder="e.g. Laxmi Kirana Store"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Owner / Contact Name *
                </label>
                <input
                  required
                  value={shopForm.contact_name}
                  onChange={(e) =>
                    setShopForm({ ...shopForm, contact_name: e.target.value })
                  }
                  placeholder="e.g. Rajesh Gupta"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Phone Number *
                </label>
                <input
                  required
                  value={shopForm.phone}
                  onChange={(e) =>
                    setShopForm({ ...shopForm, phone: e.target.value })
                  }
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Order Frequency
                </label>
                <select
                  value={shopForm.order_frequency}
                  onChange={(e) =>
                    setShopForm({
                      ...shopForm,
                      order_frequency: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                >
                  <option value="weekly">Weekly</option>
                  <option value="biweekly">Bi-Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="on_demand">On Demand</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  City / Area
                </label>
                <input
                  value={shopForm.city}
                  onChange={(e) =>
                    setShopForm({ ...shopForm, city: e.target.value })
                  }
                  placeholder="e.g. Nashik / Malegaon"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  GSTIN (Optional)
                </label>
                <input
                  value={shopForm.gstin}
                  onChange={(e) =>
                    setShopForm({ ...shopForm, gstin: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm uppercase font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                Full Shop Address
              </label>
              <input
                value={shopForm.address}
                onChange={(e) =>
                  setShopForm({ ...shopForm, address: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                Notes
              </label>
              <input
                value={shopForm.notes}
                onChange={(e) =>
                  setShopForm({ ...shopForm, notes: e.target.value })
                }
                placeholder="Payment terms, preferred delivery day..."
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowShopForm(false)}
                className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingShop}
                className="px-5 py-2 rounded-xl bg-[#111111] text-white text-xs font-bold"
              >
                {savingShop ? "Saving..." : "Save Shop"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: New Wholesale Order */}
      {showOrderForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveOrder}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl my-8"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F0F0]">
              <h2 className="text-base font-bold text-[#111111]">
                New Wholesale Order
              </h2>
              <button
                type="button"
                onClick={() => setShowOrderForm(false)}
                className="p-1 text-[#707072] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Wholesaler Shop *
                </label>
                <select
                  required
                  value={orderForm.wholesaler_id}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, wholesaler_id: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                >
                  <option value="">-- Select Shop --</option>
                  {wholesalers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.shop_name} ({w.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Delivery Status
                </label>
                <select
                  value={orderForm.delivery_status}
                  onChange={(e) =>
                    setOrderForm({
                      ...orderForm,
                      delivery_status: e.target.value as any,
                    })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                >
                  {DELIVERY_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Barcode Scanner (Phone + USB/Manual) */}
            <div className="space-y-2">
              <PhoneScannerPanel
                mode="billing"
                onScanItem={handleWholesaleBarcodeScan}
              />
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <ScanBarcode className="w-3.5 h-3.5 text-[#707072] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleManualBarcodeLookup();
                      }
                    }}
                    placeholder="Scan or enter product barcode & press Enter..."
                    className="w-full pl-8 pr-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleManualBarcodeLookup}
                  className="px-3.5 py-2 bg-[#111111] text-white text-xs font-bold rounded-xl whitespace-nowrap"
                >
                  Add by Barcode
                </button>
              </div>
            </div>

            {/* Ordered Items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase text-[#707072]">
                  Products Ordered (Linked to Stock &amp; Weights)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setOrderLines((prev) => [
                      ...prev,
                      {
                        name: "",
                        weight: "",
                        quantity: "1",
                        rate: "",
                        batch_no: "",
                        expiry_date: "",
                      },
                    ])
                  }
                  className="text-xs font-bold text-[#111111] hover:underline"
                >
                  + Add Product
                </button>
              </div>

              {orderLines.map((l, idx) => {
                const matchedProd =
                  (l.product_id &&
                    catalogProducts.find((p) => p.id === l.product_id)) ||
                  catalogProducts.find(
                    (p) =>
                      p.name.trim().toLowerCase() ===
                      l.name.trim().toLowerCase()
                  );
                const variants = matchedProd?.variants || [];
                const activeVariant =
                  typeof l.variant_index === "number" &&
                  variants[l.variant_index]
                    ? variants[l.variant_index]
                    : variants.find(
                        (v) =>
                          v.weight_label.trim().toLowerCase() ===
                          l.weight.trim().toLowerCase()
                      );
                const liveStock = activeVariant?.stock_quantity;
                const qtyNum = parseInt(l.quantity || "1", 10) || 1;

                return (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center bg-[#F9F9F9] p-2.5 rounded-xl border border-[#EAEAEA]"
                >
                  <div className="col-span-12 sm:col-span-5">
                    <input
                      list="rnr-catalog-datalist"
                      value={l.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matched = catalogProducts.find(
                          (p) =>
                            p.name.trim().toLowerCase() ===
                            val.trim().toLowerCase()
                        );
                        const firstVar = matched?.variants?.[0];
                        const matchedBatch = matched
                          ? batches.find(
                              (b) =>
                                b.product_name.trim().toLowerCase() ===
                                matched.name.trim().toLowerCase()
                            )
                          : undefined;
                        setOrderLines((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? {
                                  ...x,
                                  product_id: matched?.id,
                                  variant_index: matched && firstVar ? 0 : undefined,
                                  name: matched?.name || val,
                                  weight: firstVar?.weight_label || x.weight,
                                  rate:
                                    firstVar?.price !== undefined
                                      ? String(firstVar.price)
                                      : x.rate,
                                  batch_no: x.batch_no || matchedBatch?.batch_no || "",
                                  expiry_date:
                                    x.expiry_date || matchedBatch?.expiry_date || "",
                                }
                              : x
                          )
                        );
                      }}
                      placeholder="Select or type product name"
                      className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    {variants.length > 0 ? (
                      <select
                        value={
                          typeof l.variant_index === "number"
                            ? String(l.variant_index)
                            : String(
                                Math.max(
                                  0,
                                  variants.findIndex(
                                    (v) =>
                                      v.weight_label.trim().toLowerCase() ===
                                      l.weight.trim().toLowerCase()
                                  )
                                )
                              )
                        }
                        onChange={(e) => {
                          const vIdx = parseInt(e.target.value, 10);
                          const v = variants[vIdx];
                          if (!v) return;
                          setOrderLines((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    product_id: matchedProd?.id,
                                    variant_index: vIdx,
                                    weight: v.weight_label,
                                    rate: String(v.price ?? x.rate),
                                  }
                                : x
                            )
                          );
                        }}
                        className="w-full px-2 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                      >
                        {variants.map((v, vIdx) => (
                          <option key={vIdx} value={vIdx}>
                            {v.weight_label} (Stock: {v.stock_quantity ?? 0})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        value={l.weight}
                        onChange={(e) =>
                          setOrderLines((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, weight: e.target.value } : x
                            )
                          )
                        }
                        placeholder="Weight"
                        className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                      />
                    )}
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <input
                      type="number"
                      min={1}
                      value={l.quantity}
                      onChange={(e) =>
                        setOrderLines((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, quantity: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Qty"
                      className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <input
                      type="number"
                      min={0}
                      value={l.rate}
                      onChange={(e) =>
                        setOrderLines((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, rate: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Rate ₹"
                      className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setOrderLines((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                        )
                      }
                      className="text-[#707072] hover:text-[#D30005]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {/* Batch & Expiry Row */}
                  <div className="col-span-12 grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1.5 border-t border-[#EAEAEA]">
                    <select
                      value=""
                      onChange={(e) => {
                        const b = batches.find((x) => x.id === e.target.value);
                        if (!b) return;
                        setOrderLines((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? {
                                  ...x,
                                  batch_no: b.batch_no,
                                  expiry_date: b.expiry_date,
                                }
                              : x
                          )
                        );
                      }}
                      className="px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                    >
                      <option value="">-- Pick Saved Batch --</option>
                      {batches
                        .filter(
                          (b) =>
                            !l.name.trim() ||
                            b.product_name
                              .toLowerCase()
                              .includes(l.name.trim().toLowerCase())
                        )
                        .map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.batch_no} ({b.product_name} • Exp: {b.expiry_date})
                          </option>
                        ))}
                    </select>
                    <input
                      value={l.batch_no}
                      onChange={(e) =>
                        setOrderLines((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, batch_no: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Batch No (e.g. CM-NOV26)"
                      className="px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs font-mono"
                    />
                    <input
                      type="date"
                      value={l.expiry_date}
                      onChange={(e) =>
                        setOrderLines((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, expiry_date: e.target.value } : x
                          )
                        )
                      }
                      title="Batch Expiry Date"
                      className="px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                    />
                  </div>
                  {typeof liveStock === "number" && (
                    <div className="col-span-12 flex items-center justify-between text-[11px] px-1">
                      <span
                        className={
                          qtyNum > liveStock
                            ? "text-[#D30005] font-semibold"
                            : "text-[#007D48] font-medium"
                        }
                      >
                        Available Stock ({activeVariant?.weight_label}): {liveStock}
                        {qtyNum > liveStock ? " — Exceeds current stock!" : ""}
                      </span>
                      <span className="text-[#707072]">
                        Stock auto-deducts when saved
                      </span>
                    </div>
                  )}
                </div>
                );
              })}
              <datalist id="rnr-catalog-datalist">
                {catalogProducts.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>

            {/* Payment & Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#F0F0F0]">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Order Date
                </label>
                <input
                  type="date"
                  value={orderForm.order_date}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, order_date: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Paid / Advance Amount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={orderForm.paid_amount}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, paid_amount: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Payment Mode
                </label>
                <select
                  value={orderForm.payment_mode}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, payment_mode: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F9F9F9] px-4 py-3 rounded-xl">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={orderForm.advance_paid}
                  onChange={(e) =>
                    setOrderForm({ ...orderForm, advance_paid: e.target.checked })
                  }
                  className="w-4 h-4 accent-[#111111]"
                />
                Advance Paid
              </label>
              <div className="text-xs font-bold">
                Total: ₹{draftOrderTotal.toLocaleString("en-IN")} • Pending: ₹
                {Math.max(
                  0,
                  draftOrderTotal - (parseFloat(orderForm.paid_amount || "0") || 0)
                ).toLocaleString("en-IN")}
              </div>
            </div>

            <input
              value={orderForm.notes}
              onChange={(e) =>
                setOrderForm({ ...orderForm, notes: e.target.value })
              }
              placeholder="Order notes / delivery remarks..."
              className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowOrderForm(false)}
                className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingOrder}
                className="px-5 py-2 rounded-xl bg-[#111111] text-white text-xs font-bold"
              >
                {savingOrder ? "Saving..." : "Save Wholesale Order"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Record Payment */}
      {payModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleRecordPayment}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h2 className="text-base font-bold text-[#111111]">
              Record Payment — {payModalOrder.shop_name}
            </h2>
            <p className="text-xs text-[#707072]">
              Pending Balance: ₹
              {Math.max(
                0,
                payModalOrder.total_amount - payModalOrder.paid_amount
              ).toLocaleString("en-IN")}
            </p>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                Amount Received (₹)
              </label>
              <input
                type="number"
                required
                min={1}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                Payment Mode
              </label>
              <select
                value={payMode}
                onChange={(e) => setPayMode(e.target.value)}
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
            <input
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="Note (optional)"
              className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayModalOrder(null)}
                className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingPayment}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                {savingPayment ? "Saving..." : "Confirm Payment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: New Product Batch */}
      {showBatchForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveBatch}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F0F0]">
              <h2 className="text-base font-bold text-[#111111]">
                Create Product Batch &amp; Expiry
              </h2>
              <button
                type="button"
                onClick={() => setShowBatchForm(false)}
                className="p-1 text-[#707072] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                Masala / Product Name *
              </label>
              <input
                required
                list="rnr-batch-products"
                value={batchForm.product_name}
                onChange={(e) =>
                  setBatchForm({ ...batchForm, product_name: e.target.value })
                }
                placeholder="e.g. Chat Masala"
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
              <datalist id="rnr-batch-products">
                {catalogProducts.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Batch Number *
                </label>
                <input
                  required
                  value={batchForm.batch_no}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, batch_no: e.target.value })
                  }
                  placeholder="e.g. CM-NOV26"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Pack / Weight
                </label>
                <input
                  value={batchForm.weight}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, weight: e.target.value })
                  }
                  placeholder="1kg"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Mfg Date
                </label>
                <input
                  type="date"
                  value={batchForm.mfg_date}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, mfg_date: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Expiry Date *
                </label>
                <input
                  type="date"
                  required
                  value={batchForm.expiry_date}
                  onChange={(e) =>
                    setBatchForm({ ...batchForm, expiry_date: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#707072] font-semibold">
                Quick Expiry:
              </span>
              {[1, 2].map((yrs) => (
                <button
                  key={yrs}
                  type="button"
                  onClick={() => {
                    const base = new Date(batchForm.mfg_date || Date.now());
                    base.setFullYear(base.getFullYear() + yrs);
                    setBatchForm({
                      ...batchForm,
                      expiry_date: base.toISOString().slice(0, 10),
                    });
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[11px] font-bold"
                >
                  +{yrs} Year{yrs > 1 ? "s" : ""}
                </button>
              ))}
            </div>

            <input
              value={batchForm.notes}
              onChange={(e) =>
                setBatchForm({ ...batchForm, notes: e.target.value })
              }
              placeholder="Batch notes (optional)"
              className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBatchForm(false)}
                className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingBatch}
                className="px-5 py-2 rounded-xl bg-[#111111] text-white text-xs font-bold"
              >
                {savingBatch ? "Saving..." : "Save Batch"}
              </button>
            </div>
          </form>
        </div>
      )}

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
        title={
          deleteTarget?.type === "shop"
            ? "Delete Wholesaler Shop"
            : "Delete Wholesale Order"
        }
        description="Are you sure you want to delete this record? This action cannot be undone."
      />
    </div>
  );
}
