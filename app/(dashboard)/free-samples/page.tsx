"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { toast } from "sonner";
import {
  FlaskConical,
  Plus,
  Search,
  Phone,
  MapPin,
  Loader2,
  Trash2,
  Calendar,
  MessageCircle,
  Store,
  X,
} from "lucide-react";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import DeleteConfirmModal from "@/components/admin/DeleteConfirmModal";

type SampleProduct = {
  name: string;
  weight: string;
  quantity: number;
};

type FreeSample = {
  id: string;
  shop_name: string;
  contact_name: string;
  phone: string;
  city?: string;
  address?: string;
  products: SampleProduct[];
  given_date: string;
  follow_up_date?: string;
  given_by?: string;
  status:
    | "pending_followup"
    | "followed_up"
    | "interested"
    | "converted"
    | "not_interested";
  notes?: string;
  created_at: string;
};

type CatalogProduct = {
  id: string;
  name: string;
};

const SAMPLE_STATUSES = [
  {
    value: "pending_followup",
    label: "Pending Follow-Up",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  },
  {
    value: "followed_up",
    label: "Followed Up",
    cls: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    value: "interested",
    label: "Interested",
    cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  {
    value: "converted",
    label: "Converted to Wholesaler",
    cls: "bg-emerald-50 text-[#007D48] border-emerald-200",
  },
  {
    value: "not_interested",
    label: "Not Interested",
    cls: "bg-red-50 text-[#D30005] border-red-200",
  },
];

export default function FreeSamplesPage() {
  const [samples, setSamples] = useState<FreeSample[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    shop_name: "",
    contact_name: "",
    phone: "",
    city: "",
    address: "",
    given_date: new Date().toISOString().slice(0, 10),
    follow_up_date: "",
    given_by: "",
    status: "pending_followup" as FreeSample["status"],
    notes: "",
  });
  const [productLines, setProductLines] = useState<
    { name: string; weight: string; quantity: string }[]
  >([{ name: "", weight: "50g", quantity: "1" }]);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadSamples = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [sRes, pRes] = await Promise.all([
        fetch("/api/admin/free-samples"),
        fetch("/api/admin/products"),
      ]);
      const [sData, pData] = await Promise.all([
        sRes.json().catch(() => []),
        pRes.json().catch(() => []),
      ]);
      if (Array.isArray(sData)) setSamples(sData);
      if (Array.isArray(pData)) setCatalogProducts(pData);
    } catch {
      if (!silent) toast.error("Failed to load free samples");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSamples();
  }, [loadSamples]);

  useAutoRefresh(() => {
    loadSamples(true);
  }, 8000);

  const handleCreateSample = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.shop_name.trim() || !form.phone.trim()) {
      toast.error("Shop name and contact phone are required");
      return;
    }
    const products: SampleProduct[] = productLines
      .filter((l) => l.name.trim())
      .map((l) => ({
        name: l.name.trim(),
        weight: l.weight.trim() || "50g",
        quantity: Math.max(1, parseInt(l.quantity || "1", 10) || 1),
      }));
    if (products.length === 0) {
      toast.error("Add at least one sample product given");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/free-samples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, products }),
      });
      if (!res.ok) throw new Error();
      toast.success(`Recorded free sample for ${form.shop_name}`);
      setShowForm(false);
      setForm({
        shop_name: "",
        contact_name: "",
        phone: "",
        city: "",
        address: "",
        given_date: new Date().toISOString().slice(0, 10),
        follow_up_date: "",
        given_by: "",
        status: "pending_followup",
        notes: "",
      });
      setProductLines([{ name: "", weight: "50g", quantity: "1" }]);
      await loadSamples(true);
    } catch {
      toast.error("Failed to save free sample record");
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    id: string,
    status: FreeSample["status"]
  ) => {
    try {
      const res = await fetch(`/api/admin/free-samples/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      setSamples((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status } : s))
      );
      toast.success("Follow-up status updated");
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleConvertToWholesaler = async (s: FreeSample) => {
    try {
      const res = await fetch("/api/admin/wholesalers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shop_name: s.shop_name,
          contact_name: s.contact_name,
          phone: s.phone,
          city: s.city || "",
          address: s.address || "",
          order_frequency: "weekly",
          notes: `Converted from Free Sample (${s.given_date}). ${s.notes || ""}`.trim(),
        }),
      });
      if (!res.ok) throw new Error();
      await handleStatusChange(s.id, "converted");
      toast.success(`${s.shop_name} added to Wholesalers!`);
    } catch {
      toast.error("Failed to convert to wholesaler");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/free-samples/${deleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setSamples((prev) => prev.filter((s) => s.id !== deleteId));
      setDeleteId(null);
      toast.success("Sample record deleted");
    } catch {
      toast.error("Failed to delete record");
    } finally {
      setIsDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return samples.filter((s) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (!q) return true;
      const prodText = (s.products || []).map((p) => p.name).join(" ");
      return `${s.shop_name} ${s.contact_name} ${s.phone} ${s.city || ""} ${prodText}`
        .toLowerCase()
        .includes(q);
    });
  }, [samples, statusFilter, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
            Free Samples &amp; Follow-Ups
          </h1>
          <p className="text-sm text-[#707072] mt-0.5">
            Track every shop that received free samples, products given, and follow up to convert them into wholesalers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl shadow-sm"
        >
          <Plus className="w-4 h-4" /> Record Free Sample
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {[{ value: "all", label: `All (${samples.length})` }, ...SAMPLE_STATUSES].map(
            (st) => (
              <button
                key={st.value}
                type="button"
                onClick={() => setStatusFilter(st.value)}
                className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  statusFilter === st.value
                    ? "bg-[#111111] text-white"
                    : "bg-[#F5F5F5] text-[#4B4B4D] hover:bg-[#EAEAEA]"
                }`}
              >
                {st.label}
              </button>
            )
          )}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-[#9E9EA0] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shop, phone, product..."
            className="w-full pl-9 pr-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#111111]"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-20 bg-white rounded-2xl border border-[#EAEAEA]">
          <Loader2 className="w-7 h-7 animate-spin text-[#111111]" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center">
          <FlaskConical className="w-10 h-10 text-[#9E9EA0] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#111111]">
            No free sample records yet
          </p>
          <p className="text-xs text-[#707072] mt-1">
            Click &quot;Record Free Sample&quot; whenever you drop samples at a shop.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => {
            const stStyle =
              SAMPLE_STATUSES.find((x) => x.value === s.status)?.cls ||
              "bg-gray-50 text-gray-700 border-gray-200";
            const cleanPhone = String(s.phone || "").replace(/\D/g, "");

            return (
              <div
                key={s.id}
                className="bg-white border border-[#EAEAEA] rounded-2xl p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#F0F0F0]">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-[#111111]">
                        {s.shop_name}
                      </h3>
                      <span className="text-xs text-[#707072] inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Given: {s.given_date}
                        {s.follow_up_date
                          ? ` • Follow-up: ${s.follow_up_date}`
                          : ""}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#4B4B4D] mt-1">
                      <span>
                        Contact: <strong>{s.contact_name}</strong>
                      </span>
                      <a
                        href={`tel:${s.phone}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#111111] hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" /> {s.phone}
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
                      {s.city && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {s.city}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={s.status}
                      onChange={(e) =>
                        handleStatusChange(
                          s.id,
                          e.target.value as FreeSample["status"]
                        )
                      }
                      className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${stStyle}`}
                    >
                      {SAMPLE_STATUSES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>

                    {s.status !== "converted" && (
                      <button
                        type="button"
                        onClick={() => handleConvertToWholesaler(s)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        <Store className="w-3.5 h-3.5" /> Convert to Wholesaler
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteId(s.id)}
                      className="p-2 rounded-xl text-[#707072] hover:text-[#D30005] hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#707072]">
                    Sample Products Given
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(s.products || []).map((p, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1.5 rounded-xl bg-[#F9F9F9] border border-[#EAEAEA] text-xs font-semibold text-[#111111]"
                      >
                        {p.name} ({p.weight}) × {p.quantity}
                      </span>
                    ))}
                  </div>
                  {(s.address || s.notes || s.given_by) && (
                    <div className="text-xs text-[#4B4B4D] bg-[#F9F9F9] px-3 py-2 rounded-xl space-y-0.5">
                      {s.address && (
                        <p>
                          <strong>Address:</strong> {s.address}
                        </p>
                      )}
                      {s.given_by && (
                        <p>
                          <strong>Given By:</strong> {s.given_by}
                        </p>
                      )}
                      {s.notes && (
                        <p>
                          <strong>Feedback / Notes:</strong> {s.notes}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Record Free Sample */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateSample}
            className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-xl my-8"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F0F0]">
              <h2 className="text-base font-bold text-[#111111]">
                Record Free Sample Given
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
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
                  value={form.shop_name}
                  onChange={(e) =>
                    setForm({ ...form, shop_name: e.target.value })
                  }
                  placeholder="e.g. Ambika Super Market"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Contact Person Name *
                </label>
                <input
                  required
                  value={form.contact_name}
                  onChange={(e) =>
                    setForm({ ...form, contact_name: e.target.value })
                  }
                  placeholder="Owner / Manager name"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Contact Number *
                </label>
                <input
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  City / Area
                </label>
                <input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g. Malegaon"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                Full Shop Address
              </label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
              />
            </div>

            {/* Sample Products */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] font-bold uppercase text-[#707072]">
                  Sample Products Given *
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setProductLines((prev) => [
                      ...prev,
                      { name: "", weight: "50g", quantity: "1" },
                    ])
                  }
                  className="text-xs font-bold text-[#111111] hover:underline"
                >
                  + Add Product
                </button>
              </div>
              {productLines.map((l, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-12 gap-2 items-center bg-[#F9F9F9] p-2 rounded-xl border border-[#EAEAEA]"
                >
                  <div className="col-span-6">
                    <input
                      list="rnr-sample-products"
                      value={l.name}
                      onChange={(e) =>
                        setProductLines((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, name: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Product name"
                      className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                    />
                  </div>
                  <div className="col-span-3">
                    <input
                      value={l.weight}
                      onChange={(e) =>
                        setProductLines((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, weight: e.target.value } : x
                          )
                        )
                      }
                      placeholder="50g"
                      className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min={1}
                      value={l.quantity}
                      onChange={(e) =>
                        setProductLines((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, quantity: e.target.value } : x
                          )
                        )
                      }
                      className="w-full px-2 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                    />
                  </div>
                  <div className="col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        setProductLines((prev) =>
                          prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
                        )
                      }
                      className="text-[#707072] hover:text-[#D30005]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <datalist id="rnr-sample-products">
                {catalogProducts.map((p) => (
                  <option key={p.id} value={p.name} />
                ))}
              </datalist>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Date Given
                </label>
                <input
                  type="date"
                  value={form.given_date}
                  onChange={(e) =>
                    setForm({ ...form, given_date: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Follow-up Date
                </label>
                <input
                  type="date"
                  value={form.follow_up_date}
                  onChange={(e) =>
                    setForm({ ...form, follow_up_date: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Given By
                </label>
                <input
                  value={form.given_by}
                  onChange={(e) =>
                    setForm({ ...form, given_by: e.target.value })
                  }
                  placeholder="Staff name"
                  className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                Feedback / Notes
              </label>
              <input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Shop response, products they liked..."
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-xl border border-[#E5E5E5] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-[#111111] text-white text-xs font-bold"
              >
                {saving ? "Saving..." : "Save Sample Record"}
              </button>
            </div>
          </form>
        </div>
      )}

      <DeleteConfirmModal
        isOpen={Boolean(deleteId)}
        onCancel={() => setDeleteId(null)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        title="Delete Free Sample Record"
        description="Are you sure you want to delete this sample record?"
      />
    </div>
  );
}
