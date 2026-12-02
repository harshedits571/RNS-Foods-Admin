"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import QRCode from "qrcode";
import {
  QrCode,
  Smartphone,
  CheckCircle2,
  X,
  ScanBarcode,
  Camera,
  StopCircle,
  AlertCircle,
} from "lucide-react";

const STORAGE_KEY = "rnr_phone_scanner_session";

export type ExpectedPackItem = {
  productId?: string;
  name: string;
  weight: string;
  quantity: number;
  packed: number;
};

export type ScannedItemEvent = {
  id: string;
  code: string;
  product_id: string;
  product_name: string;
  weight_label: string;
  price: number;
  stock_quantity: number;
  variant_index: number;
  quantity: number;
  mode: "billing" | "stock_in" | "capture" | "pack_verify" | "box_dispatch";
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

type Props = {
  mode: "billing" | "stock_in" | "capture" | "pack_verify" | "box_dispatch";
  onScanItem?: (item: ScannedItemEvent) => void;
  onCaptureCode?: (code: string) => void;
  onDirectCode?: (code: string) => void;
  buttonLabel?: string;
  activeOrderId?: string;
  expectedItems?: ExpectedPackItem[];
  captureTarget?: CaptureTargetInfo;
};

function loadSavedSession(): { sessionId: string; pairKey: string } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.sessionId && parsed?.pairKey) {
      return { sessionId: parsed.sessionId, pairKey: parsed.pairKey };
    }
  } catch {
    // ignore
  }
  return null;
}

function getOrCreateSession(): { sessionId: string; pairKey: string } {
  const existing = loadSavedSession();
  if (existing) return existing;
  const created = {
    sessionId: `scn_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2, 8)}`,
    pairKey: Math.random().toString(36).slice(2, 12),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(created));
  } catch {
    // ignore
  }
  return created;
}

function playBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1046, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {
    // ignore
  }
}

function playErrorBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [0, 0.18].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(280, ctx.currentTime + offset);
      gain.gain.setValueAtTime(0.22, ctx.currentTime + offset);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.14);
    });
  } catch {
    // ignore
  }
}

export default function PhoneScannerPanel({
  mode,
  onScanItem,
  onCaptureCode,
  onDirectCode,
  buttonLabel,
  activeOrderId,
  expectedItems,
  captureTarget,
}: Props) {
  const [isMobile, setIsMobile] = useState(false);
  const [open, setOpen] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const [paired, setPaired] = useState(false);
  const [qrUrl, setQrUrl] = useState("");
  const [scannerUrl, setScannerUrl] = useState("");
  const [usbCode, setUsbCode] = useState("");
  const [lastScannedName, setLastScannedName] = useState("");
  const [isLocalhost, setIsLocalhost] = useState(false);

  // Direct mobile camera states
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [directFeedback, setDirectFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [pendingMultiQty, setPendingMultiQty] = useState<{
    code: string;
    name: string;
    weight: string;
    remaining: number;
  } | null>(null);

  const scannerRef = useRef<any>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const readerDomId = useRef(
    `rnr-direct-cam-${Math.random().toString(36).slice(2, 7)}`
  );

  const onScanItemRef = useRef(onScanItem);
  onScanItemRef.current = onScanItem;
  const onCaptureCodeRef = useRef(onCaptureCode);
  onCaptureCodeRef.current = onCaptureCode;
  const seenEventsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  useEffect(() => {
    const mobile =
      typeof window !== "undefined" &&
      (window.innerWidth < 1024 ||
        /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
    setIsMobile(mobile);

    if (initializedRef.current) return;
    initializedRef.current = true;
    const saved = loadSavedSession();
    if (saved && !mobile) {
      setOpen(true);
      setShowQr(false);
    }
  }, []);

  // Desktop pairing QR + polling
  useEffect(() => {
    if (!open || isMobile) {
      if (!isMobile) {
        setPaired(false);
        setQrUrl("");
        seenEventsRef.current.clear();
      }
      return;
    }

    const { sessionId, pairKey } = getOrCreateSession();
    if (!loadSavedSession()) setShowQr(true);

    const host = window.location.hostname;
    const isLocal = host === "localhost" || host === "127.0.0.1";
    setIsLocalhost(isLocal);

    const buildQrForOrigin = (origin: string) => {
      const url = `${origin}/scanner?s=${sessionId}&k=${pairKey}`;
      setScannerUrl(url);
      QRCode.toDataURL(url, { width: 160, margin: 1 })
        .then(setQrUrl)
        .catch(() => {});
    };

    if (isLocal) {
      fetch("/api/scanner/network-ip")
        .then((r) => r.json())
        .then((data) => {
          if (data?.ip) {
            const proto = window.location.protocol;
            if (proto === "http:" && window.location.port === "3001") {
              buildQrForOrigin(`https://${data.ip}:3005`);
            } else {
              const port = window.location.port ? `:${window.location.port}` : "";
              buildQrForOrigin(`${proto}//${data.ip}${port}`);
            }
          } else {
            buildQrForOrigin(window.location.origin);
          }
        })
        .catch(() => buildQrForOrigin(window.location.origin));
    } else {
      buildQrForOrigin(window.location.origin);
    }

    let cancelled = false;
    let firstPoll = true;

    fetch("/api/scanner/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        pairKey,
        mode,
        activeOrderId,
        expectedItems,
        captureTarget,
      }),
    })
      .then(() => {
        if (cancelled) return;
        return fetch(
          `/api/scanner/session?s=${encodeURIComponent(sessionId)}`,
          { cache: "no-store" }
        )
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!data || cancelled) return;
            if (data.paired) {
              setPaired(true);
              setShowQr(false);
            }
            if (Array.isArray(data.events)) {
              for (const ev of data.events) {
                seenEventsRef.current.add(ev.id);
              }
            }
            firstPoll = false;
          });
      })
      .catch(() => {});

    const poll = async () => {
      if (cancelled || firstPoll) return;
      try {
        const res = await fetch(
          `/api/scanner/session?s=${encodeURIComponent(sessionId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (data.paired) setPaired(true);
        if (Array.isArray(data.events)) {
          for (const ev of data.events) {
            if (seenEventsRef.current.has(ev.id)) continue;
            seenEventsRef.current.add(ev.id);
            const eventItem: ScannedItemEvent = {
              id: ev.id,
              code: String(ev.code || ""),
              product_id: String(ev.product_id || ""),
              product_name: String(ev.product_name || ""),
              weight_label: String(ev.weight_label || ""),
              price: Number(ev.price) || 0,
              stock_quantity: Number(ev.stock_quantity) || 0,
              variant_index: Number(ev.variant_index) || 0,
              quantity: Math.max(1, Number(ev.quantity) || 1),
              mode:
                ev.mode === "stock_in"
                  ? "stock_in"
                  : ev.mode === "capture"
                  ? "capture"
                  : ev.mode === "pack_verify"
                  ? "pack_verify"
                  : ev.mode === "box_dispatch"
                  ? "box_dispatch"
                  : "billing",
              verify_status: ev.verify_status,
              message: ev.message,
              created_at: String(ev.created_at || ""),
            };
            if (eventItem.mode === "capture") {
              setLastScannedName(eventItem.code);
              onCaptureCodeRef.current?.(eventItem.code);
            } else {
              setLastScannedName(
                eventItem.message ||
                  `${eventItem.product_name} (${eventItem.weight_label}) × ${eventItem.quantity}`
              );
              onScanItemRef.current?.(eventItem);
            }
          }
        }
      } catch {
        // ignore transient poll errors
      }
    };

    const timer = setInterval(poll, 800);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [open, isMobile, mode, activeOrderId]);

  // Sync expectedItems / captureTarget on desktop
  useEffect(() => {
    if (!open || isMobile) return;
    if (mode !== "pack_verify" && mode !== "capture") return;
    const saved = loadSavedSession();
    if (!saved) return;
    fetch("/api/scanner/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId: saved.sessionId,
        pairKey: saved.pairKey,
        mode,
        activeOrderId,
        expectedItems,
        captureTarget,
      }),
    }).catch(() => {});
  }, [open, isMobile, mode, activeOrderId, expectedItems, captureTarget]);

  // Direct mobile scan handler (updates current mobile page directly!)
  const handleDirectMobileCode = useCallback(
    async (rawCode: string, overrideQty = 1, forceConfirm = false) => {
      const code = rawCode.trim();
      if (!code) return;
      const now = Date.now();
      if (
        !forceConfirm &&
        lastScanRef.current.code === code &&
        now - lastScanRef.current.at < 1800
      ) {
        return;
      }
      lastScanRef.current = { code, at: now };

      try {
        const { sessionId, pairKey } = getOrCreateSession();
        // Ensure server session has current mode & expectedItems
        await fetch("/api/scanner/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            pairKey,
            mode,
            activeOrderId,
            expectedItems,
            captureTarget,
          }),
        });

        const res = await fetch("/api/scanner/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            pairKey,
            code,
            quantity: overrideQty,
            forceConfirm,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          playErrorBeep();
          if (navigator.vibrate) navigator.vibrate([180, 80, 180]);
          const errMsg = data.error || `Not found: ${code}`;
          setDirectFeedback({ ok: false, text: errMsg });
          return;
        }

        if (data.needsQtyConfirm && data.item) {
          playBeep();
          if (navigator.vibrate) navigator.vibrate(80);
          setPendingMultiQty({
            code: data.item.code,
            name: data.item.product_name,
            weight: data.item.weight_label,
            remaining: Number(data.remaining) || 1,
          });
          setDirectFeedback({
            ok: true,
            text: `Order needs ${data.remaining} pcs of ${data.item.product_name}`,
          });
          return;
        }

        setPendingMultiQty(null);
        playBeep();
        if (navigator.vibrate) navigator.vibrate(80);

        const ev = data.item;
        if (ev.mode === "capture") {
          setDirectFeedback({ ok: true, text: `Captured: ${ev.code}` });
          onCaptureCodeRef.current?.(ev.code);
        } else {
          const eventItem: ScannedItemEvent = {
            id: data.eventId || String(Date.now()),
            code: String(ev.code || ""),
            product_id: String(ev.product_id || ""),
            product_name: String(ev.product_name || ""),
            weight_label: String(ev.weight_label || ""),
            price: Number(ev.price) || 0,
            stock_quantity: Number(ev.stock_quantity) || 0,
            variant_index: Number(ev.variant_index) || 0,
            quantity: Math.max(1, Number(ev.quantity) || 1),
            mode: ev.mode,
            verify_status: ev.verify_status,
            message: ev.message,
            created_at: String(ev.created_at || new Date().toISOString()),
          };
          setDirectFeedback({
            ok: true,
            text:
              eventItem.message ||
              `Added: ${eventItem.product_name} (${eventItem.weight_label})`,
          });
          onScanItemRef.current?.(eventItem);
        }
      } catch {
        setDirectFeedback({ ok: false, text: "Failed to process scan" });
      }
    },
    [mode, activeOrderId, expectedItems, captureTarget]
  );

  const stopCamera = useCallback(async () => {
    try {
      if (scannerRef.current) {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
        scannerRef.current = null;
      }
    } catch {
      // ignore
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError("");
    if (
      typeof window !== "undefined" &&
      (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
    ) {
      setCameraError(
        "Live camera requires HTTPS. Use 'Scan via Photo' below or open over HTTPS."
      );
      return;
    }
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (scannerRef.current) await stopCamera();
      const qr = new Html5Qrcode(readerDomId.current);
      scannerRef.current = qr;
      await qr.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 230, height: 160 } },
        (decodedText: string) => {
          handleDirectMobileCode(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err: any) {
      setCameraError(
        err?.message || "Camera permission denied. Try 'Scan via Photo' below."
      );
      setCameraActive(false);
    }
  }, [handleDirectMobileCode, stopCamera]);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const handleDisconnect = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    stopCamera();
    setOpen(false);
    setPaired(false);
    setShowQr(true);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E5E5E5] bg-white hover:bg-[#F5F5F5] text-xs font-semibold text-[#111111] transition shadow-sm"
      >
        {isMobile ? (
          <Camera className="w-4 h-4" />
        ) : (
          <QrCode className="w-4 h-4" />
        )}
        {isMobile ? "Scan with Phone Camera" : buttonLabel || "Pair Phone Scanner"}
      </button>
    );
  }

  // ── MOBILE / ANDROID APP: DIRECT CAMERA SCANNER ────────────────────────────
  if (isMobile) {
    return (
      <div className="bg-[#F9F9F9] border border-[#E5E5E5] rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#111111]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#111111]">
              Direct Camera Scanner
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              setOpen(false);
            }}
            className="p-1 rounded-lg text-[#707072] hover:text-[#111111]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          id={readerDomId.current}
          className={`w-full rounded-xl overflow-hidden bg-black ${
            cameraActive ? "min-h-[200px]" : "h-0"
          }`}
        />

        {cameraError && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
            {cameraError}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="flex-1 py-2.5 px-3 rounded-xl bg-[#111111] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Camera className="w-4 h-4" /> Start Live Camera
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="flex-1 py-2.5 px-3 rounded-xl bg-red-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <StopCircle className="w-4 h-4" /> Stop Camera
            </button>
          )}
        </div>

        {pendingMultiQty && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-2">
            <p className="text-xs font-bold text-[#111111]">
              {pendingMultiQty.name} ({pendingMultiQty.weight}) — Needs{" "}
              {pendingMultiQty.remaining} pcs
            </p>
            <button
              type="button"
              onClick={() =>
                handleDirectMobileCode(
                  pendingMultiQty.code,
                  pendingMultiQty.remaining,
                  true
                )
              }
              className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              Confirm All {pendingMultiQty.remaining} pcs ✓
            </button>
          </div>
        )}

        {directFeedback && (
          <div
            className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 ${
              directFeedback.ok
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-red-50 text-[#D30005] border border-red-200"
            }`}
          >
            {directFeedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{directFeedback.text}</span>
          </div>
        )}

        {onDirectCode && (
          <div className="relative">
            <ScanBarcode className="w-3.5 h-3.5 text-[#707072] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={usbCode}
              onChange={(e) => setUsbCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (!usbCode.trim()) return;
                  onDirectCode(usbCode.trim());
                  setUsbCode("");
                }
              }}
              placeholder="Or type barcode / SKU + Enter"
              className="w-full pl-8 pr-3 py-2 bg-white border border-[#E5E5E5] rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#111111]"
            />
          </div>
        )}
      </div>
    );
  }

  // ── PC DESKTOP: PAIRING QR CODE FOR PHONE SCANNER ──────────────────────────
  return (
    <div className="bg-[#F9F9F9] border border-[#E5E5E5] rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
      {showQr &&
        (qrUrl ? (
          <div className="bg-white p-2 rounded-xl border border-[#EAEAEA] shrink-0">
            <img src={qrUrl} alt="Pair Phone Scanner QR" className="w-28 h-28" />
          </div>
        ) : (
          <div className="w-32 h-32 rounded-xl bg-white border border-[#EAEAEA] shrink-0" />
        ))}

      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <Smartphone className="w-4 h-4 text-[#111111]" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#111111]">
              Phone Scanner (
              {mode === "stock_in"
                ? "Stock-In"
                : mode === "capture"
                ? "Capture Existing Barcode"
                : mode === "pack_verify"
                ? "Pack & Verify"
                : mode === "box_dispatch"
                ? "Box Dispatch Scan"
                : "Billing"}
              )
            </span>
            {paired ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> Auto-Connected
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                Scan QR with Phone
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowQr((s) => !s)}
              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white border border-[#E5E5E5] text-[#4B4B4D] hover:text-[#111111]"
            >
              {showQr ? "Hide QR" : "Show QR"}
            </button>
            <button
              type="button"
              onClick={handleDisconnect}
              className="p-1 rounded-lg text-[#707072] hover:text-[#D30005] hover:bg-red-50"
              title="Disconnect phone scanner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-xs text-[#4B4B4D]">
          {paired
            ? "Your phone stays paired across Billing, Stock-In, and Product pages automatically — no need to rescan."
            : "Scan this QR code once with your phone camera. It will stay paired even when you switch tabs."}
        </p>

        {isLocalhost && scannerUrl && showQr && (
          <p className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
            Auto-using your network link for mobile:{" "}
            <code>{scannerUrl.split("/scanner")[0]}</code>
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {onDirectCode && (
            <div className="flex items-center gap-1.5">
              <div className="relative">
                <ScanBarcode className="w-3.5 h-3.5 text-[#707072] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={usbCode}
                  onChange={(e) => setUsbCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (!usbCode.trim()) return;
                      onDirectCode(usbCode.trim());
                      setUsbCode("");
                    }
                  }}
                  placeholder="USB scanner / type SKU + Enter"
                  className="pl-8 pr-3 py-1.5 bg-white border border-[#E5E5E5] rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#111111]"
                />
              </div>
            </div>
          )}
          {lastScannedName && (
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
              Last: {lastScannedName}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
