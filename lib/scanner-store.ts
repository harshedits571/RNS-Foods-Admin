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

const globalStore = globalThis as unknown as {
  __rnrScanSessions?: Map<string, ScanSession>;
};

function getMap(): Map<string, ScanSession> {
  if (!globalStore.__rnrScanSessions) {
    globalStore.__rnrScanSessions = new Map<string, ScanSession>();
  }
  return globalStore.__rnrScanSessions;
}

export function createScanSession(
  id: string,
  pairKey: string,
  mode: ScanMode,
  opts?: {
    activeOrderId?: string;
    expectedItems?: ExpectedPackItem[];
    captureTarget?: CaptureTargetInfo;
  }
): ScanSession {
  const map = getMap();
  // Prune sessions older than 4 hours
  const cutoff = Date.now() - 4 * 60 * 60 * 1000;
  for (const [k, v] of map.entries()) {
    if (new Date(v.created_at).getTime() < cutoff) {
      map.delete(k);
    }
  }
  const existing = map.get(id);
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
  map.set(id, session);
  return session;
}

export function getScanSession(id: string): ScanSession | null {
  return getMap().get(id) ?? null;
}
