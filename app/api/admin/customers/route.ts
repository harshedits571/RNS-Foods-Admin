import { NextResponse } from "next/server";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { requireAdminSession } from "@/lib/auth/admin-guard";

type CustomerAggregate = {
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

export async function GET(request: Request) {
  const authCheck = await requireAdminSession();
  if (!authCheck.ok) return authCheck.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim();
    const cleanOrderId = search.replace(/^#/, "");

    let ordersToProcess: any[] = [];
    let matchedOrderId: string | null = null;

    // 1. If searching by Order Number (e.g. 00001), look up that order directly first!
    if (cleanOrderId && /^[0-9]{4,8}$/.test(cleanOrderId)) {
      const directSnap = await getDoc(doc(db, "orders", cleanOrderId));
      if (directSnap.exists()) {
        const ord = { id: directSnap.id, ...directSnap.data() } as any;
        matchedOrderId = ord.id;
        // Now fetch ALL orders for this exact customer (by user_id or phone)
        if (ord.user_id) {
          const custSnap = await getDocs(
            query(collection(db, "orders"), where("user_id", "==", ord.user_id))
          );
          ordersToProcess = custSnap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));
        } else if (ord.phone) {
          const custSnap = await getDocs(
            query(collection(db, "orders"), where("phone", "==", ord.phone))
          );
          ordersToProcess = custSnap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));
        } else {
          ordersToProcess = [ord];
        }
      }
    }

    // 2. Otherwise fetch recent orders (capped to avoid unbounded reads) and aggregate by customer
    if (ordersToProcess.length === 0 && !matchedOrderId) {
      const snap = await getDocs(
        query(
          collection(db, "orders"),
          orderBy("created_at", "desc"),
          limit(search ? 300 : 100)
        )
      );
      ordersToProcess = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    }

    const map = new Map<string, CustomerAggregate>();
    ordersToProcess
      .sort((a, b) =>
        String(b.created_at || "").localeCompare(String(a.created_at || ""))
      )
      .forEach((o) => {
        const key = o.user_id || o.phone || o.email || o.id;
        const addrStr = o.address
          ? `${o.address.street || ""}, ${o.address.city || ""}, ${o.address.state || ""} - ${o.address.pincode || ""}`
          : "";
        const existing = map.get(key);
        if (!existing) {
          map.set(key, {
            key,
            user_id: o.user_id || null,
            name: o.customer_name || "Customer",
            phone: o.phone || "",
            email: o.email || "",
            addresses: addrStr ? [addrStr] : [],
            total_orders: 1,
            total_spent:
              o.status !== "cancelled" ? Number(o.total_amount) || 0 : 0,
            last_order_at: o.created_at || "",
            matched_order_id: matchedOrderId,
            orders: [o],
          });
        } else {
          existing.total_orders += 1;
          if (o.status !== "cancelled") {
            existing.total_spent += Number(o.total_amount) || 0;
          }
          if (addrStr && !existing.addresses.includes(addrStr)) {
            existing.addresses.push(addrStr);
          }
          existing.orders.push(o);
        }
      });

    let customers = Array.from(map.values());
    if (search && !matchedOrderId) {
      const qLower = search.toLowerCase();
      customers = customers.filter(
        (c) =>
          c.name.toLowerCase().includes(qLower) ||
          c.phone.toLowerCase().includes(qLower) ||
          c.email.toLowerCase().includes(qLower) ||
          c.orders.some((o) => o.id.toLowerCase().includes(qLower))
      );
    }

    return NextResponse.json(customers);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
