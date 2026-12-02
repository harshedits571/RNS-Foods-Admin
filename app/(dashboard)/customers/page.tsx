"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Users,
  Search,
  Phone,
  Mail,
  MapPin,
  Loader2,
  ShoppingBag,
  IndianRupee,
  Tag,
  X,
  Clock,
} from "lucide-react";
import { formatDate } from "@/lib/utils";
import {
  DEFAULT_BILLING_SETTINGS,
  openPrintableDeliveryLabel,
  type BillingSettings,
} from "@/lib/gst";

type CustomerRecord = {
  key: string;
  user_id: string | null;
  name: string;
  phone: string;
  email: string;
  addresses: string[];
  total_orders: number;
  total_spent: number;
  last_order_at: string;
  matched_order_id?: string | null;
  orders: any[];
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("search") || "";
  });
  const [selected, setSelected] = useState<CustomerRecord | null>(null);
  const [billingSettings, setBillingSettings] = useState<BillingSettings>(
    DEFAULT_BILLING_SETTINGS
  );

  const loadCustomers = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const url = q.trim()
        ? `/api/admin/customers?search=${encodeURIComponent(q.trim())}`
        : "/api/admin/customers";
      const [res, bRes] = await Promise.all([
        fetch(url),
        fetch("/api/admin/billing/settings"),
      ]);
      const data = await res.json();
      if (Array.isArray(data)) {
        setCustomers(data);
        if (q.trim() && data.length === 1 && data[0].matched_order_id) {
          setSelected(data[0]);
        }
      }
      const bData = await bRes.json();
      if (bData && !bData.error) setBillingSettings(bData);
    } catch {
      toast.error("Failed to load customers");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => loadCustomers(search), 250);
    return () => clearTimeout(t);
  }, [search, loadCustomers]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
          Customers &amp; Order History
        </h1>
        <p className="text-sm text-[#707072]">
          Search by customer name, phone, or order number (e.g. 00001) and click any customer name for their full history.
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4">
        <div className="relative max-w-lg">
          <Search className="w-4 h-4 text-[#9E9EA0] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Customer Name, Phone, Email, or Order # (e.g. 00001)..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-[#111111]" />
        </div>
      ) : customers.length === 0 ? (
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center">
          <Users className="w-10 h-10 text-[#9E9EA0] mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#111111]">
            No matching customers found
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Customer Directory */}
          <div className="lg:col-span-5 bg-white border border-[#EAEAEA] rounded-2xl overflow-hidden divide-y divide-[#F0F0F0]">
            {customers.map((c) => {
              const active = selected?.key === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setSelected(c)}
                  className={`w-full text-left p-4 transition flex items-start justify-between gap-3 ${
                    active ? "bg-[#111111] text-white" : "hover:bg-[#FAFAFA]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">
                      {c.name}
                    </p>
                    <p
                      className={`text-xs mt-0.5 ${
                        active ? "text-white/75" : "text-[#707072]"
                      }`}
                    >
                      {c.phone} {c.email ? `• ${c.email}` : ""}
                    </p>
                    {c.matched_order_id && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500 text-white">
                        Matched Order #{c.matched_order_id}
                      </span>
                    )}
                  </div>
                  <div className="text-right shrink-0 text-xs">
                    <p className="font-bold">₹{c.total_spent.toLocaleString("en-IN")}</p>
                    <p className={active ? "text-white/75" : "text-[#707072]"}>
                      {c.total_orders} {c.total_orders === 1 ? "order" : "orders"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Customer Full Details & Order History */}
          <div className="lg:col-span-7">
            {!selected ? (
              <div className="bg-white border border-[#EAEAEA] rounded-2xl p-12 text-center text-xs text-[#707072]">
                Click any customer on the left to view their complete contact details, addresses, and full order history.
              </div>
            ) : (
              <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-6">
                <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#F0F0F0]">
                  <div>
                    <h2 className="font-display text-2xl uppercase text-[#111111]">
                      {selected.name}
                    </h2>
                    <div className="flex flex-wrap gap-4 text-xs text-[#4B4B4D] mt-2">
                      <a
                        href={`tel:${selected.phone}`}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#111111] hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" /> {selected.phone}
                      </a>
                      {selected.email && (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5" /> {selected.email}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="p-1.5 text-[#707072] hover:text-[#111111] lg:hidden"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-[#FAFAFA] border border-[#EAEAEA] rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-[#707072]">
                      Total Orders
                    </p>
                    <p className="text-lg font-bold text-[#111111] flex items-center gap-1 mt-0.5">
                      <ShoppingBag className="w-4 h-4" /> {selected.total_orders}
                    </p>
                  </div>
                  <div className="bg-[#FAFAFA] border border-[#EAEAEA] rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-[#707072]">
                      Lifetime Spend
                    </p>
                    <p className="text-lg font-bold text-[#007D48] flex items-center gap-0.5 mt-0.5">
                      <IndianRupee className="w-4 h-4" />
                      {selected.total_spent.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div className="bg-[#FAFAFA] border border-[#EAEAEA] rounded-xl p-3">
                    <p className="text-[10px] font-bold uppercase text-[#707072]">
                      Last Order
                    </p>
                    <p className="text-xs font-bold text-[#111111] mt-1">
                      {selected.last_order_at
                        ? formatDate(selected.last_order_at)
                        : "-"}
                    </p>
                  </div>
                </div>

                {/* Addresses */}
                {selected.addresses.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#9E9EA0]">
                      Saved / Used Delivery Addresses
                    </p>
                    {selected.addresses.map((addr, i) => (
                      <p
                        key={i}
                        className="text-xs text-[#4B4B4D] flex items-start gap-1.5 bg-[#FAFAFA] p-2.5 rounded-xl border border-[#F0F0F0]"
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#707072] shrink-0 mt-0.5" />
                        <span>{addr}</span>
                      </p>
                    ))}
                  </div>
                )}

                {/* Complete Order History */}
                <div className="space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#9E9EA0]">
                    Complete Order History ({selected.orders.length})
                  </p>
                  <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                    {selected.orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="border border-[#EAEAEA] rounded-xl p-4 space-y-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold bg-[#F5F5F5] px-2 py-0.5 rounded">
                              #{ord.id}
                            </span>
                            <span className="capitalize font-semibold px-2 py-0.5 rounded-full bg-[#F5F5F5] text-[#111111]">
                              {ord.status}
                            </span>
                            <span className="text-[#707072] flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDate(ord.created_at)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#111111]">
                              ₹{ord.total_amount}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                openPrintableDeliveryLabel({
                                  orderId: ord.id,
                                  customerName: ord.customer_name,
                                  phone: ord.phone,
                                  address: ord.address,
                                  items: ord.items || [],
                                  totalAmount: ord.total_amount,
                                  notes: ord.notes,
                                  createdAt: ord.created_at,
                                  settings: billingSettings,
                                })
                              }
                              className="p-1.5 bg-[#F5F5F5] hover:bg-[#EAEAEA] rounded-lg"
                              title="Print Delivery Label"
                            >
                              <Tag className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="bg-[#FAFAFA] p-2.5 rounded-lg space-y-1">
                          {(ord.items || []).map((item: any, idx: number) => (
                            <div
                              key={idx}
                              className="flex justify-between text-[#4B4B4D]"
                            >
                              <span>
                                {item.name} ({item.weight}) × {item.quantity}
                              </span>
                              <span className="font-semibold text-[#111111]">
                                ₹{item.price * item.quantity}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
