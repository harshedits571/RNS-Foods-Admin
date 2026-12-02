"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  TicketPercent,
  Plus,
  Trash2,
  Loader2,
  Truck,
  Save,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import DeleteConfirmModal from "@/components/admin/DeleteConfirmModal";

type Coupon = {
  id: string;
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  description?: string;
  is_active: boolean;
  expires_at?: string | null;
  created_at: string;
};

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">(
    "percentage"
  );
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("");
  const [description, setDescription] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  // Delivery settings
  const [freeThreshold, setFreeThreshold] = useState("1000");
  const [deliveryCharge, setDeliveryCharge] = useState("60");
  const [savingDelivery, setSavingDelivery] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, sRes] = await Promise.all([
        fetch("/api/admin/coupons"),
        fetch("/api/admin/site-settings"),
      ]);
      const cData = await cRes.json();
      const sData = await sRes.json();
      if (Array.isArray(cData)) setCoupons(cData);
      if (sData && !sData.error) {
        setFreeThreshold(String(sData.free_delivery_threshold ?? 1000));
        setDeliveryCharge(String(sData.delivery_charge ?? 60));
      }
    } catch {
      toast.error("Failed to load coupons and delivery settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discount_type: discountType,
          discount_value: Number(discountValue) || 0,
          min_order_amount: Number(minOrderAmount) || 0,
          description: description.trim(),
          expires_at: expiresAt || null,
          is_active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create coupon");
      setCoupons((prev) => [data, ...prev]);
      setCode("");
      setDiscountValue("");
      setMinOrderAmount("");
      setDescription("");
      setExpiresAt("");
      toast.success(`Coupon ${data.code} created!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create coupon");
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (coupon: Coupon) => {
    try {
      const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !coupon.is_active }),
      });
      if (!res.ok) throw new Error("Failed to update coupon");
      setCoupons((prev) =>
        prev.map((c) =>
          c.id === coupon.id ? { ...c, is_active: !coupon.is_active } : c
        )
      );
      toast.success(
        `Coupon ${coupon.code} ${!coupon.is_active ? "activated" : "paused"}`
      );
    } catch {
      toast.error("Failed to update coupon");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDeleteId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/coupons/${pendingDeleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete coupon");
      setCoupons((prev) => prev.filter((c) => c.id !== pendingDeleteId));
      toast.success("Coupon deleted");
      setDeleteModalOpen(false);
      setPendingDeleteId(null);
    } catch {
      toast.error("Failed to delete coupon");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDelivery(true);
    try {
      const currentRes = await fetch("/api/admin/site-settings");
      const current = await currentRes.json();
      const res = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...current,
          free_delivery_threshold: Number(freeThreshold) || 0,
          delivery_charge: Number(deliveryCharge) || 0,
        }),
      });
      if (!res.ok) throw new Error("Failed to save delivery settings");
      toast.success("Delivery rules updated!");
    } catch {
      toast.error("Failed to update delivery rules");
    } finally {
      setSavingDelivery(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
          Coupons & Free Delivery
        </h1>
        <p className="text-sm text-[#707072]">
          Create festival discount codes and configure your free delivery threshold.
        </p>
      </div>

      {/* Free Delivery Settings */}
      <form
        onSubmit={handleSaveDelivery}
        className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2 pb-3 border-b border-[#F0F0F0]">
          <Truck className="w-4 h-4 text-[#111111]" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
            Delivery Charge Rules
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Free Delivery Above (₹)
            </label>
            <input
              type="number"
              min={0}
              value={freeThreshold}
              onChange={(e) => setFreeThreshold(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            />
            <p className="text-[11px] text-[#9E9EA0] mt-1">
              Set to 0 for always free delivery. Example: 1000 = free delivery above ₹1,000.
            </p>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Standard Delivery Fee Below Threshold (₹)
            </label>
            <input
              type="number"
              min={0}
              value={deliveryCharge}
              onChange={(e) => setDeliveryCharge(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingDelivery}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl transition"
          >
            {savingDelivery ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>Save Delivery Rules</span>
          </button>
        </div>
      </form>

      {/* Create Coupon */}
      <form
        onSubmit={handleCreateCoupon}
        className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2 pb-3 border-b border-[#F0F0F0]">
          <TicketPercent className="w-4 h-4 text-[#111111]" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
            Create New Coupon
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Coupon Code *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="DIWALI15"
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm uppercase font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Discount Type
            </label>
            <select
              value={discountType}
              onChange={(e) =>
                setDiscountType(e.target.value as "percentage" | "fixed")
              }
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Flat Amount (₹)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Discount Value *
            </label>
            <input
              type="number"
              required
              min={1}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder={discountType === "percentage" ? "15" : "100"}
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Min Order Amount (₹)
            </label>
            <input
              type="number"
              min={0}
              value={minOrderAmount}
              onChange={(e) => setMinOrderAmount(e.target.value)}
              placeholder="500"
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Description (Optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Festive Diwali offer — 15% off"
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Expiry Date (Optional)
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl transition"
          >
            {creating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>Add Coupon</span>
          </button>
        </div>
      </form>

      {/* Existing Coupons List */}
      <div className="bg-white border border-[#EAEAEA] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EAEAEA]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
            Active & Past Coupons ({coupons.length})
          </h2>
        </div>
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-[#111111]" />
          </div>
        ) : coupons.length === 0 ? (
          <p className="text-xs text-[#707072] p-6 text-center">
            No coupons created yet.
          </p>
        ) : (
          <div className="divide-y divide-[#F0F0F0]">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-sm font-bold bg-[#F5F5F5] px-2.5 py-1 rounded-lg text-[#111111]">
                      {c.code}
                    </span>
                    <span className="text-xs font-semibold text-[#007D48]">
                      {c.discount_type === "percentage"
                        ? `${c.discount_value}% OFF`
                        : `₹${c.discount_value} OFF`}
                    </span>
                    {c.min_order_amount > 0 && (
                      <span className="text-xs text-[#707072]">
                        • Min ₹{c.min_order_amount}
                      </span>
                    )}
                    {c.expires_at && (
                      <span className="text-xs text-[#707072]">
                        • Expires {c.expires_at}
                      </span>
                    )}
                  </div>
                  {c.description && (
                    <p className="text-xs text-[#707072]">{c.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      c.is_active
                        ? "bg-emerald-50 text-[#007D48] border-emerald-200"
                        : "bg-gray-50 text-[#707072] border-gray-200"
                    }`}
                  >
                    {c.is_active ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Active
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" /> Paused
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPendingDeleteId(c.id);
                      setDeleteModalOpen(true);
                    }}
                    className="p-2 text-[#707072] hover:text-[#D30005] hover:bg-red-50 rounded-xl transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteModalOpen(false);
            setPendingDeleteId(null);
          }
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete Coupon"
        description="Are you sure you want to delete this coupon?"
        isDeleting={isDeleting}
      />
    </div>
  );
}
