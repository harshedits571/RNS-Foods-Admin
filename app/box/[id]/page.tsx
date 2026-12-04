import { doc, getDoc } from "firebase/firestore";
import { redirect } from "next/navigation";
import { db } from "@/lib/firebase/config";
import { requireAdminSession } from "@/lib/auth/admin-guard";

export const dynamic = "force-dynamic";

export default async function BoxDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) {
    redirect("/login");
  }
  const { id } = await params;
  const snap = await getDoc(doc(db, "orders", id));

  if (!snap.exists()) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 max-w-md w-full text-center">
          <h1 className="text-lg font-bold text-[#111111]">Order #{id} Not Found</h1>
        </div>
      </div>
    );
  }

  const order = snap.data();
  const items: any[] = Array.isArray(order.items) ? order.items : [];
  const addr = order.address
    ? [
        order.address.street,
        order.address.landmark,
        order.address.city,
        order.address.state,
        order.address.pincode,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <div className="min-h-screen bg-[#FAFAFA] p-4 sm:p-6">
      <div className="max-w-lg mx-auto bg-white border border-[#EAEAEA] rounded-2xl shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#F0F0F0] pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#707072]">
              RNRFoods Box Details
            </p>
            <h1 className="text-xl font-bold font-mono text-[#111111]">
              Order #{id}
            </h1>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#111111] text-white text-[10px] font-bold uppercase">
            {String(order.status || "confirmed").replace(/_/g, " ")}
          </span>
        </div>

        <div className="space-y-1 text-sm">
          <p className="font-bold text-[#111111]">{order.customer_name}</p>
          <p className="text-xs text-[#4B4B4D]">{addr}</p>
          <p className="text-xs font-semibold text-[#111111]">Ph: {order.phone}</p>
        </div>

        <div className="border-t border-[#F0F0F0] pt-3 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#707072]">
            Items in Box ({items.length})
          </p>
          <div className="divide-y divide-[#F0F0F0] border border-[#EAEAEA] rounded-xl">
            {items.map((it, i) => (
              <div
                key={i}
                className="flex items-center justify-between px-3.5 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-[#111111]">{it.name}</p>
                  {it.weight && (
                    <p className="text-[#707072]">{it.weight}</p>
                  )}
                </div>
                <span className="font-bold text-[#111111] bg-[#F5F5F5] px-2.5 py-1 rounded-lg">
                  × {it.quantity}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
