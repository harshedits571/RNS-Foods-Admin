import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "./config";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadImageToFirebase(
  file: File,
  folder: string
): Promise<string> {
  const safeExt = ALLOWED_IMAGE_TYPES[file.type];
  if (!safeExt) {
    throw new Error("Only JPG, PNG, WebP, and GIF images are allowed.");
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image file size must be under 5 MB.");
  }
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, "");
  const path = `${safeFolder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${safeExt}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function getCategoriesWithCounts() {
  const [catSnap, prodSnap] = await Promise.all([
    getDocs(query(collection(db, "categories"), orderBy("created_at", "desc"))),
    getDocs(collection(db, "products")),
  ]);

  const counts = new Map<string, number>();
  prodSnap.docs.forEach((d) => {
    const cid = d.data().category_id;
    if (cid) counts.set(cid, (counts.get(cid) ?? 0) + 1);
  });

  return catSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name ?? "",
      slug: data.slug ?? "",
      image_url: data.image_url ?? null,
      description: data.description ?? null,
      is_active: data.is_active !== false,
      created_at: data.created_at ?? new Date().toISOString(),
      products: [{ count: counts.get(d.id) ?? 0 }],
    };
  });
}

export async function createCategory(payload: {
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
}) {
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, "categories"), {
    ...payload,
    created_at: now,
  });
  return { id: docRef.id, ...payload, created_at: now };
}

export async function updateCategory(
  id: string,
  payload: Record<string, unknown>
) {
  const docRef = doc(db, "categories", id);
  await updateDoc(docRef, payload);
  const updated = await getDoc(docRef);
  return { id: updated.id, ...updated.data() };
}

export async function deleteCategory(id: string) {
  await deleteDoc(doc(db, "categories", id));
}

export async function getProductsWithMeta(opts?: {
  categoryId?: string | null;
  search?: string | null;
}) {
  const [prodSnap, catSnap] = await Promise.all([
    getDocs(query(collection(db, "products"), orderBy("created_at", "desc"))),
    getDocs(collection(db, "categories")),
  ]);

  const catMap = new Map<string, string>();
  catSnap.docs.forEach((d) => catMap.set(d.id, d.data().name ?? ""));

  let items = prodSnap.docs.map((d) => {
    const data = d.data();
    const variants: any[] = Array.isArray(data.variants) ? data.variants : [];
    const total_stock = variants.reduce(
      (sum, v) => sum + (Number(v.stock_quantity) || 0),
      0
    );
    return {
      id: d.id,
      name: data.name ?? "",
      slug: data.slug ?? "",
      description: data.description ?? "",
      long_description: data.long_description ?? "",
      category_id: data.category_id ?? null,
      images: Array.isArray(data.images) ? data.images : [],
      variants,
      total_stock,
      is_bestseller: Boolean(data.is_bestseller),
      is_featured: Boolean(data.is_featured),
      is_in_stock: data.is_in_stock !== false,
      created_at: data.created_at ?? new Date().toISOString(),
      categories: data.category_id
        ? { name: catMap.get(data.category_id) ?? "" }
        : null,
      product_variants: [{ count: variants.length }],
    };
  });

  if (opts?.categoryId && opts.categoryId !== "all") {
    items = items.filter((p) => p.category_id === opts.categoryId);
  }
  if (opts?.search) {
    const q = opts.search.toLowerCase();
    items = items.filter((p) => p.name.toLowerCase().includes(q));
  }

  return items;
}

export async function getProductById(id: string) {
  const snap = await getDoc(doc(db, "products", id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Record<string, any>;
}

export async function createProduct(payload: Record<string, any>) {
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, "products"), {
    ...payload,
    created_at: now,
  });
  return { id: docRef.id, ...payload, created_at: now };
}

export async function updateProduct(id: string, payload: Record<string, any>) {
  const docRef = doc(db, "products", id);
  await updateDoc(docRef, payload);
  const updated = await getDoc(docRef);
  return { id: updated.id, ...updated.data() };
}

export async function deleteProduct(id: string) {
  await deleteDoc(doc(db, "products", id));
}

export async function getContactQueries(max?: number) {
  const q = max
    ? query(
        collection(db, "contact_queries"),
        orderBy("created_at", "desc"),
        limit(max)
      )
    : query(collection(db, "contact_queries"), orderBy("created_at", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
}

export async function updateContactQuery(id: string, is_read: boolean) {
  const docRef = doc(db, "contact_queries", id);
  await updateDoc(docRef, { is_read });
  const updated = await getDoc(docRef);
  return { id: updated.id, ...updated.data() };
}

export async function deleteContactQuery(id: string) {
  await deleteDoc(doc(db, "contact_queries", id));
}

export async function getLoginLogs(max = 200) {
  const snap = await getDocs(
    query(
      collection(db, "login_logs"),
      orderBy("created_at", "desc"),
      limit(max)
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
}

export async function getOrders(max = 200) {
  const snap = await getDocs(
    query(collection(db, "orders"), orderBy("created_at", "desc"), limit(max))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
}

export async function updateOrderStatus(id: string, status: string) {
  const docRef = doc(db, "orders", id);
  await updateDoc(docRef, { status });
  const updated = await getDoc(docRef);
  return { id: updated.id, ...updated.data() };
}

export async function updateOrderDetails(
  id: string,
  payload: Record<string, any>
) {
  const docRef = doc(db, "orders", id);
  const existingSnap = await getDoc(docRef);
  if (!existingSnap.exists()) {
    throw new Error("Order not found");
  }
  const existingData = existingSnap.data();
  const now = new Date().toISOString();

  // Adjust product variant stock based on diff between old items and new items
  if (Array.isArray(payload.items)) {
    try {
      const oldItems: any[] = Array.isArray(existingData.items)
        ? existingData.items
        : [];
      const newItems: any[] = payload.items;

      const deltaByKey = new Map<
        string,
        { productId?: string; name: string; weight: string; delta: number }
      >();

      const makeKey = (it: any) =>
        `${String(it.productId || it.name || "").trim().toLowerCase()}::${String(
          it.weight || ""
        )
          .trim()
          .toLowerCase()}`;

      for (const it of oldItems) {
        const key = makeKey(it);
        const cur = deltaByKey.get(key) || {
          productId: it.productId,
          name: String(it.name || ""),
          weight: String(it.weight || ""),
          delta: 0,
        };
        cur.delta -= Math.max(0, Number(it.quantity || 0));
        deltaByKey.set(key, cur);
      }

      for (const it of newItems) {
        const key = makeKey(it);
        const cur = deltaByKey.get(key) || {
          productId: it.productId,
          name: String(it.name || ""),
          weight: String(it.weight || ""),
          delta: 0,
        };
        if (it.productId && !cur.productId) cur.productId = it.productId;
        cur.delta += Math.max(0, Number(it.quantity || 0));
        deltaByKey.set(key, cur);
      }

      const hasChanges = Array.from(deltaByKey.values()).some(
        (d) => d.delta !== 0
      );
      if (hasChanges) {
        const productsSnap = await getDocs(collection(db, "products"));
        const productDocs: Record<string, any>[] = productsSnap.docs.map(
          (d) => ({ id: d.id, ...(d.data() as Record<string, any>) })
        );
        const pendingUpdates = new Map<string, any[]>();

        for (const entry of deltaByKey.values()) {
          if (entry.delta === 0) continue;
          const prod =
            (entry.productId &&
              productDocs.find((p) => p.id === entry.productId)) ||
            productDocs.find(
              (p) =>
                String(p.name || "").trim().toLowerCase() ===
                entry.name.trim().toLowerCase()
            );
          if (!prod || !Array.isArray(prod.variants)) continue;

          const variants = pendingUpdates.get(prod.id) || [...prod.variants];
          const vIdx = variants.findIndex(
            (v: any) =>
              String(v.weight_label || "").trim().toLowerCase() ===
              entry.weight.trim().toLowerCase()
          );
          if (vIdx !== -1) {
            const curStock = Number(variants[vIdx]?.stock_quantity ?? 0);
            variants[vIdx] = {
              ...variants[vIdx],
              stock_quantity: Math.max(0, curStock - entry.delta),
            };
            pendingUpdates.set(prod.id, variants);
          }
        }

        await Promise.all(
          Array.from(pendingUpdates.entries()).map(([prodId, variants]) =>
            updateDoc(doc(db, "products", prodId), {
              variants,
              updated_at: now,
            })
          )
        );
      }
    } catch (err) {
      console.error("Failed to adjust stock on order edit:", err);
    }
  }

  const updateData = { ...payload, updated_at: now };
  await updateDoc(docRef, updateData);

  if (payload.payment_status && existingData.invoice_id) {
    try {
      await updateDoc(doc(db, "invoices", String(existingData.invoice_id)), {
        payment_status: payload.payment_status,
        updated_at: now,
      });
    } catch {
      // ignore if invoice doc doesn't exist
    }
  }
  const updated = await getDoc(docRef);
  return { id: updated.id, ...updated.data() };
}

export async function deleteOrder(id: string) {
  await deleteDoc(doc(db, "orders", id));
}

export const DEFAULT_SITE_SETTINGS = {
  hero_title: "Pure Ground Spices.",
  hero_heading: "Uncompromised Aroma.",
  hero_description:
    "Single-origin handpicked spices, stone-ground with traditional patience in Malegaon & Nashik. No preservatives, zero artificial colors, 100% authentic flavor.",
  hero_image_url: "/hero-spice-bg.jpg",
  hero_cta_text: "Shop All Masalas",
  hero_cta_link: "/products",
  whatsapp_cta_text: "Order on WhatsApp",
  free_delivery_threshold: 1000,
  delivery_charge: 60,
  telegram_bot_token: "",
  telegram_chat_id: "",
};

export async function getSiteSettings() {
  const snap = await getDoc(doc(db, "site_settings", "homepage"));
  if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
  return { ...DEFAULT_SITE_SETTINGS, ...snap.data() };
}

export async function updateSiteSettings(payload: Record<string, any>) {
  const docRef = doc(db, "site_settings", "homepage");
  const data = {
    ...payload,
    updated_at: new Date().toISOString(),
  };
  await setDoc(docRef, data, { merge: true });
  return { ...DEFAULT_SITE_SETTINGS, ...data };
}

export async function getCoupons() {
  const snap = await getDocs(
    query(collection(db, "coupons"), orderBy("created_at", "desc"))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
}

export async function createCoupon(payload: Record<string, any>) {
  const now = new Date().toISOString();
  const data = {
    ...payload,
    code: String(payload.code || "").trim().toUpperCase(),
    created_at: now,
  };
  const docRef = await addDoc(collection(db, "coupons"), data);
  return { id: docRef.id, ...data };
}

export async function updateCoupon(id: string, payload: Record<string, any>) {
  const docRef = doc(db, "coupons", id);
  await updateDoc(docRef, payload);
  const updated = await getDoc(docRef);
  return { id: updated.id, ...updated.data() };
}

export async function deleteCoupon(id: string) {
  await deleteDoc(doc(db, "coupons", id));
}

export async function getBulkInquiries(max = 200) {
  const snap = await getDocs(
    query(
      collection(db, "bulk_inquiries"),
      orderBy("created_at", "desc"),
      limit(max)
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
}

export async function updateBulkInquiry(id: string, status: string) {
  const docRef = doc(db, "bulk_inquiries", id);
  await updateDoc(docRef, { status });
  const updated = await getDoc(docRef);
  return { id: updated.id, ...updated.data() };
}

export async function deleteBulkInquiry(id: string) {
  await deleteDoc(doc(db, "bulk_inquiries", id));
}

import {
  DEFAULT_BILLING_SETTINGS,
  type BillingSettings,
} from "@/lib/gst";

export async function getBillingSettings(): Promise<BillingSettings> {
  const snap = await getDoc(doc(db, "site_settings", "billing"));
  if (!snap.exists()) return DEFAULT_BILLING_SETTINGS;
  return { ...DEFAULT_BILLING_SETTINGS, ...snap.data() } as BillingSettings;
}

export async function updateBillingSettings(payload: Partial<BillingSettings>) {
  const docRef = doc(db, "site_settings", "billing");
  const data = { ...payload, updated_at: new Date().toISOString() };
  await setDoc(docRef, data, { merge: true });
  return { ...DEFAULT_BILLING_SETTINGS, ...data };
}

export async function getInvoices(max = 250) {
  const snap = await getDocs(
    query(
      collection(db, "invoices"),
      orderBy("created_at", "desc"),
      limit(max)
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
}

export async function createInvoice(id: string, payload: Record<string, any>) {
  const now = new Date().toISOString();
  const data = {
    ...payload,
    invoice_number: payload.invoice_number || id,
    created_at: payload.created_at || now,
  };
  await setDoc(doc(db, "invoices", id), data);
  return { id, ...data };
}

export async function updateInvoice(id: string, payload: Record<string, any>) {
  const docRef = doc(db, "invoices", id);
  await setDoc(
    docRef,
    { ...payload, updated_at: new Date().toISOString() },
    { merge: true }
  );
  const updated = await getDoc(docRef);
  return { id: updated.id, ...updated.data() };
}

export async function deleteInvoice(id: string) {
  await deleteDoc(doc(db, "invoices", id));
}

export async function getCombos() {
  const snap = await getDocs(
    query(collection(db, "combos"), orderBy("created_at", "desc"))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
}

export async function createCombo(payload: Record<string, any>) {
  const now = new Date().toISOString();
  const docRef = await addDoc(collection(db, "combos"), {
    ...payload,
    created_at: now,
  });
  return { id: docRef.id, ...payload, created_at: now };
}

export async function updateCombo(id: string, payload: Record<string, any>) {
  const docRef = doc(db, "combos", id);
  await updateDoc(docRef, { ...payload, updated_at: new Date().toISOString() });
  const updated = await getDoc(docRef);
  return { id: updated.id, ...updated.data() };
}

export async function deleteCombo(id: string) {
  await deleteDoc(doc(db, "combos", id));
}

export async function getPaginatedOrders(opts: {
  status?: string;
  pageSize?: number;
  cursorCreatedAt?: string | null;
  search?: string | null;
}) {
  const pageSize = Math.min(50, Math.max(5, opts.pageSize ?? 15));
  const qTerm = (opts.search || "").trim().toLowerCase();

  // If searching by exact order ID (e.g. 00001), fetch that document directly (1 read!)
  if (qTerm && /^[0-9]{4,8}$/.test(qTerm.replace(/^#/, ""))) {
    const cleanId = qTerm.replace(/^#/, "");
    const directSnap = await getDoc(doc(db, "orders", cleanId));
    if (directSnap.exists()) {
      return {
        orders: [{ id: directSnap.id, ...directSnap.data() }] as any[],
        hasMore: false,
        nextCursor: null,
      };
    }
  }

  if (opts.status && opts.status !== "all") {
    // Query by status without composite index requirement, then sort & paginate in JS
    const statusSnap = await getDocs(
      query(collection(db, "orders"), where("status", "==", opts.status))
    );
    let docs = statusSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as any)
      .sort((a, b) =>
        String(b.created_at || "").localeCompare(String(a.created_at || ""))
      );

    if (qTerm) {
      docs = docs.filter(
        (o) =>
          String(o.id).toLowerCase().includes(qTerm) ||
          String(o.customer_name || "").toLowerCase().includes(qTerm) ||
          String(o.phone || "").toLowerCase().includes(qTerm) ||
          String(o.address?.city || "").toLowerCase().includes(qTerm)
      );
    }

    if (opts.cursorCreatedAt) {
      docs = docs.filter(
        (o) => String(o.created_at || "") < String(opts.cursorCreatedAt)
      );
    }

    const hasMore = docs.length > pageSize;
    const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
    const nextCursor =
      hasMore && pageDocs.length > 0
        ? pageDocs[pageDocs.length - 1].created_at
        : null;

    return { orders: pageDocs, hasMore, nextCursor };
  }

  const constraints: any[] = [orderBy("created_at", "desc")];
  if (opts.cursorCreatedAt) {
    constraints.push(startAfter(opts.cursorCreatedAt));
  }
  constraints.push(limit(pageSize + 1));

  const snap = await getDocs(query(collection(db, "orders"), ...constraints));
  const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() })) as any[];
  const hasMore = docs.length > pageSize;
  const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;
  const nextCursor =
    hasMore && pageDocs.length > 0
      ? pageDocs[pageDocs.length - 1].created_at
      : null;

  const filtered = qTerm
    ? pageDocs.filter(
        (o) =>
          String(o.id).toLowerCase().includes(qTerm) ||
          String(o.customer_name || "").toLowerCase().includes(qTerm) ||
          String(o.phone || "").toLowerCase().includes(qTerm) ||
          String(o.address?.city || "").toLowerCase().includes(qTerm)
      )
    : pageDocs;

  return { orders: filtered, hasMore, nextCursor };
}

// ── Wholesalers, Wholesale Orders & Free Samples (stored in site_settings) ────

async function getSettingsList(docKey: string): Promise<any[]> {
  const snap = await getDoc(doc(db, "site_settings", docKey));
  if (!snap.exists()) return [];
  const data = snap.data();
  return Array.isArray(data?.items) ? data.items : [];
}

async function saveSettingsList(docKey: string, items: any[]) {
  await setDoc(
    doc(db, "site_settings", docKey),
    { items, updated_at: new Date().toISOString() },
    { merge: true }
  );
}

export async function getWholesalers() {
  return getSettingsList("wholesalers_v1");
}

export async function createWholesaler(payload: Record<string, any>) {
  const now = new Date().toISOString();
  const id = `wh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const item = { id, ...payload, created_at: now, updated_at: now };
  const list = await getSettingsList("wholesalers_v1");
  await saveSettingsList("wholesalers_v1", [item, ...list]);
  return item;
}

export async function updateWholesaler(id: string, payload: Record<string, any>) {
  const now = new Date().toISOString();
  const list = await getSettingsList("wholesalers_v1");
  let updatedItem: any = null;
  const next = list.map((x) => {
    if (x.id === id) {
      updatedItem = { ...x, ...payload, updated_at: now };
      return updatedItem;
    }
    return x;
  });
  await saveSettingsList("wholesalers_v1", next);
  return updatedItem || { id, ...payload };
}

export async function deleteWholesaler(id: string) {
  const list = await getSettingsList("wholesalers_v1");
  await saveSettingsList(
    "wholesalers_v1",
    list.filter((x) => x.id !== id)
  );
}

export async function getWholesaleOrders() {
  return getSettingsList("wholesale_orders_v1");
}

export async function createWholesaleOrder(payload: Record<string, any>) {
  const now = new Date().toISOString();
  const id = `wo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const item = { id, ...payload, created_at: now, updated_at: now };
  const list = await getSettingsList("wholesale_orders_v1");

  // Auto-clear older batch expiry alerts for the same wholesaler & product
  // when a newer batch (later expiry_date) is supplied.
  const newItems: any[] = Array.isArray(payload.items) ? payload.items : [];
  const updatedList = list.map((existingOrder: any) => {
    if (existingOrder.wholesaler_id !== payload.wholesaler_id) {
      return existingOrder;
    }
    if (!Array.isArray(existingOrder.items)) return existingOrder;

    let changed = false;
    const nextItems = existingOrder.items.map((oldIt: any) => {
      if (oldIt.expiry_cleared || !oldIt.expiry_date) return oldIt;
      const newerMatch = newItems.find(
        (ni) =>
          String(ni.name || "").trim().toLowerCase() ===
            String(oldIt.name || "").trim().toLowerCase() &&
          ni.expiry_date &&
          String(ni.expiry_date) > String(oldIt.expiry_date)
      );
      if (newerMatch) {
        changed = true;
        return {
          ...oldIt,
          expiry_cleared: true,
          cleared_reason: `Supplied newer batch (${newerMatch.batch_no || newerMatch.expiry_date})`,
        };
      }
      return oldIt;
    });

    return changed ? { ...existingOrder, items: nextItems, updated_at: now } : existingOrder;
  });

  await saveSettingsList("wholesale_orders_v1", [item, ...updatedList]);

  // Deduct ordered quantities from matching product weight variants in Firestore
  try {
    const productsSnap = await getDocs(collection(db, "products"));
    const productDocs: Record<string, any>[] = productsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Record<string, any>),
    }));

    const pendingUpdates = new Map<string, any[]>();

    for (const ni of newItems) {
      const qty = Math.max(0, Number(ni.quantity || 0));
      if (!qty) continue;

      const prod =
        (ni.product_id && productDocs.find((p) => p.id === ni.product_id)) ||
        productDocs.find(
          (p) =>
            String(p.name || "").trim().toLowerCase() ===
            String(ni.name || "").trim().toLowerCase()
        );
      if (!prod || !Array.isArray(prod.variants) || prod.variants.length === 0) {
        continue;
      }

      const currentVariants = pendingUpdates.get(prod.id) || [...prod.variants];
      const targetWeight = String(ni.weight || "").trim().toLowerCase();
      let vIdx =
        typeof ni.variant_index === "number" &&
        ni.variant_index >= 0 &&
        ni.variant_index < currentVariants.length
          ? ni.variant_index
          : -1;

      if (
        vIdx === -1 ||
        (targetWeight &&
          String(currentVariants[vIdx]?.weight_label || "")
            .trim()
            .toLowerCase() !== targetWeight)
      ) {
        const byWeight = currentVariants.findIndex(
          (v: any) =>
            String(v.weight_label || "").trim().toLowerCase() === targetWeight
        );
        if (byWeight !== -1) vIdx = byWeight;
      }

      if (vIdx !== -1) {
        const curStock = Number(currentVariants[vIdx]?.stock_quantity ?? 0);
        currentVariants[vIdx] = {
          ...currentVariants[vIdx],
          stock_quantity: Math.max(0, curStock - qty),
        };
        pendingUpdates.set(prod.id, currentVariants);
      }
    }

    await Promise.all(
      Array.from(pendingUpdates.entries()).map(([prodId, variants]) =>
        updateDoc(doc(db, "products", prodId), {
          variants,
          updated_at: now,
        })
      )
    );
  } catch (err) {
    console.error("Failed to deduct wholesale order stock:", err);
  }

  return item;
}

export async function updateWholesaleOrder(
  id: string,
  payload: Record<string, any>
) {
  const now = new Date().toISOString();
  const list = await getSettingsList("wholesale_orders_v1");
  let updatedItem: any = null;
  const next = list.map((x) => {
    if (x.id === id) {
      updatedItem = { ...x, ...payload, updated_at: now };
      return updatedItem;
    }
    return x;
  });
  await saveSettingsList("wholesale_orders_v1", next);
  return updatedItem || { id, ...payload };
}

export async function deleteWholesaleOrder(id: string) {
  const list = await getSettingsList("wholesale_orders_v1");
  await saveSettingsList(
    "wholesale_orders_v1",
    list.filter((x) => x.id !== id)
  );
}

export async function getFreeSamples() {
  return getSettingsList("free_samples_v1");
}

export async function createFreeSample(payload: Record<string, any>) {
  const now = new Date().toISOString();
  const id = `fs_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const item = { id, ...payload, created_at: now, updated_at: now };
  const list = await getSettingsList("free_samples_v1");
  await saveSettingsList("free_samples_v1", [item, ...list]);
  return item;
}

export async function updateFreeSample(id: string, payload: Record<string, any>) {
  const now = new Date().toISOString();
  const list = await getSettingsList("free_samples_v1");
  let updatedItem: any = null;
  const next = list.map((x) => {
    if (x.id === id) {
      updatedItem = { ...x, ...payload, updated_at: now };
      return updatedItem;
    }
    return x;
  });
  await saveSettingsList("free_samples_v1", next);
  return updatedItem || { id, ...payload };
}

export async function deleteFreeSample(id: string) {
  const list = await getSettingsList("free_samples_v1");
  await saveSettingsList(
    "free_samples_v1",
    list.filter((x) => x.id !== id)
  );
}

// ── Product Batches & Expiry Tracking ─────────────────────────────────────────

export async function getBatches() {
  return getSettingsList("batches_v1");
}

export async function createBatch(payload: Record<string, any>) {
  const now = new Date().toISOString();
  const id = `bat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const item = { id, ...payload, created_at: now, updated_at: now };
  const list = await getSettingsList("batches_v1");
  await saveSettingsList("batches_v1", [item, ...list]);
  return item;
}

export async function updateBatch(id: string, payload: Record<string, any>) {
  const now = new Date().toISOString();
  const list = await getSettingsList("batches_v1");
  let updatedItem: any = null;
  const next = list.map((x) => {
    if (x.id === id) {
      updatedItem = { ...x, ...payload, updated_at: now };
      return updatedItem;
    }
    return x;
  });
  await saveSettingsList("batches_v1", next);
  return updatedItem || { id, ...payload };
}

export async function deleteBatch(id: string) {
  const list = await getSettingsList("batches_v1");
  await saveSettingsList(
    "batches_v1",
    list.filter((x) => x.id !== id)
  );
}

// ── Delivery App Config & Field Ops (Expired, Complaints, Inquiries) ──────────

export type DeliveryConfig = {
  city: string;
  pincodes: string[];
  access_pin: string;
  app_url: string;
};

export const DEFAULT_DELIVERY_CONFIG: DeliveryConfig = {
  city: "Ranebennur",
  pincodes: ["581115"],
  access_pin: "1234",
  app_url: "/delivery",
};

export async function getDeliveryConfig(): Promise<DeliveryConfig> {
  const snap = await getDoc(doc(db, "site_settings", "delivery_config_v1"));
  if (!snap.exists()) return DEFAULT_DELIVERY_CONFIG;
  return { ...DEFAULT_DELIVERY_CONFIG, ...snap.data() } as DeliveryConfig;
}

export async function updateDeliveryConfig(payload: Partial<DeliveryConfig>) {
  const docRef = doc(db, "site_settings", "delivery_config_v1");
  const data = {
    ...payload,
    updated_at: new Date().toISOString(),
  };
  await setDoc(docRef, data, { merge: true });
  return { ...DEFAULT_DELIVERY_CONFIG, ...data };
}

export async function getDeliveryFieldLogs() {
  return getSettingsList("delivery_field_logs_v1");
}

export async function createDeliveryFieldLog(payload: Record<string, any>) {
  const now = new Date().toISOString();
  const id = `dfl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const item = { id, ...payload, created_at: now, updated_at: now };
  const list = await getSettingsList("delivery_field_logs_v1");
  await saveSettingsList("delivery_field_logs_v1", [item, ...list]);
  return item;
}

export async function updateDeliveryFieldLog(id: string, payload: Record<string, any>) {
  const now = new Date().toISOString();
  const list = await getSettingsList("delivery_field_logs_v1");
  let updatedItem: any = null;
  const next = list.map((x) => {
    if (x.id === id) {
      updatedItem = { ...x, ...payload, updated_at: now };
      return updatedItem;
    }
    return x;
  });
  await saveSettingsList("delivery_field_logs_v1", next);
  return updatedItem || { id, ...payload };
}

export async function deleteDeliveryFieldLog(id: string) {
  const list = await getSettingsList("delivery_field_logs_v1");
  await saveSettingsList(
    "delivery_field_logs_v1",
    list.filter((x) => x.id !== id)
  );
}
