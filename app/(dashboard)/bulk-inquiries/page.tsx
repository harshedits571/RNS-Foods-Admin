"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Boxes,
  Phone,
  Mail,
  MapPin,
  Trash2,
  Loader2,
  Clock,
  Building2,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import DeleteConfirmModal from "@/components/admin/DeleteConfirmModal";

type BulkInquiry = {
  id: string;
  business_name?: string;
  contact_name: string;
  phone: string;
  email?: string;
  city?: string;
  products_needed: string;
  estimated_quantity?: string;
  message?: string;
  status: string;
  created_at: string;
};

const STATUS_OPTIONS = ["new", "contacted", "quoted", "closed"] as const;

export default function BulkInquiriesPage() {
  const [items, setItems] = useState<BulkInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/bulk-inquiries");
      const data = await res.json();
      if (Array.isArray(data)) setItems(data);
    } catch {
      toast.error("Failed to load bulk inquiries");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/bulk-inquiries/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item))
      );
      toast.success(`Marked as ${status}`);
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!pendingDeleteId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/bulk-inquiries/${pendingDeleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setItems((prev) => prev.filter((i) => i.id !== pendingDeleteId));
      toast.success("Bulk inquiry deleted");
      setDeleteModalOpen(false);
      setPendingDeleteId(null);
    } catch {
      toast.error("Failed to delete inquiry");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
          Bulk & Wholesale Inquiries
        </h1>
        <p className="text-sm text-[#707072]">
          Manage wholesale, restaurant, and distributor bulk order requests.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="w-8 h-8 animate-spin text-[#111111]" />
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center">
          <Boxes className="w-10 h-10 text-[#9E9EA0] mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#111111]">
            No bulk inquiries yet
          </p>
          <p className="text-xs text-[#707072] mt-1">
            Requests submitted from the storefront Bulk Orders page will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((inq) => (
            <div
              key={inq.id}
              className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0F0F0]">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-sm font-bold text-[#111111]">
                    {inq.contact_name}
                  </span>
                  {inq.business_name && (
                    <span className="inline-flex items-center gap-1 text-xs bg-[#F5F5F5] px-2.5 py-1 rounded-lg text-[#4B4B4D]">
                      <Building2 className="w-3 h-3" /> {inq.business_name}
                    </span>
                  )}
                  <span className="text-xs text-[#707072] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDate(inq.created_at)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={inq.status || "new"}
                    onChange={(e) => handleStatusChange(inq.id, e.target.value)}
                    className="px-3 py-1.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs font-semibold capitalize"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingDeleteId(inq.id);
                      setDeleteModalOpen(true);
                    }}
                    className="p-2 text-[#707072] hover:text-[#D30005] hover:bg-red-50 rounded-xl transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5 text-[#4B4B4D]">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#707072]" />
                    <a
                      href={`tel:${inq.phone}`}
                      className="font-semibold text-[#111111] hover:underline"
                    >
                      {inq.phone}
                    </a>
                  </div>
                  {inq.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-[#707072]" />
                      <span>{inq.email}</span>
                    </div>
                  )}
                  {inq.city && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#707072]" />
                      <span>{inq.city}</span>
                    </div>
                  )}
                </div>

                <div className="bg-[#FAFAFA] p-3.5 rounded-xl border border-[#F0F0F0] space-y-1">
                  <p>
                    <span className="font-semibold text-[#111111]">
                      Products:
                    </span>{" "}
                    {inq.products_needed}
                  </p>
                  {inq.estimated_quantity && (
                    <p>
                      <span className="font-semibold text-[#111111]">
                        Quantity:
                      </span>{" "}
                      {inq.estimated_quantity}
                    </p>
                  )}
                  {inq.message && (
                    <p className="text-[#707072] pt-1">{inq.message}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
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
        title="Delete Bulk Inquiry"
        description="Are you sure you want to delete this bulk inquiry?"
        isDeleting={isDeleting}
      />
    </div>
  );
}
