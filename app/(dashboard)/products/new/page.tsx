"use client";

import { useState, useEffect } from "react";
import { uploadImageToFirebase } from "@/lib/firebase/db";
import { toast } from "sonner";
import { Plus, Trash2, Loader2, ArrowLeft, Upload, X, Package, DollarSign, Layers } from "lucide-react";
import { slugify, getFriendlyErrorMessage } from "@/lib/utils";
import { useRouter } from "next/navigation";
import Image from "next/image";
import ProductSpecsFields, {
  DEFAULT_PRODUCT_SPECS_FORM,
  serializeSpecs,
  type ProductSpecsForm,
} from "@/components/admin/ProductSpecsFields";
import { generateVariantBarcode } from "@/lib/barcode";
import PhoneScannerPanel from "@/components/admin/PhoneScannerPanel";

type Variant = { weight_label: string; price: string; stock_quantity: string; barcode: string };
type Category = { id: string; name: string };

export default function NewProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    long_description: "",
    category_id: "",
    is_bestseller: false,
    is_featured: false,
    is_in_stock: true,
  });
  const [variants, setVariants] = useState<Variant[]>([
    { weight_label: "100g", price: "", stock_quantity: "50", barcode: "" },
    { weight_label: "250g", price: "", stock_quantity: "50", barcode: "" },
    { weight_label: "500g", price: "", stock_quantity: "30", barcode: "" },
  ]);
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [specs, setSpecs] = useState<ProductSpecsForm>(DEFAULT_PRODUCT_SPECS_FORM);
  const [scanTargetIdx, setScanTargetIdx] = useState<number>(0);

  useEffect(() => {
    fetch("/api/admin/categories")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCategories(data.map((c: any) => ({ id: c.id, name: c.name })));
        }
      })
      .catch(() => {});
  }, []);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setImageFiles((prev) => [...prev, ...files]);
    setImagePreviews((prev) => [
      ...prev,
      ...files.map((f) => URL.createObjectURL(f)),
    ]);
  };

  const removeImage = (idx: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== idx));
    setImagePreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const addVariant = () =>
    setVariants((prev) => [...prev, { weight_label: "", price: "", stock_quantity: "20", barcode: "" }]);
  const removeVariant = (idx: number) =>
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  const updateVariant = (idx: number, field: keyof Variant, value: string) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === idx ? { ...v, [field]: value } : v)),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Upload images to Firebase Storage
      const imageUrls: string[] = [];
      for (const file of imageFiles) {
        const url = await uploadImageToFirebase(file, `products/${form.slug || "item"}`);
        imageUrls.push(url);
      }

      const validVariants = variants
        .filter((v) => v.weight_label && v.price)
        .map((v) => ({
          weight_label: v.weight_label,
          price: parseFloat(v.price),
          stock_quantity: Math.max(0, parseInt(v.stock_quantity || "0", 10) || 0),
          barcode:
            (v.barcode || "").trim() ||
            generateVariantBarcode(form.slug || form.name, v.weight_label),
        }));

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          slug: form.slug,
          description: form.description,
          long_description: form.long_description,
          category_id: form.category_id || null,
          is_bestseller: form.is_bestseller,
          is_featured: form.is_featured,
          is_in_stock: form.is_in_stock,
          images: imageUrls,
          variants: validVariants,
          specs: serializeSpecs(specs),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create product");

      toast.success("Product created successfully!");
      router.push("/products");
    } catch (err: unknown) {
      toast.error(getFriendlyErrorMessage(err));
    }

    setSaving(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header with back button & quick actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-2 rounded-xl bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] transition text-[#4B4B4D] btn-press-active shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
              Add New Product
            </h1>
            <p className="text-sm text-[#707072]">
              Create a new spice entry with pricing variants and photography.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-[#E5E5E5] text-[#4B4B4D] hover:bg-[#F5F5F5] text-xs font-semibold rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="product-form"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl transition shadow-sm btn-press-active disabled:opacity-70"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />}
            {saving ? "Publishing..." : "Create Product"}
          </button>
        </div>
      </div>

      <form id="product-form" onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Basic Info */}
        <div className="bg-white rounded-2xl border border-[#EAEAEA] shadow-sm p-6 sm:p-7">
          <div className="flex items-center gap-2 mb-5 pb-3 border-b border-[#EAEAEA]">
            <Package className="w-4 h-4 text-[#111111]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
              Basic Information
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                Product Title *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value,
                    slug: slugify(e.target.value),
                  })
                }
                placeholder="e.g. Kashmiri Red Chili Powder"
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white text-[#111111]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                URL Slug <span className="normal-case font-normal text-[#9E9EA0]">(auto-generated)</span>
              </label>
              <input
                readOnly
                tabIndex={-1}
                value={form.slug}
                placeholder="kashmiri-red-chili-powder"
                className="w-full px-3.5 py-2.5 bg-[#F5F5F5] border border-[#E5E5E5] rounded-xl text-xs bg-gray-100 text-[#707072] font-mono cursor-not-allowed select-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                Category
              </label>
              <select
                value={form.category_id}
                onChange={(e) =>
                  setForm({ ...form, category_id: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white text-[#111111] cursor-pointer"
              >
                <option value="">-- Select Category --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 sm:mt-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Short Description
            </label>
            <input
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Crisp one-sentence summary for catalog cards..."
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white text-[#111111]"
            />
          </div>

          <div className="mt-4 sm:mt-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Detailed Description & Origin
            </label>
            <textarea
              value={form.long_description}
              onChange={(e) =>
                setForm({ ...form, long_description: e.target.value })
              }
              rows={4}
              placeholder="Tell customers about the aroma, grinding technique, origins in Malegaon, recipe pairings, and spice purity..."
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white text-[#111111] resize-none leading-relaxed"
            />
          </div>
        </div>

        {/* Section 2: Media Gallery */}
        <div className="bg-white rounded-2xl border border-[#EAEAEA] shadow-sm p-6 sm:p-7">
          <div className="flex items-center gap-2 mb-5 pb-3 border-b border-[#EAEAEA]">
            <Upload className="w-4 h-4 text-[#111111]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
              Product Photography
            </h2>
          </div>

          {imagePreviews.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {imagePreviews.map((src, i) => (
                <div
                  key={i}
                  className="relative aspect-square rounded-xl overflow-hidden bg-[#F5F5F5] border border-[#EAEAEA] group"
                >
                  <img
                    src={src}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(i)}
                    className="absolute top-2 right-2 w-7 h-7 bg-[#111111]/80 hover:bg-[#D30005] text-white rounded-full flex items-center justify-center transition shadow-md"
                    title="Remove photo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#CACACB] hover:border-[#111111] rounded-2xl py-8 px-4 cursor-pointer bg-[#F9F9F9] hover:bg-[#F5F5F5] transition text-center">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E5E5] flex items-center justify-center mb-2 shadow-sm">
              <Upload className="w-5 h-5 text-[#4B4B4D]" />
            </div>
            <p className="text-xs font-semibold text-[#111111]">
              Click or drag to upload photos
            </p>
            <p className="text-[11px] text-[#707072] mt-0.5">
              PNG, JPG, WEBP up to 10MB each
            </p>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              className="hidden"
            />
          </label>
        </div>

        {/* Section 3: Variants */}
        <div className="bg-white rounded-2xl border border-[#EAEAEA] shadow-sm p-6 sm:p-7">
          <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#EAEAEA]">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#111111]" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
                Weight & Price Variants
              </h2>
            </div>
            <button
              type="button"
              onClick={addVariant}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#111111] bg-[#F5F5F5] hover:bg-[#EAEAEA] border border-[#E5E5E5] rounded-lg transition btn-press-active"
            >
              <Plus className="w-3.5 h-3.5" /> Add Size
            </button>
          </div>

          <div className="mb-4">
            <PhoneScannerPanel
              mode="capture"
              buttonLabel="Scan Existing Barcode with Phone"
              captureTarget={{
                productName: form.name || "New Product",
                currentLabel:
                  variants[scanTargetIdx]?.weight_label ||
                  `Variant #${scanTargetIdx + 1}`,
                nextLabel:
                  scanTargetIdx + 1 < variants.length
                    ? variants[scanTargetIdx + 1]?.weight_label ||
                      `Variant #${scanTargetIdx + 2}`
                    : undefined,
                currentIndex: scanTargetIdx,
                totalCount: variants.length,
              }}
              onCaptureCode={(code) => {
                setVariants((prev) =>
                  prev.map((v, idx) =>
                    idx === scanTargetIdx ? { ...v, barcode: code } : v
                  )
                );
                const currLabel =
                  variants[scanTargetIdx]?.weight_label ||
                  `Variant #${scanTargetIdx + 1}`;
                const nextIdx =
                  scanTargetIdx + 1 < variants.length ? scanTargetIdx + 1 : scanTargetIdx;
                if (nextIdx !== scanTargetIdx) {
                  setScanTargetIdx(nextIdx);
                  toast.success(
                    `Saved ${code} for ${currLabel} → Next: ${
                      variants[nextIdx]?.weight_label || `Variant #${nextIdx + 1}`
                    }`
                  );
                } else {
                  toast.success(`Saved ${code} for ${currLabel} (All variants scanned!)`);
                }
              }}
              onDirectCode={(code) => {
                setVariants((prev) =>
                  prev.map((v, idx) =>
                    idx === scanTargetIdx ? { ...v, barcode: code } : v
                  )
                );
                if (scanTargetIdx + 1 < variants.length) {
                  setScanTargetIdx(scanTargetIdx + 1);
                }
                toast.success(`Set barcode ${code}`);
              }}
            />
          </div>

          <div className="space-y-3">
            {variants.map((v, i) => (
              <div
                key={i}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-3 rounded-xl bg-[#F9F9F9] border border-[#EAEAEA]"
              >
                <div className="flex-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#707072] mb-1">
                    Weight / Package Size
                  </label>
                  <input
                    value={v.weight_label}
                    onChange={(e) =>
                      updateVariant(i, "weight_label", e.target.value)
                    }
                    placeholder="e.g. 100g / 250g / 1kg"
                    className="w-full px-3 py-2 bg-white border border-[#E5E5E5] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] text-[#111111] font-mono text-xs"
                  />
                </div>

                <div className="flex-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#707072] mb-1">
                    Price (INR ₹)
                  </label>
                  <input
                    type="number"
                    value={v.price}
                    onChange={(e) =>
                      updateVariant(i, "price", e.target.value)
                    }
                    placeholder="e.g. 120"
                    className="w-full px-3 py-2 bg-white border border-[#E5E5E5] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] text-[#111111]"
                  />
                </div>

                <div className="w-full sm:w-28">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#707072] mb-1">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={v.stock_quantity}
                    onChange={(e) =>
                      updateVariant(i, "stock_quantity", e.target.value)
                    }
                    placeholder="50"
                    className="w-full px-3 py-2 bg-white border border-[#E5E5E5] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] text-[#111111]"
                  />
                </div>

                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#707072]">
                      Barcode / SKU
                    </label>
                    <button
                      type="button"
                      onClick={() => setScanTargetIdx(i)}
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        scanTargetIdx === i
                          ? "bg-[#111111] text-white"
                          : "bg-[#EAEAEA] text-[#4B4B4D] hover:bg-[#D4D4D4]"
                      }`}
                    >
                      {scanTargetIdx === i ? "Scan Target" : "Set Target"}
                    </button>
                  </div>
                  <input
                    value={v.barcode}
                    onFocus={() => setScanTargetIdx(i)}
                    onChange={(e) =>
                      updateVariant(i, "barcode", e.target.value)
                    }
                    placeholder={
                      form.name || form.slug
                        ? generateVariantBarcode(form.slug || form.name, v.weight_label)
                        : "Scan or leave blank to auto-generate"
                    }
                    className="w-full px-3 py-2 bg-white border border-[#E5E5E5] rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#111111] text-[#111111]"
                  />
                </div>

                <div className="flex items-end justify-end sm:pt-4">
                  <button
                    type="button"
                    onClick={() => removeVariant(i)}
                    className="p-2.5 rounded-lg text-[#707072] hover:text-[#D30005] hover:bg-red-50 transition"
                    title="Remove variant"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Product Flags */}
        <div className="bg-white rounded-2xl border border-[#EAEAEA] shadow-sm p-6 sm:p-7">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111] mb-4 pb-3 border-b border-[#EAEAEA]">
            Product Flags & Availability
          </h2>
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2.5 text-sm font-medium text-[#111111] cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_in_stock}
                onChange={(e) => setForm({ ...form, is_in_stock: e.target.checked })}
                className="w-4 h-4 accent-[#111111]"
              />
              In Stock (Available for Purchase)
            </label>
            <label className="flex items-center gap-2.5 text-sm font-medium text-[#111111] cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_bestseller}
                onChange={(e) => setForm({ ...form, is_bestseller: e.target.checked })}
                className="w-4 h-4 accent-[#111111]"
              />
              Mark as Bestseller
            </label>
            <label className="flex items-center gap-2.5 text-sm font-medium text-[#111111] cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                className="w-4 h-4 accent-[#111111]"
              />
              Featured on Homepage
            </label>
          </div>
        </div>

        {/* Product Specifications */}
        <ProductSpecsFields specs={specs} onChange={setSpecs} />

        {/* Action Controls */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-3 pb-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-full sm:w-auto px-5 py-2.5 border border-[#E5E5E5] text-[#4B4B4D] hover:bg-[#F5F5F5] text-xs font-semibold rounded-xl transition text-center"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl transition shadow-sm btn-press-active disabled:opacity-70"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin text-white" />}
            {saving ? "Publishing..." : "Create Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
