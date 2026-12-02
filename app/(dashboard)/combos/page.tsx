"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Gift,
  Plus,
  Trash2,
  Loader2,
  Upload,
  CheckCircle2,
  XCircle,
  Pencil,
  X,
} from "lucide-react";
import { uploadImageToFirebase } from "@/lib/firebase/db";
import { slugify } from "@/lib/utils";
import DeleteConfirmModal from "@/components/admin/DeleteConfirmModal";

type CatalogProduct = {
  id: string;
  name: string;
  images?: string[];
  variants?: { weight_label: string; price: number }[];
};

type ComboItem = {
  product_id: string;
  product_name: string;
  weight: string;
  quantity: number;
  unit_price: number;
};

type Combo = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  items: ComboItem[];
  regular_price: number;
  combo_price: number;
  is_active: boolean;
  created_at: string;
};

export default function CombosPage() {
  const [combos, setCombos] = useState<Combo[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [comboPrice, setComboPrice] = useState("");
  const [items, setItems] = useState<ComboItem[]>([]);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, pRes] = await Promise.all([
        fetch("/api/admin/combos"),
        fetch("/api/admin/products"),
      ]);
      const cData = await cRes.json();
      const pData = await pRes.json();
      if (Array.isArray(cData)) setCombos(cData);
      if (Array.isArray(pData)) setProducts(pData);
    } catch {
      toast.error("Failed to load combo packs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const regularPrice = items.reduce(
    (sum, i) => sum + (Number(i.unit_price) || 0) * (Number(i.quantity) || 1),
    0
  );

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setSlug("");
    setDescription("");
    setImageUrl("");
    setImageFile(null);
    setComboPrice("");
    setItems([]);
  };

  const handleAddCatalogItem = (val: string) => {
    if (!val) return;
    const [prodId, varIdxStr] = val.split("::");
    const prod = products.find((p) => p.id === prodId);
    if (!prod) return;
    const variant = prod.variants?.[Number(varIdxStr || 0)];
    setItems((prev) => [
      ...prev,
      {
        product_id: prod.id,
        product_name: prod.name,
        weight: variant?.weight_label || "Standard",
        quantity: 1,
        unit_price: Number(variant?.price || 0),
      },
    ]);
    if (!imageUrl && prod.images?.[0]) {
      setImageUrl(prod.images[0]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      toast.error("Add at least 1 product to this combo pack");
      return;
    }
    setSaving(true);
    try {
      let finalImg = imageUrl;
      if (imageFile) {
        finalImg = await uploadImageToFirebase(imageFile, "combos");
      }

      const payload = {
        name: name.trim(),
        slug: (slug || slugify(name)).trim(),
        description: description.trim(),
        image_url: finalImg,
        items,
        regular_price: regularPrice,
        combo_price: Number(comboPrice) || regularPrice,
        is_active: true,
      };

      const res = await fetch(
        editingId ? `/api/admin/combos/${editingId}` : "/api/admin/combos",
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save combo");

      toast.success(editingId ? "Combo pack updated!" : "Combo pack created!");
      resetForm();
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save combo");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (combo: Combo) => {
    try {
      const res = await fetch(`/api/admin/combos/${combo.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !combo.is_active }),
      });
      if (!res.ok) throw new Error();
      setCombos((prev) =>
        prev.map((c) =>
          c.id === combo.id ? { ...c, is_active: !combo.is_active } : c
        )
      );
    } catch {
      toast.error("Failed to update combo");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDeleteId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/combos/${pendingDeleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setCombos((prev) => prev.filter((c) => c.id !== pendingDeleteId));
      toast.success("Combo deleted");
      setDeleteModalOpen(false);
      setPendingDeleteId(null);
    } catch {
      toast.error("Failed to delete combo");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
          Combo Packs &amp; Bundles
        </h1>
        <p className="text-sm text-[#707072]">
          Bundle multiple RNRFoods products together with special combo offer pricing.
        </p>
      </div>

      {/* Create / Edit Combo Form */}
      <form
        onSubmit={handleSave}
        className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#F0F0F0]">
          <div className="flex items-center gap-2">
            <Gift className="w-4 h-4 text-[#111111]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
              {editingId ? "Edit Combo Pack" : "Create New Combo Pack"}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#707072] hover:text-[#111111] flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
              Combo Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingId) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g. Daily Kitchen Spice Combo (5 Packs)"
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
              Slug
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="daily-kitchen-spice-combo"
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
            Offer Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Save big on our 5 most popular everyday masalas."
            className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
          />
        </div>

        {/* Add Products to Combo */}
        <div className="space-y-3 p-4 bg-[#FAFAFA] border border-[#EAEAEA] rounded-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-[#111111]">
              Bundled Products ({items.length})
            </span>
            <select
              value=""
              onChange={(e) => handleAddCatalogItem(e.target.value)}
              className="px-3 py-2 bg-white border border-[#E5E5E5] rounded-xl text-xs"
            >
              <option value="">+ Add Product from Catalog</option>
              {products.map((p) =>
                p.variants && p.variants.length > 0 ? (
                  p.variants.map((v, vIdx) => (
                    <option key={`${p.id}::${vIdx}`} value={`${p.id}::${vIdx}`}>
                      {p.name} ({v.weight_label}) — ₹{v.price}
                    </option>
                  ))
                ) : (
                  <option key={p.id} value={`${p.id}::0`}>
                    {p.name}
                  </option>
                )
              )}
            </select>
          </div>

          {items.length > 0 && (
            <div className="divide-y divide-[#EAEAEA] bg-white rounded-xl border border-[#EAEAEA]">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#111111]">
                      {item.product_name}
                    </span>{" "}
                    <span className="text-[#707072]">({item.weight})</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x, i) =>
                            i === idx
                              ? { ...x, quantity: Math.max(1, Number(e.target.value) || 1) }
                              : x
                          )
                        )
                      }
                      className="w-16 px-2 py-1 border border-[#E5E5E5] rounded-lg text-center"
                    />
                    <span className="font-semibold w-16 text-right">
                      ₹{item.unit_price * item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[#707072] hover:text-[#D30005]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pricing & Image */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="p-3 bg-[#F5F5F5] rounded-xl text-xs">
            <span className="text-[#707072] block">Regular Total Value</span>
            <span className="text-lg font-bold text-[#111111]">
              ₹{regularPrice}
            </span>
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
              Combo Offer Price (₹) *
            </label>
            <input
              type="number"
              required
              min={1}
              value={comboPrice}
              onChange={(e) => setComboPrice(e.target.value)}
              placeholder={String(regularPrice || 499)}
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-[#4B4B4D] mb-1">
              Combo Image
            </label>
            <div className="flex gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2.5 bg-[#F5F5F5] hover:bg-[#EAEAEA] rounded-xl text-xs font-semibold cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{imageFile ? "Selected" : "Upload"}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Or paste URL"
                className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            <span>{editingId ? "Update Combo Pack" : "Create Combo Pack"}</span>
          </button>
        </div>
      </form>

      {/* Combos List */}
      <div className="bg-white border border-[#EAEAEA] rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EAEAEA]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
            All Combo Packs ({combos.length})
          </h2>
        </div>
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-[#111111]" />
          </div>
        ) : combos.length === 0 ? (
          <p className="text-xs text-[#707072] p-8 text-center">
            No combo packs created yet.
          </p>
        ) : (
          <div className="divide-y divide-[#F0F0F0]">
            {combos.map((c) => {
              const saveAmt = Math.max(0, c.regular_price - c.combo_price);
              return (
                <div
                  key={c.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-[#111111]">
                        {c.name}
                      </span>
                      <span className="text-xs font-semibold text-[#007D48]">
                        ₹{c.combo_price}{" "}
                        <span className="line-through text-[#707072] font-normal">
                          ₹{c.regular_price}
                        </span>
                        {saveAmt > 0 && ` (Save ₹${saveAmt})`}
                      </span>
                    </div>
                    <p className="text-xs text-[#707072]">
                      Includes:{" "}
                      {(c.items || [])
                        .map((i) => `${i.product_name} (${i.weight}) × ${i.quantity}`)
                        .join(", ")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleActive(c)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border ${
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
                        setEditingId(c.id);
                        setName(c.name);
                        setSlug(c.slug);
                        setDescription(c.description || "");
                        setImageUrl(c.image_url || "");
                        setComboPrice(String(c.combo_price));
                        setItems(c.items || []);
                      }}
                      className="p-2 text-[#707072] hover:text-[#111111] hover:bg-[#F5F5F5] rounded-xl"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingDeleteId(c.id);
                        setDeleteModalOpen(true);
                      }}
                      className="p-2 text-[#707072] hover:text-[#D30005] hover:bg-red-50 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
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
        title="Delete Combo Pack"
        description="Are you sure you want to delete this combo pack?"
        isDeleting={isDeleting}
      />
    </div>
  );
}
