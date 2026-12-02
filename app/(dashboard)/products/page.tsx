"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Package, Loader2, Search, Filter, X, QrCode, CheckCircle2 } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import Link from "next/link";
import { useRouter } from "next/navigation";
import DeleteConfirmModal from "@/components/admin/DeleteConfirmModal";
import Image from "next/image";
import PhoneScannerPanel, {
  type ScannedItemEvent,
} from "@/components/admin/PhoneScannerPanel";
import {
  DEFAULT_STICKER_CONFIG,
  STICKER_PRESETS,
  findProductVariantByBarcode,
  getEffectiveVariantBarcode,
  openPrintableBarcodeLabels,
  type BarcodeLabelItem,
  type StickerLayoutConfig,
} from "@/lib/barcode";

type Product = {
  id: string;
  name: string;
  slug: string;
  images: string[];
  created_at: string;
  total_stock?: number;
  is_bestseller?: boolean;
  is_in_stock?: boolean;
  categories: { name: string } | null;
  product_variants: { count: number }[];
  variants?: {
    weight_label: string;
    price: number;
    stock_quantity?: number;
    barcode?: string;
  }[];
};

type Category = { id: string; name: string };

function LazyProductImage({
  src,
  alt,
}: {
  src: string | undefined;
  alt: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  if (!src || error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#F5F5F5]">
        <Package className="w-5 h-5 text-[#9E9EA0]" />
      </div>
    );
  }

  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 bg-[#F5F5F5] animate-pulse rounded-xl" />
      )}
      <Image
        src={src}
        alt={alt}
        fill
        sizes="(max-width: 640px) 44px, 48px"
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        className={`object-cover transition-opacity duration-300 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </>
  );
}

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("");
  const [stockScan, setStockScan] = useState<{
    product_id: string;
    product_name: string;
    weight_label: string;
    variant_index: number;
    current_stock: number;
    add_qty: string;
  } | null>(null);
  const [savingStock, setSavingStock] = useState(false);

  const handleStockInScan = useCallback((item: ScannedItemEvent) => {
    setStockScan({
      product_id: item.product_id,
      product_name: item.product_name,
      weight_label: item.weight_label,
      variant_index: item.variant_index,
      current_stock: item.stock_quantity,
      add_qty: String(item.quantity || 1),
    });
    toast.success(`Scanned for Stock-In: ${item.product_name} (${item.weight_label})`);
  }, []);

  const handleDirectStockCode = useCallback(
    (code: string) => {
      const match = findProductVariantByBarcode(products, code);
      if (!match) {
        toast.error(`No product found for barcode: ${code}`);
        return;
      }
      setStockScan({
        product_id: match.product.id,
        product_name: match.product.name,
        weight_label: match.variant.weight_label,
        variant_index: match.variantIndex,
        current_stock: Number(match.variant.stock_quantity) || 0,
        add_qty: "1",
      });
      toast.success(`Matched: ${match.product.name} (${match.variant.weight_label})`);
    },
    [products]
  );

  const handleApplyStockIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockScan) return;
    const addAmount = parseInt(stockScan.add_qty || "0", 10);
    if (!Number.isFinite(addAmount) || addAmount <= 0) {
      toast.error("Enter a valid quantity to add");
      return;
    }

    setSavingStock(true);
    try {
      const target = products.find((p) => p.id === stockScan.product_id);
      const variants = Array.isArray(target?.variants) ? [...target.variants] : [];
      if (!variants[stockScan.variant_index]) {
        throw new Error("Product variant not found");
      }

      const nextQty =
        (Number(variants[stockScan.variant_index].stock_quantity) || 0) + addAmount;
      variants[stockScan.variant_index] = {
        ...variants[stockScan.variant_index],
        stock_quantity: nextQty,
      };

      const res = await fetch(`/api/admin/products/${stockScan.product_id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variants, is_in_stock: true }),
      });
      if (!res.ok) throw new Error("Failed to update stock");

      toast.success(
        `Added +${addAmount} to ${stockScan.product_name} (${stockScan.weight_label}). New stock: ${nextQty}`
      );
      setStockScan(null);
      await loadProducts(filterCat, search);
    } catch (err: any) {
      toast.error(err?.message || "Failed to update stock");
    } finally {
      setSavingStock(false);
    }
  };

  const [showQrModal, setShowQrModal] = useState(false);
  const [qrConfig, setQrConfig] = useState<StickerLayoutConfig>(
    DEFAULT_STICKER_CONFIG
  );
  const [qrBatches, setQrBatches] = useState<
    { id: string; product_name: string; batch_no: string; expiry_date: string }[]
  >([]);
  const [qrRows, setQrRows] = useState<
    (BarcodeLabelItem & { selected: boolean; copies: number })[]
  >([]);

  const handlePrintAllLabels = async () => {
    const rows: (BarcodeLabelItem & { selected: boolean; copies: number })[] = [];
    for (const p of products) {
      const variants = Array.isArray(p.variants) ? p.variants : [];
      for (const v of variants) {
        rows.push({
          productId: p.id,
          productName: p.name,
          weightLabel: v.weight_label,
          price: Number(v.price) || 0,
          barcode: getEffectiveVariantBarcode(p, v),
          batchNo: "",
          expiryDate: "",
          selected: true,
          copies: 1,
        });
      }
    }
    if (rows.length === 0) {
      toast.error("No product variants found to print");
      return;
    }
    setQrRows(rows);
    setShowQrModal(true);
    fetch("/api/admin/batches")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        if (Array.isArray(d)) setQrBatches(d);
      })
      .catch(() => {});
  };

  const handleGenerateQrSheet = async () => {
    const selected = qrRows.filter((r) => r.selected && r.copies > 0);
    if (selected.length === 0) {
      toast.error("Select at least one product variant to print");
      return;
    }
    const ok = await openPrintableBarcodeLabels(selected, qrConfig);
    if (!ok) {
      toast.error("Please allow popups in your browser to open the sticker sheet");
    }
  };

  const loadCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/categories");
      const cats = await res.json();
      if (Array.isArray(cats)) {
        setCategories(cats.map((c: any) => ({ id: c.id, name: c.name })));
      }
    } catch {
      // ignore
    }
  }, []);

  const loadProducts = useCallback(
    async (catId: string, searchTerm: string, silent = false) => {
      if (!silent) setLoading(true);
      try {
        let url = "/api/admin/products";
        const params = new URLSearchParams();
        if (catId && catId !== "all") {
          params.append("category", catId);
        }
        if (searchTerm.trim()) {
          params.append("search", searchTerm.trim());
        }
        if (params.toString()) {
          url += `?${params.toString()}`;
        }

        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to load products");
        const data = await res.json();
        setProducts(data || []);
      } catch (error: unknown) {
        if (!silent) {
          toast.error(
            error instanceof Error ? error.message : "Failed to load products",
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    const handler = setTimeout(() => {
      loadProducts(filterCat, search);
    }, 200);

    return () => clearTimeout(handler);
  }, [filterCat, search, loadProducts]);

  useAutoRefresh(() => {
    loadProducts(filterCat, search, true);
  }, 8000);

  const toggleFlag = async (
    e: React.MouseEvent,
    product: Product,
    field: "is_bestseller" | "is_in_stock"
  ) => {
    e.stopPropagation();
    const nextValue =
      field === "is_in_stock"
        ? product.is_in_stock === false
        : !product.is_bestseller;
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextValue }),
      });
      if (!res.ok) throw new Error();
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, [field]: nextValue } : p
        )
      );
      toast.success("Product updated");
    } catch {
      toast.error("Failed to update product");
    }
  };

  const openDeleteModal = (id: string) => {
    setPendingDeleteId(id);
    setDeleteModalOpen(true);
  };

  const handleDeleteCancel = () => {
    if (isDeleting) return;
    setDeleteModalOpen(false);
    setPendingDeleteId(null);
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDeleteId) return;
    setIsDeleting(true);
    setDeleteId(pendingDeleteId);
    try {
      const res = await fetch(`/api/admin/products/${pendingDeleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete product");
      toast.success("Product deleted successfully");
      setProducts((prev) => prev.filter((p) => p.id !== pendingDeleteId));
      setDeleteModalOpen(false);
      setPendingDeleteId(null);
    } catch (error: unknown) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete product",
      );
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
            Product Catalog
          </h1>
          <p className="text-sm text-[#707072] mt-0.5">
            Manage your spice powders, boxes, and weight variant pricing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handlePrintAllLabels}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white hover:bg-[#F5F5F5] border border-[#E5E5E5] text-[#111111] text-xs font-semibold rounded-xl transition shadow-sm flex-1 sm:flex-initial"
          >
            <QrCode className="w-4 h-4" /> Print QR Labels
          </button>
          <Link
            href="/products/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold rounded-xl transition shadow-sm btn-press-active flex-1 sm:flex-initial"
          >
            <Plus className="w-4 h-4" /> Add Product
          </Link>
        </div>
      </div>

      {/* Phone Scanner for Stock-In */}
      <div className="space-y-3">
        <PhoneScannerPanel
          mode="stock_in"
          onScanItem={handleStockInScan}
          onDirectCode={handleDirectStockCode}
        />

        {stockScan && (
          <form
            onSubmit={handleApplyStockIn}
            className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                Scanned Product (Stock-In)
              </p>
              <p className="text-sm font-bold text-[#111111]">
                {stockScan.product_name} ({stockScan.weight_label})
              </p>
              <p className="text-xs text-[#4B4B4D]">
                Current stock: <strong>{stockScan.current_stock}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-[#111111]">
                Add Qty:
              </label>
              <input
                type="number"
                min={1}
                autoFocus
                value={stockScan.add_qty}
                onChange={(e) =>
                  setStockScan({ ...stockScan, add_qty: e.target.value })
                }
                className="w-24 px-3 py-2 bg-white border border-emerald-300 rounded-xl text-sm font-bold text-[#111111] focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                type="submit"
                disabled={savingStock}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition disabled:opacity-60"
              >
                {savingStock ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                Add Stock
              </button>
              <button
                type="button"
                onClick={() => setStockScan(null)}
                className="p-2 text-[#707072] hover:text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Filter Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9E9EA0]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by title..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] text-[#111111] placeholder:text-[#9E9EA0] shadow-sm"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#9E9EA0] hover:text-[#111111]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] text-[#111111] shadow-sm appearance-none cursor-pointer pr-8"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#9E9EA0] pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Products Table Card */}
      <div className="bg-white rounded-2xl border border-[#EAEAEA] shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-7 h-7 animate-spin text-[#111111]" />
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-[#F5F5F5] flex items-center justify-center mb-3">
              <Package className="w-6 h-6 text-[#9E9EA0]" />
            </div>
            <p className="text-sm font-semibold text-[#111111]">
              {search ? "No matching products found" : "No products in catalog yet"}
            </p>
            <p className="text-xs text-[#707072] mt-1 max-w-sm">
              {search
                ? "Try searching for a different keyword or reset your filter."
                : "Add your first spice product to start selling across India."}
            </p>
            {search ? (
              <button
                onClick={() => setSearch("")}
                className="mt-4 px-4 py-2 border border-[#E5E5E5] text-[#111111] text-xs font-semibold rounded-xl hover:bg-[#F5F5F5] transition"
              >
                Clear Search Filter
              </button>
            ) : (
              <Link
                href="/products/new"
                className="mt-4 px-4 py-2 bg-[#111111] text-white text-xs font-semibold rounded-xl hover:bg-[#222222] transition"
              >
                + Add First Product
              </Link>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#EAEAEA] bg-[#FAFAFA] text-[11px] font-bold text-[#707072] uppercase tracking-wider">
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="hidden sm:table-cell px-5 py-3.5">Stock / Variants</th>
                  <th className="hidden md:table-cell px-5 py-3.5">Flags</th>
                  <th className="text-right px-5 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F0F0]">
                {products.map((p) => (
                  <tr
                    key={p.id}
                    className="hover:bg-[#FAFAFA] transition-colors cursor-pointer group"
                    onClick={() => router.push(`/products/${p.id}/edit`)}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#F5F5F5] border border-[#EAEAEA] overflow-hidden flex-shrink-0 group-hover:border-[#111111] transition-all">
                          <LazyProductImage
                            src={p.images?.[0]}
                            alt={p.name}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#111111] group-hover:text-[#D30005] transition-colors truncate max-w-[160px] sm:max-w-none">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-[#9E9EA0] font-mono truncate max-w-[160px] sm:max-w-none mt-0.5">
                            /{p.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 bg-[#F5F5F5] text-[#111111] text-xs font-medium rounded-full border border-[#EAEAEA] whitespace-nowrap">
                        {p.categories?.name ?? "Uncategorized"}
                      </span>
                    </td>
                    <td className="hidden sm:table-cell px-5 py-4">
                      <div className="text-xs font-semibold text-[#111111]">
                        {p.total_stock ?? 0} units
                      </div>
                      <div className="text-[11px] text-[#707072]">
                        {p.product_variants?.[0]?.count ?? 0} variants
                      </div>
                    </td>
                    <td className="hidden md:table-cell px-5 py-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={(e) => toggleFlag(e, p, "is_in_stock")}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition ${
                            p.is_in_stock !== false
                              ? "bg-emerald-50 text-[#007D48] border-emerald-200"
                              : "bg-red-50 text-[#D30005] border-red-200"
                          }`}
                        >
                          {p.is_in_stock !== false ? "In Stock" : "Out of Stock"}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => toggleFlag(e, p, "is_bestseller")}
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border transition ${
                            p.is_bestseller
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-[#F5F5F5] text-[#707072] border-[#E5E5E5]"
                          }`}
                        >
                          {p.is_bestseller ? "★ Bestseller" : "Standard"}
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/products/${p.id}/edit`}
                          className="p-2 rounded-lg text-[#707072] hover:text-[#111111] hover:bg-[#F5F5F5] transition"
                          onClick={(e) => e.stopPropagation()}
                          title="Edit Product"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openDeleteModal(p.id);
                          }}
                          disabled={deleteId === p.id}
                          className="p-2 rounded-lg text-[#707072] hover:text-[#D30005] hover:bg-red-50 transition disabled:opacity-50"
                          title="Delete Product"
                        >
                          {deleteId === p.id ? (
                            <Loader2 className="w-4 h-4 animate-spin text-[#D30005]" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* QR Sticker Sheet Customizer Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 space-y-5 shadow-xl my-8">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F0F0]">
              <div>
                <h2 className="text-base font-bold text-[#111111]">
                  Customize &amp; Print QR Sticker Sheet
                </h2>
                <p className="text-xs text-[#707072]">
                  Choose your sticker paper pack (65, 48, 24, or custom), QR-only or compact batch info, and copies per product.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="p-1 text-[#707072] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sheet Presets */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { key: "65", title: "65 Labels / Sheet", sub: "5 × 13 (38×21mm)" },
                  { key: "48", title: "48 Labels / Sheet", sub: "4 × 12 (48×22mm)" },
                  { key: "24", title: "24 Labels / Sheet", sub: "3 × 8 (64×34mm)" },
                  { key: "custom", title: "Custom Layout", sub: "Any cols & size" },
                ] as const
              ).map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    if (p.key === "custom") {
                      setQrConfig((c) => ({ ...c, preset: "custom" }));
                    } else {
                      setQrConfig((c) => ({
                        ...c,
                        ...STICKER_PRESETS[p.key],
                      }));
                    }
                  }}
                  className={`p-3 rounded-xl border text-left transition ${
                    qrConfig.preset === p.key
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-[#F9F9F9] border-[#E5E5E5] text-[#111111]"
                  }`}
                >
                  <div className="text-xs font-bold">{p.title}</div>
                  <div className="text-[10px] opacity-75 mt-0.5">{p.sub}</div>
                </button>
              ))}
            </div>

            {/* Grid & Dimensions */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 bg-[#F9F9F9] p-3 rounded-xl border border-[#EAEAEA]">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Columns
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={qrConfig.columns}
                  onChange={(e) =>
                    setQrConfig({
                      ...qrConfig,
                      preset: "custom",
                      columns: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Rows
                </label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={qrConfig.rows}
                  onChange={(e) =>
                    setQrConfig({
                      ...qrConfig,
                      preset: "custom",
                      rows: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Height (mm)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={10}
                  value={qrConfig.labelHeightMm}
                  onChange={(e) =>
                    setQrConfig({
                      ...qrConfig,
                      preset: "custom",
                      labelHeightMm: Math.max(10, Number(e.target.value) || 20),
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  QR Size (px)
                </label>
                <input
                  type="number"
                  min={28}
                  max={140}
                  value={qrConfig.qrSizePx}
                  onChange={(e) =>
                    setQrConfig({
                      ...qrConfig,
                      qrSizePx: Math.max(28, Number(e.target.value) || 54),
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Top Pad (mm)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={qrConfig.pageMarginTopMm}
                  onChange={(e) =>
                    setQrConfig({
                      ...qrConfig,
                      pageMarginTopMm: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Side Pad (mm)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={qrConfig.pageMarginLeftMm}
                  onChange={(e) =>
                    setQrConfig({
                      ...qrConfig,
                      pageMarginLeftMm: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#707072] mb-1">
                  Col Gap (mm)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={qrConfig.colGapMm}
                  onChange={(e) =>
                    setQrConfig({
                      ...qrConfig,
                      colGapMm: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs"
                />
              </div>
            </div>

            {/* Display Options */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex rounded-xl border border-[#E5E5E5] overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setQrConfig({ ...qrConfig, displayMode: "qr_with_info" })
                  }
                  className={`px-3 py-1.5 font-semibold ${
                    qrConfig.displayMode === "qr_with_info"
                      ? "bg-[#111111] text-white"
                      : "bg-white text-[#555]"
                  }`}
                >
                  QR + Info on Right
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setQrConfig({ ...qrConfig, displayMode: "qr_only" })
                  }
                  className={`px-3 py-1.5 font-semibold ${
                    qrConfig.displayMode === "qr_only"
                      ? "bg-[#111111] text-white"
                      : "bg-white text-[#555]"
                  }`}
                >
                  QR Only
                </button>
              </div>

              {qrConfig.displayMode === "qr_with_info" && (
                <>
                  {(
                    [
                      { key: "showProductName", label: "Name" },
                      { key: "showWeightPrice", label: "Weight & ₹" },
                      { key: "showBatch", label: "Batch No" },
                      { key: "showExpiry", label: "Expiry" },
                      { key: "showBarcodeText", label: "SKU Code" },
                    ] as const
                  ).map((opt) => (
                    <label
                      key={opt.key}
                      className="inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={qrConfig[opt.key]}
                        onChange={(e) =>
                          setQrConfig({
                            ...qrConfig,
                            [opt.key]: e.target.checked,
                          })
                        }
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </>
              )}

              <label className="inline-flex items-center gap-1.5 cursor-pointer ml-auto">
                <input
                  type="checkbox"
                  checked={qrConfig.showBorder}
                  onChange={(e) =>
                    setQrConfig({ ...qrConfig, showBorder: e.target.checked })
                  }
                />
                <span>Show Cut Border</span>
              </label>
            </div>

            {/* Variants & Batch Assignment Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setQrRows((prev) =>
                        prev.map((r) => ({ ...r, selected: true }))
                      )
                    }
                    className="font-semibold text-[#111111] underline"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setQrRows((prev) =>
                        prev.map((r) => ({ ...r, selected: false }))
                      )
                    }
                    className="font-semibold text-[#707072] underline"
                  >
                    Deselect All
                  </button>
                </div>
                <span className="text-[#707072]">
                  Total:{" "}
                  <strong>
                    {qrRows
                      .filter((r) => r.selected)
                      .reduce((s, r) => s + (r.copies || 0), 0)}
                  </strong>{" "}
                  stickers
                </span>
              </div>

              <div className="max-h-60 overflow-y-auto border border-[#EAEAEA] rounded-xl divide-y divide-[#F3F3F3]">
                {qrRows.map((row, idx) => (
                  <div
                    key={`${row.productId}-${row.weightLabel}-${idx}`}
                    className="grid grid-cols-12 gap-2 items-center p-2 text-xs"
                  >
                    <div className="col-span-5 flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={row.selected}
                        onChange={(e) =>
                          setQrRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, selected: e.target.checked } : r
                            )
                          )
                        }
                      />
                      <span className="font-semibold truncate">
                        {row.productName}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[#F3F3F3] text-[10px] font-bold shrink-0">
                        {row.weightLabel}
                      </span>
                    </div>

                    <div className="col-span-3">
                      <select
                        value=""
                        onChange={(e) => {
                          const b = qrBatches.find((x) => x.id === e.target.value);
                          if (!b) return;
                          setQrRows((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    batchNo: b.batch_no,
                                    expiryDate: b.expiry_date,
                                  }
                                : r
                            )
                          );
                        }}
                        className="w-full px-2 py-1 border border-[#E5E5E5] rounded-lg text-[11px] bg-white"
                      >
                        <option value="">Pick Batch...</option>
                        {qrBatches
                          .filter((b) =>
                            b.product_name
                              .toLowerCase()
                              .includes(row.productName.toLowerCase())
                          )
                          .map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.batch_no} ({b.expiry_date})
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="col-span-2">
                      <input
                        type="text"
                        placeholder="Batch No"
                        value={row.batchNo || ""}
                        onChange={(e) =>
                          setQrRows((prev) =>
                            prev.map((r, i) =>
                              i === idx ? { ...r, batchNo: e.target.value } : r
                            )
                          )
                        }
                        className="w-full px-2 py-1 border border-[#E5E5E5] rounded-lg text-[11px] font-mono"
                      />
                    </div>

                    <div className="col-span-2 flex items-center gap-1">
                      <span className="text-[10px] text-[#707072]">Qty</span>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={row.copies}
                        onChange={(e) =>
                          setQrRows((prev) =>
                            prev.map((r, i) =>
                              i === idx
                                ? {
                                    ...r,
                                    copies: Math.max(
                                      1,
                                      parseInt(e.target.value || "1", 10) || 1
                                    ),
                                  }
                                : r
                            )
                          )
                        }
                        className="w-full px-2 py-1 border border-[#E5E5E5] rounded-lg text-[11px] text-center"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F0F0]">
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="px-4 py-2 text-xs font-semibold border border-[#E5E5E5] rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGenerateQrSheet}
                className="px-5 py-2 text-xs font-bold bg-[#111111] text-white rounded-xl inline-flex items-center gap-1.5"
              >
                <QrCode className="w-4 h-4" /> Generate Printable Sticker Sheet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={deleteModalOpen}
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
        title="Delete Product"
        description="Are you sure you want to delete this product? All variants and photos will be permanently removed from the store."
        isDeleting={isDeleting}
      />
    </div>
  );
}
