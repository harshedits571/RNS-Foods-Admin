"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import {
  Receipt,
  Plus,
  Printer,
  Tag,
  Trash2,
  Pencil,
  Loader2,
  Search,
  Download,
  Settings,
  Save,
  CheckCircle2,
  Clock,
  IndianRupee,
  X,
} from "lucide-react";
import {
  DEFAULT_BILLING_SETTINGS,
  computeGstInvoiceTotals,
  openPrintableGstInvoice,
  openPrintableBulkGstInvoices,
  openPrintableDeliveryLabel,
  type BillingSettings,
} from "@/lib/gst";
import { formatDate } from "@/lib/utils";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import DeleteConfirmModal from "@/components/admin/DeleteConfirmModal";
import PhoneScannerPanel, {
  type ScannedItemEvent,
} from "@/components/admin/PhoneScannerPanel";
import { findProductVariantByBarcode } from "@/lib/barcode";

type InvoiceLineForm = {
  product_id?: string;
  name: string;
  weight: string;
  hsn: string;
  quantity: string;
  rate: string;
  gst_rate: string;
};

type CatalogProduct = {
  id: string;
  name: string;
  slug?: string;
  variants?: { weight_label: string; price: number; barcode?: string }[];
};

export default function BillingPage() {
  const [tab, setTab] = useState<"invoices" | "create" | "settings">("invoices");
  const [invoices, setInvoices] = useState<any[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [settings, setSettings] = useState<BillingSettings>(
    DEFAULT_BILLING_SETTINGS
  );
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");

  // Manual Create / Edit Invoice state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [invForm, setInvForm] = useState({
    invoice_number: "",
    invoice_date: new Date().toISOString().slice(0, 10),
    due_date: "",
    po_number: "",
    waybill_no: "",
    vehicle_no: "",
    shipping_method: "",
    payment_mode: "UPI / Cash",
    reverse_charge: false,
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    customer_gstin: "",
    customer_state: "Maharashtra",
    street: "",
    city: "",
    pincode: "",
    payment_status: "unpaid",
    tax_inclusive: true,
    discount_amount: "0",
    delivery_charge: "0",
    notes: "",
    remarks: "",
    terms: DEFAULT_BILLING_SETTINGS.terms,
  });
  const [lines, setLines] = useState<InvoiceLineForm[]>([
    { product_id: "", name: "", weight: "250g", hsn: "0910", quantity: "1", rate: "", gst_rate: "5" },
  ]);

  const [savingSettings, setSavingSettings] = useState(false);
  const qtyInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [res, pRes] = await Promise.all([
        fetch("/api/admin/billing"),
        fetch("/api/admin/products"),
      ]);
      const data = await res.json();
      if (data && Array.isArray(data.invoices)) setInvoices(data.invoices);
      if (!silent && data && data.settings) setSettings(data.settings);
      const pData = await pRes.json();
      if (Array.isArray(pData)) setCatalogProducts(pData);
    } catch {
      if (!silent) toast.error("Failed to load billing data");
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

  const addScannedLineItem = useCallback(
    (item: {
      product_id: string;
      product_name: string;
      weight_label: string;
      price: number;
      quantity: number;
    }) => {
      let focusIdx = 0;
      setLines((prev) => {
        const existingIdx = prev.findIndex(
          (l) =>
            l.product_id === item.product_id &&
            l.weight === item.weight_label &&
            l.name === item.product_name
        );
        if (existingIdx >= 0) {
          focusIdx = existingIdx;
          return prev.map((l, i) =>
            i === existingIdx
              ? {
                  ...l,
                  quantity: String(
                    (parseInt(l.quantity || "0", 10) || 0) + item.quantity
                  ),
                }
              : l
          );
        }

        const newRow: InvoiceLineForm = {
          product_id: item.product_id,
          name: item.product_name,
          weight: item.weight_label,
          hsn: settings.default_hsn || "0910",
          quantity: String(item.quantity),
          rate: String(item.price),
          gst_rate: String(settings.default_gst_rate ?? 5),
        };

        if (prev.length === 1 && !prev[0].name.trim() && !prev[0].rate.trim()) {
          focusIdx = 0;
          return [newRow];
        }
        focusIdx = prev.length;
        return [...prev, newRow];
      });
      setTimeout(() => {
        const el = qtyInputRefs.current[focusIdx];
        if (el) {
          el.focus();
          el.select();
        }
      }, 60);
      toast.success(`Scanned: ${item.product_name} (${item.weight_label})`);
    },
    [settings.default_gst_rate, settings.default_hsn]
  );

  const handleScannedBillingItem = useCallback(
    (item: ScannedItemEvent) => {
      addScannedLineItem(item);
    },
    [addScannedLineItem]
  );

  const handleDirectBarcode = useCallback(
    (code: string) => {
      const match = findProductVariantByBarcode(catalogProducts, code);
      if (!match) {
        toast.error(`No product found for barcode: ${code}`);
        return;
      }
      addScannedLineItem({
        product_id: match.product.id,
        product_name: match.product.name,
        weight_label: match.variant.weight_label,
        price: Number(match.variant.price) || 0,
        quantity: 1,
      });
    },
    [catalogProducts, addScannedLineItem]
  );

  const resetForm = () => {
    setEditingId(null);
    setInvForm({
      invoice_number: "",
      invoice_date: new Date().toISOString().slice(0, 10),
      due_date: "",
      po_number: "",
      waybill_no: "",
      vehicle_no: "",
      shipping_method: "",
      payment_mode: "UPI / Cash",
      reverse_charge: false,
      customer_name: "",
      customer_phone: "",
      customer_email: "",
      customer_gstin: "",
      customer_state: settings.state || "Maharashtra",
      street: "",
      city: "",
      pincode: "",
      payment_status: "unpaid",
      tax_inclusive: settings.tax_inclusive !== false,
      discount_amount: "0",
      delivery_charge: "0",
      notes: "",
      remarks: "",
      terms: settings.terms || DEFAULT_BILLING_SETTINGS.terms,
    });
    setLines([
      {
        product_id: "",
        name: "",
        weight: "250g",
        hsn: settings.default_hsn || "0910",
        quantity: "1",
        rate: "",
        gst_rate: String(settings.default_gst_rate ?? 5),
      },
    ]);
  };

  const openEditInvoice = (inv: any) => {
    setEditingId(inv.id);
    const addr =
      typeof inv.customer_address === "object" && inv.customer_address
        ? inv.customer_address
        : {};
    setInvForm({
      invoice_number: inv.invoice_number || inv.id,
      invoice_date: inv.invoice_date || String(inv.created_at || "").slice(0, 10),
      due_date: inv.due_date || "",
      po_number: inv.po_number || "",
      waybill_no: inv.waybill_no || "",
      vehicle_no: inv.vehicle_no || "",
      shipping_method: inv.shipping_method || "",
      payment_mode: inv.payment_mode || "UPI / Cash",
      reverse_charge: Boolean(inv.reverse_charge),
      customer_name: inv.customer_name || "",
      customer_phone: inv.customer_phone || "",
      customer_email: inv.customer_email || "",
      customer_gstin: inv.customer_gstin || "",
      customer_state: inv.customer_state || settings.state || "Maharashtra",
      street: addr.street || (typeof inv.customer_address === "string" ? inv.customer_address : ""),
      city: addr.city || "",
      pincode: addr.pincode || "",
      payment_status: inv.payment_status || "unpaid",
      tax_inclusive: inv.tax_inclusive !== false,
      discount_amount: String(inv.discount_amount ?? 0),
      delivery_charge: String(inv.delivery_charge ?? 0),
      notes: inv.notes || "",
      remarks: inv.remarks || "",
      terms: inv.terms || settings.terms || DEFAULT_BILLING_SETTINGS.terms,
    });
    setLines(
      (inv.items || []).map((i: any) => ({
        product_id: "",
        name: i.name || "",
        weight: i.weight || "",
        hsn: i.hsn || settings.default_hsn || "0910",
        quantity: String(i.quantity ?? 1),
        rate: String(i.rate ?? 0),
        gst_rate: String(i.gst_rate ?? settings.default_gst_rate ?? 5),
      }))
    );
    setTab("create");
  };

  const livePreview = computeGstInvoiceTotals({
    items: lines.map((l) => ({
      name: l.name || "Item",
      weight: l.weight,
      hsn: l.hsn,
      quantity: Number(l.quantity) || 1,
      rate: Number(l.rate) || 0,
      gst_rate: Number(l.gst_rate) || 0,
    })),
    customerState: invForm.customer_state,
    companyState: settings.state,
    taxInclusive: invForm.tax_inclusive,
    defaultHsn: settings.default_hsn,
    defaultGstRate: settings.default_gst_rate,
    discountAmount: Number(invForm.discount_amount) || 0,
    deliveryCharge: Number(invForm.delivery_charge) || 0,
  });

  const handleSaveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = lines.filter((l) => l.name.trim() && Number(l.rate) >= 0);
    if (validLines.length === 0) {
      toast.error("Add at least one item");
      return;
    }

    setSavingInvoice(true);
    try {
      const payload = {
        invoice_number: invForm.invoice_number.trim() || undefined,
        invoice_date: invForm.invoice_date,
        due_date: invForm.due_date || null,
        po_number: invForm.po_number,
        waybill_no: invForm.waybill_no,
        vehicle_no: invForm.vehicle_no,
        shipping_method: invForm.shipping_method,
        payment_mode: invForm.payment_mode,
        reverse_charge: invForm.reverse_charge,
        customer_name: invForm.customer_name,
        customer_phone: invForm.customer_phone,
        customer_email: invForm.customer_email,
        customer_gstin: invForm.customer_gstin,
        customer_state: invForm.customer_state,
        customer_address: {
          street: invForm.street,
          city: invForm.city,
          state: invForm.customer_state,
          pincode: invForm.pincode,
        },
        payment_status: invForm.payment_status,
        tax_inclusive: invForm.tax_inclusive,
        discount_amount: Number(invForm.discount_amount) || 0,
        delivery_charge: Number(invForm.delivery_charge) || 0,
        notes: invForm.notes,
        remarks: invForm.remarks,
        terms: invForm.terms,
        items: validLines.map((l) => ({
          name: l.name.trim(),
          weight: l.weight.trim(),
          hsn: l.hsn.trim() || settings.default_hsn,
          quantity: Math.max(1, Number(l.quantity) || 1),
          rate: Number(l.rate) || 0,
          gst_rate: Number(l.gst_rate) || 0,
        })),
      };

      const res = await fetch(
        editingId ? `/api/admin/billing/${editingId}` : "/api/admin/billing",
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save invoice");

      toast.success(editingId ? "Invoice updated!" : `Invoice ${data.invoice_number} created!`);
      await loadAll();
      resetForm();
      setTab("invoices");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save invoice");
    } finally {
      setSavingInvoice(false);
    }
  };

  const togglePaymentStatus = async (inv: any) => {
    const next = inv.payment_status === "paid" ? "unpaid" : "paid";
    try {
      const res = await fetch(`/api/admin/billing/${inv.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payment_status: next }),
      });
      if (!res.ok) throw new Error();
      setInvoices((prev) =>
        prev.map((i) => (i.id === inv.id ? { ...i, payment_status: next } : i))
      );
      toast.success(`Invoice marked as ${next}`);
    } catch {
      toast.error("Failed to update payment status");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDeleteId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/billing/${pendingDeleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setInvoices((prev) => prev.filter((i) => i.id !== pendingDeleteId));
      toast.success("Invoice deleted");
      setDeleteModalOpen(false);
      setPendingDeleteId(null);
    } catch {
      toast.error("Failed to delete invoice");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/billing/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
      toast.success("GST & Company billing settings saved!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      "Invoice No",
      "Order Ref",
      "Date",
      "Customer Name",
      "Phone",
      "Customer GSTIN",
      "State",
      "Taxable Value",
      "CGST",
      "SGST",
      "IGST",
      "Total Tax",
      "Grand Total",
      "Payment Status",
      "Source",
    ];
    const rows = filtered.map((inv) => [
      inv.invoice_number || inv.id,
      inv.order_id || "",
      new Date(inv.created_at).toLocaleDateString("en-IN"),
      inv.customer_name || "",
      inv.customer_phone || "",
      inv.customer_gstin || "",
      inv.customer_state || "",
      inv.taxable_total ?? 0,
      inv.cgst_total ?? 0,
      inv.sgst_total ?? 0,
      inv.igst_total ?? 0,
      inv.tax_total ?? 0,
      inv.grand_total ?? 0,
      inv.payment_status || "unpaid",
      inv.source || "auto",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gst-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = invoices.filter((inv) => {
    const matchesPay =
      paymentFilter === "all" || inv.payment_status === paymentFilter;
    const matchesSrc = sourceFilter === "all" || inv.source === sourceFilter;
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      String(inv.invoice_number || inv.id).toLowerCase().includes(q) ||
      String(inv.order_id || "").toLowerCase().includes(q) ||
      String(inv.customer_name || "").toLowerCase().includes(q) ||
      String(inv.customer_phone || "").toLowerCase().includes(q) ||
      String(inv.customer_gstin || "").toLowerCase().includes(q);
    return matchesPay && matchesSrc && matchesQ;
  });

  const totalBilled = invoices.reduce((s, i) => s + (Number(i.grand_total) || 0), 0);
  const totalGst = invoices.reduce((s, i) => s + (Number(i.tax_total) || 0), 0);
  const paidTotal = invoices
    .filter((i) => i.payment_status === "paid")
    .reduce((s, i) => s + (Number(i.grand_total) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
            Invoices & GST Billing
          </h1>
          <p className="text-sm text-[#707072]">
            Auto-generated GST bills for every order, manual invoice builder, and printable delivery labels.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("invoices")}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
              tab === "invoices"
                ? "bg-[#111111] text-white"
                : "bg-white border border-[#E5E5E5] text-[#4B4B4D]"
            }`}
          >
            All Bills ({invoices.length})
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setTab("create");
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
              tab === "create"
                ? "bg-[#111111] text-white"
                : "bg-white border border-[#E5E5E5] text-[#4B4B4D]"
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{editingId ? "Edit Bill" : "Create Manual Bill"}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("settings")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
              tab === "settings"
                ? "bg-[#111111] text-white"
                : "bg-white border border-[#E5E5E5] text-[#4B4B4D]"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>GST Settings</span>
          </button>
        </div>
      </div>

      {/* TAB 1: ALL INVOICES */}
      {tab === "invoices" && (
        <div className="space-y-6">
          {/* Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#707072]">
                Total Billed
              </p>
              <p className="text-2xl font-bold text-[#111111] mt-1 flex items-center gap-1">
                <IndianRupee className="w-5 h-5" />
                {totalBilled.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#707072]">
                Total GST (CGST + SGST + IGST)
              </p>
              <p className="text-2xl font-bold text-[#111111] mt-1 flex items-center gap-1">
                <IndianRupee className="w-5 h-5" />
                {totalGst.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#707072]">
                Collected (Paid)
              </p>
              <p className="text-2xl font-bold text-[#007D48] mt-1 flex items-center gap-1">
                <IndianRupee className="w-5 h-5" />
                {paidTotal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-[#9E9EA0] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search invoice #, order #, customer, phone, GSTIN..."
                className="w-full pl-10 pr-4 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {["all", "paid", "unpaid"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPaymentFilter(st)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize ${
                    paymentFilter === st
                      ? "bg-[#111111] text-white"
                      : "bg-[#F5F5F5] text-[#4B4B4D]"
                  }`}
                >
                  {st}
                </button>
              ))}
              {[
                { key: "all", label: "All Categories" },
                { key: "auto", label: "Online Orders" },
                { key: "wholesale", label: "B2B / Wholesalers" },
                { key: "manual", label: "Manual Orders" },
              ].map((src) => (
                <button
                  key={src.key}
                  type="button"
                  onClick={() => setSourceFilter(src.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    sourceFilter === src.key
                      ? "bg-[#111111] text-white"
                      : "bg-[#F5F5F5] text-[#4B4B4D]"
                  }`}
                >
                  {src.label}
                </button>
              ))}
              {filtered.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const ok = openPrintableBulkGstInvoices(filtered, settings);
                    if (!ok) toast.error("Please allow popups to download PDF");
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#111111] hover:bg-[#222222] text-white rounded-xl text-xs font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>All ({filtered.length}) in 1 PDF</span>
                </button>
              )}
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] rounded-xl text-xs font-semibold text-[#111111]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Invoices List */}
          {loading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-[#111111]" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center">
              <Receipt className="w-10 h-10 text-[#9E9EA0] mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#111111]">
                No GST invoices yet
              </p>
              <p className="text-xs text-[#707072] mt-1">
                New storefront orders automatically generate a GST bill here, or you can create one manually.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((inv) => (
                <div
                  key={inv.id}
                  className="bg-white border border-[#EAEAEA] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-xs font-bold bg-[#F5F5F5] px-2.5 py-1 rounded-lg text-[#111111]">
                        {inv.invoice_number || inv.id}
                      </span>
                      {inv.order_id && (
                        <span className="text-[11px] font-semibold text-[#4B4B4D] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                          Order #{inv.order_id}
                        </span>
                      )}
                      <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#F5F5F5] text-[#707072]">
                        {inv.source || "auto"}
                      </span>
                      <button
                        type="button"
                        onClick={() => togglePaymentStatus(inv)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          inv.payment_status === "paid"
                            ? "bg-emerald-50 text-[#007D48] border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {inv.payment_status === "paid" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        <span className="capitalize">
                          {inv.payment_status || "unpaid"}
                        </span>
                      </button>
                    </div>

                    <div className="text-sm font-bold text-[#111111]">
                      {inv.customer_name}{" "}
                      <span className="text-xs font-normal text-[#707072]">
                        • {inv.customer_phone} • {formatDate(inv.created_at)}
                      </span>
                    </div>

                    <div className="text-xs text-[#707072] flex flex-wrap gap-x-4 gap-y-1">
                      <span>Taxable: ₹{Number(inv.taxable_total || 0).toFixed(2)}</span>
                      <span>
                        GST: ₹{Number(inv.tax_total || 0).toFixed(2)} (
                        {inv.is_inter_state ? "IGST" : "CGST+SGST"})
                      </span>
                      <span className="font-bold text-[#111111]">
                        Grand Total: ₹{Number(inv.grand_total || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const ok = openPrintableGstInvoice(inv, settings);
                        if (!ok) toast.error("Please allow popups to print invoice");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#111111] hover:bg-[#222222] text-white rounded-xl text-xs font-semibold transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>GST Invoice</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ok = openPrintableDeliveryLabel({
                          orderId: inv.order_id || inv.invoice_number || inv.id,
                          customerName: inv.customer_name,
                          phone: inv.customer_phone,
                          address: inv.customer_address,
                          items: inv.items || [],
                          totalAmount: inv.grand_total,
                          paymentStatus: inv.payment_status,
                          notes: inv.notes,
                          settings,
                        });
                        if (!ok) toast.error("Please allow popups to print label");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F5F5F5] hover:bg-[#EAEAEA] text-[#111111] rounded-xl text-xs font-semibold transition"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      <span>Delivery Label</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditInvoice(inv)}
                      className="p-2 text-[#707072] hover:text-[#111111] hover:bg-[#F5F5F5] rounded-xl transition"
                      title="Edit Bill"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingDeleteId(inv.id);
                        setDeleteModalOpen(true);
                      }}
                      className="p-2 text-[#707072] hover:text-[#D30005] hover:bg-red-50 rounded-xl transition"
                      title="Delete Bill"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CREATE / EDIT MANUAL BILL */}
      {tab === "create" && (
        <form onSubmit={handleSaveInvoice} className="space-y-6 max-w-5xl">
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F0F0]">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
                {editingId ? `Editing Invoice ${invForm.invoice_number}` : "New Manual GST Bill"}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setTab("invoices");
                  }}
                  className="text-xs text-[#707072] hover:text-[#111111] flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Invoice Number (Optional)
                </label>
                <input
                  type="text"
                  disabled={Boolean(editingId)}
                  value={invForm.invoice_number}
                  onChange={(e) =>
                    setInvForm({ ...invForm, invoice_number: e.target.value })
                  }
                  placeholder="Auto (BILL-00001)"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={invForm.customer_name}
                  onChange={(e) =>
                    setInvForm({ ...invForm, customer_name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={invForm.customer_phone}
                  onChange={(e) =>
                    setInvForm({ ...invForm, customer_phone: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Customer GSTIN (B2B Optional)
                </label>
                <input
                  type="text"
                  value={invForm.customer_gstin}
                  onChange={(e) =>
                    setInvForm({
                      ...invForm,
                      customer_gstin: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="27XXXXX0000X1Z5"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm uppercase font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Place of Supply (State) *
                </label>
                <input
                  type="text"
                  required
                  value={invForm.customer_state}
                  onChange={(e) =>
                    setInvForm({ ...invForm, customer_state: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Payment Status
                </label>
                <select
                  value={invForm.payment_status}
                  onChange={(e) =>
                    setInvForm({ ...invForm, payment_status: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                  <option value="partial">Partial</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={invForm.street}
                  onChange={(e) =>
                    setInvForm({ ...invForm, street: e.target.value })
                  }
                  placeholder="Street / Shop / Building"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={invForm.city}
                    onChange={(e) =>
                      setInvForm({ ...invForm, city: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={invForm.pincode}
                    onChange={(e) =>
                      setInvForm({ ...invForm, pincode: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Invoice Dates, PO & Dispatch Details */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-3 border-t border-[#F0F0F0]">
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Invoice Date
                </label>
                <input
                  type="date"
                  value={invForm.invoice_date}
                  onChange={(e) =>
                    setInvForm({ ...invForm, invoice_date: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Due Date (Optional)
                </label>
                <input
                  type="date"
                  value={invForm.due_date}
                  onChange={(e) =>
                    setInvForm({ ...invForm, due_date: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  P.O. Number
                </label>
                <input
                  type="text"
                  value={invForm.po_number}
                  onChange={(e) =>
                    setInvForm({ ...invForm, po_number: e.target.value })
                  }
                  placeholder="Optional"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Payment Mode
                </label>
                <select
                  value={invForm.payment_mode}
                  onChange={(e) =>
                    setInvForm({ ...invForm, payment_mode: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                >
                  <option value="UPI / Cash">UPI / Cash</option>
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer (NEFT/IMPS)">Bank Transfer</option>
                  <option value="Card">Card</option>
                  <option value="Credit / Pay Later">Credit / Pay Later</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Waybill / LR No. (Optional)
                </label>
                <input
                  type="text"
                  value={invForm.waybill_no}
                  onChange={(e) =>
                    setInvForm({ ...invForm, waybill_no: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Vehicle No. (Optional)
                </label>
                <input
                  type="text"
                  value={invForm.vehicle_no}
                  onChange={(e) =>
                    setInvForm({ ...invForm, vehicle_no: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Shipping Method (Optional)
                </label>
                <input
                  type="text"
                  value={invForm.shipping_method}
                  onChange={(e) =>
                    setInvForm({ ...invForm, shipping_method: e.target.value })
                  }
                  placeholder="e.g. Courier / Local Transport"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0F0F0]">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
                  Bill Items & GST
                </h2>
                <p className="text-[11px] text-[#707072]">
                  Select a listed product to auto-fill price & pack size, or type any custom product.
                </p>
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={invForm.reverse_charge}
                    onChange={(e) =>
                      setInvForm({ ...invForm, reverse_charge: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#111111]"
                  />
                  Reverse Charge
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={invForm.tax_inclusive}
                    onChange={(e) =>
                      setInvForm({ ...invForm, tax_inclusive: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#111111]"
                  />
                  Prices Include GST
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setLines((prev) => [
                      ...prev,
                      {
                        product_id: "",
                        name: "",
                        weight: "250g",
                        hsn: settings.default_hsn || "0910",
                        quantity: "1",
                        rate: "",
                        gst_rate: String(settings.default_gst_rate ?? 5),
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#111111] text-white hover:bg-[#222222] rounded-xl text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>
            </div>

            <PhoneScannerPanel
              mode="billing"
              onScanItem={handleScannedBillingItem}
              onDirectCode={handleDirectBarcode}
            />

            <div className="space-y-3">
              {lines.map((l, idx) => (
                <div
                  key={idx}
                  className="p-3.5 bg-[#F9F9F9] rounded-xl border border-[#EAEAEA] space-y-2.5"
                >
                  {/* Catalog Quick Picker */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <span className="text-[10px] font-bold uppercase text-[#707072] shrink-0">
                      Item #{idx + 1} Catalog Picker:
                    </span>
                    <select
                      value={l.product_id || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val) {
                          setLines((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, product_id: "" } : x
                            )
                          );
                          return;
                        }
                        const [prodId, varIdxStr] = val.split("::");
                        const prod = catalogProducts.find((p) => p.id === prodId);
                        if (prod) {
                          const vIdx = Number(varIdxStr || 0);
                          const variant = prod.variants?.[vIdx];
                          setLines((prev) =>
                            prev.map((x, i) =>
                              i === idx
                                ? {
                                    ...x,
                                    product_id: val,
                                    name: prod.name,
                                    weight: variant?.weight_label || x.weight,
                                    rate: variant ? String(variant.price) : x.rate,
                                    hsn: x.hsn || settings.default_hsn || "0910",
                                    gst_rate: x.gst_rate || String(settings.default_gst_rate ?? 5),
                                  }
                                : x
                            )
                          );
                        }
                      }}
                      className="flex-1 px-3 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                    >
                      <option value="">-- Custom / Other Product (Type below) --</option>
                      {catalogProducts.map((prod) =>
                        prod.variants && prod.variants.length > 0 ? (
                          prod.variants.map((v, vIdx) => (
                            <option
                              key={`${prod.id}::${vIdx}`}
                              value={`${prod.id}::${vIdx}`}
                            >
                              {prod.name} ({v.weight_label}) — ₹{v.price}
                            </option>
                          ))
                        ) : (
                          <option key={prod.id} value={`${prod.id}::0`}>
                            {prod.name}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="col-span-2 sm:col-span-4">
                      <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                        Item Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={l.name}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, name: e.target.value } : x
                            )
                          )
                        }
                        placeholder="Turmeric Powder or custom item"
                        className="w-full px-3 py-2 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                        Pack / Weight
                      </label>
                      <input
                        type="text"
                        value={l.weight}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, weight: e.target.value } : x
                            )
                          )
                        }
                        className="w-full px-3 py-2 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                        HSN
                      </label>
                      <input
                        type="text"
                        value={l.hsn}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, hsn: e.target.value } : x
                            )
                          )
                        }
                        className="w-full px-2.5 py-2 bg-white border border-[#E5E5E5] rounded-lg text-xs font-mono"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                        Qty
                      </label>
                      <input
                        ref={(el) => {
                          qtyInputRefs.current[idx] = el;
                        }}
                        type="number"
                        min={1}
                        value={l.quantity}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, quantity: e.target.value } : x
                            )
                          )
                        }
                        className="w-full px-2.5 py-2 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                        Rate (₹) *
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        step="0.01"
                        value={l.rate}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, rate: e.target.value } : x
                            )
                          )
                        }
                        className="w-full px-3 py-2 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                        GST %
                      </label>
                      <select
                        value={l.gst_rate}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, gst_rate: e.target.value } : x
                            )
                          )
                        }
                        className="w-full px-2 py-2 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                      >
                        {[0, 5, 12, 18, 28].map((r) => (
                          <option key={r} value={r}>
                            {r}%
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        disabled={lines.length === 1}
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-2 text-[#707072] hover:text-[#D30005] disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-[#F0F0F0]">
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Discount (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={invForm.discount_amount}
                  onChange={(e) =>
                    setInvForm({ ...invForm, discount_amount: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Delivery Charge (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={invForm.delivery_charge}
                  onChange={(e) =>
                    setInvForm({ ...invForm, delivery_charge: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div className="bg-[#FAFAFA] border border-[#EAEAEA] rounded-xl p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span>Taxable:</span>
                  <span>₹{livePreview.taxable_total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>
                    {livePreview.is_inter_state ? "IGST:" : "CGST + SGST:"}
                  </span>
                  <span>₹{livePreview.tax_total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-[#111111] border-t border-[#E5E5E5] pt-1">
                  <span>Grand Total:</span>
                  <span>₹{livePreview.grand_total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes, Remarks & Terms */}
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111] pb-3 border-b border-[#F0F0F0]">
              Notes, Remarks & Terms and Conditions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Invoice Note (Shown in Dispatch Info)
                </label>
                <input
                  type="text"
                  value={invForm.notes}
                  onChange={(e) =>
                    setInvForm({ ...invForm, notes: e.target.value })
                  }
                  placeholder="e.g. Urgent delivery before 5 PM"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Remarks (Shown at Bottom of Invoice)
                </label>
                <input
                  type="text"
                  value={invForm.remarks}
                  onChange={(e) =>
                    setInvForm({ ...invForm, remarks: e.target.value })
                  }
                  placeholder="e.g. Handle fragile spice jars with care"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                Terms & Conditions (Editable for this Invoice)
              </label>
              <textarea
                rows={2}
                value={invForm.terms}
                onChange={(e) =>
                  setInvForm({ ...invForm, terms: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingInvoice}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl"
            >
              {savingInvoice ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{editingId ? "Update GST Invoice" : "Generate GST Invoice"}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: GST & COMPANY SETTINGS */}
      {tab === "settings" && (
        <form onSubmit={handleSaveSettings} className="space-y-6 max-w-4xl">
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111] pb-3 border-b border-[#F0F0F0]">
              Company & GST Profile
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Brand / Company Legal Name
                </label>
                <input
                  type="text"
                  value={settings.company_name}
                  onChange={(e) =>
                    setSettings({ ...settings, company_name: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Company GSTIN
                </label>
                <input
                  type="text"
                  value={settings.gstin}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      gstin: e.target.value.toUpperCase(),
                    })
                  }
                  placeholder="27XXXXX0000X1Z5"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  FSSAI License No.
                </label>
                <input
                  type="text"
                  value={settings.fssai_number}
                  onChange={(e) =>
                    setSettings({ ...settings, fssai_number: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Home State (for CGST/SGST vs IGST)
                </label>
                <input
                  type="text"
                  value={settings.state}
                  onChange={(e) =>
                    setSettings({ ...settings, state: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Support Phone
                </label>
                <input
                  type="text"
                  value={settings.phone}
                  onChange={(e) =>
                    setSettings({ ...settings, phone: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Support Email
                </label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={(e) =>
                    setSettings({ ...settings, email: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                Registered / Dispatch Address
              </label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) =>
                  setSettings({ ...settings, address: e.target.value })
                }
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Default HSN Code
                </label>
                <input
                  type="text"
                  value={settings.default_hsn}
                  onChange={(e) =>
                    setSettings({ ...settings, default_hsn: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Default GST Rate (%)
                </label>
                <select
                  value={settings.default_gst_rate}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      default_gst_rate: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                >
                  {[0, 5, 12, 18, 28].map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
                  Invoice Prefix
                </label>
                <input
                  type="text"
                  value={settings.invoice_prefix}
                  onChange={(e) =>
                    setSettings({ ...settings, invoice_prefix: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm font-mono"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={settings.tax_inclusive}
                onChange={(e) =>
                  setSettings({ ...settings, tax_inclusive: e.target.checked })
                }
                className="w-4 h-4 accent-[#111111]"
              />
              Storefront product prices already include GST (MRP Inclusive)
            </label>
          </div>

          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111] pb-3 border-b border-[#F0F0F0]">
              Bank / UPI & Terms
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={settings.bank_name}
                onChange={(e) =>
                  setSettings({ ...settings, bank_name: e.target.value })
                }
                placeholder="Bank Name"
                className="px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
              <input
                type="text"
                value={settings.account_number}
                onChange={(e) =>
                  setSettings({ ...settings, account_number: e.target.value })
                }
                placeholder="Account Number"
                className="px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
              <input
                type="text"
                value={settings.ifsc_code}
                onChange={(e) =>
                  setSettings({ ...settings, ifsc_code: e.target.value })
                }
                placeholder="IFSC Code"
                className="px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
              <input
                type="text"
                value={settings.upi_id}
                onChange={(e) =>
                  setSettings({ ...settings, upi_id: e.target.value })
                }
                placeholder="UPI ID (e.g. store@upi)"
                className="px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={settings.terms}
              onChange={(e) =>
                setSettings({ ...settings, terms: e.target.value })
              }
              placeholder="Invoice Terms & Conditions"
              className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl"
            >
              {savingSettings ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>Save GST Settings</span>
            </button>
          </div>
        </form>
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
        title="Delete Invoice"
        description="Are you sure you want to delete this GST invoice?"
        isDeleting={isDeleting}
      />
    </div>
  );
}
