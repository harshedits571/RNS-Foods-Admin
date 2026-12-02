import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase/config";

export type ScanMode =
  | "billing"
  | "stock_in"
  | "capture"
  | "pack_verify"
  | "box_dispatch";

export type ExpectedPackItem = {
  productId?: string;
  name: string;
  weight: string;
  quantity: number;
  packed: number;
};

export type ScanEvent = {
  id: string;
  code: string;
  product_id: string;
  product_name: string;
  weight_label: string;
  price: number;
  stock_quantity: number;
  variant_index: number;
  quantity: number;
  mode: ScanMode;
  batch_no?: string;
  expiry_date?: string;
  verify_status?: "matched" | "wrong_item" | "overpacked" | "box_dispatched";
  message?: string;
  created_at: string;
};

export type CaptureTargetInfo = {
  productName: string;
  currentLabel: string;
  nextLabel?: string;
  currentIndex: number;
  totalCount: number;
};

export type ScanSession = {
  id: string;
  pair_key: string;
  mode: ScanMode;
  paired: boolean;
  created_at: string;
  active_order_id?: string;
  expected_items?: ExpectedPackItem[];
  capture_target?: CaptureTargetInfo;
  events: ScanEvent[];
};

const COLLECTION = "site_settings";

function sessionDocId(id: string) {
  return `scanner_session_${id}`;
}

const globalStore = globalThis as unknown as {
  __rnrScanSessions?: Map<string, ScanSession>;
};

function getMap(): Map<string, ScanSession> {
  if (!globalStore.__rnrScanSessions) {
    globalStore.__rnrScanSessions = new Map<string, ScanSession>();
  }
  return globalStore.__rnrScanSessions;
}

function stripUndefined<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

export async function saveScanSession(session: ScanSession): Promise<void> {
  const trimmed: ScanSession = {
    ...session,
    events: Array.isArray(session.events) ? session.events.slice(-60) : [],
  };
  getMap().set(trimmed.id, trimmed);
  await setDoc(doc(db, COLLECTION, sessionDocId(trimmed.id)), stripUndefined(trimmed));
}

export async function getScanSession(id: string): Promise<ScanSession | null> {
  if (!id) return null;
  try {
    const snap = await getDoc(doc(db, COLLECTION, sessionDocId(id)));
    if (snap.exists()) {
      const data = snap.data() as ScanSession;
      getMap().set(id, data);
      return data;
    }
  } catch {
    // Fallback to in-memory cache if transient read error
  }
  return getMap().get(id) ?? null;
}

export async function createScanSession(
  id: string,
  pairKey: string,
  mode: ScanMode,
  opts?: {
    activeOrderId?: string;
    expectedItems?: ExpectedPackItem[];
    captureTarget?: CaptureTargetInfo;
  }
): Promise<ScanSession> {
  const existing = await getScanSession(id);
  if (existing && existing.pair_key === pairKey) {
    existing.mode = mode;
    if (opts?.activeOrderId !== undefined) {
      existing.active_order_id = opts.activeOrderId;
    }
    if (opts?.expectedItems !== undefined) {
      existing.expected_items = opts.expectedItems;
    }
    if (opts?.captureTarget !== undefined) {
      existing.capture_target = opts.captureTarget;
    }
    await saveScanSession(existing);
    return existing;
  }

  const session: ScanSession = {
    id,
    pair_key: pairKey,
    mode,
    paired: false,
    created_at: new Date().toISOString(),
    active_order_id: opts?.activeOrderId,
    expected_items: opts?.expectedItems,
    capture_target: opts?.captureTarget,
    events: [],
  };
  await saveScanSession(session);
  return session;
}
