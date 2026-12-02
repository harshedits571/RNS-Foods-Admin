"use client";

import { Suspense, useEffect, useRef, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase/config";
import { findProductVariantByBarcode } from "@/lib/barcode";
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Loader2,
  QrCode,
  Send,
  StopCircle,
  Minus,
  Plus,
  Volume2,
  VolumeX,
  WifiOff,
  Info,
  Package,
  Truck,
} from "lucide-react";

const RETRY_QUEUE_KEY = "rnr_scanner_retry_queue_v1";
const SAVED_PAIR_KEY = "rnr_mobile_scanner_pair_v1";

type QueuedScan = {
  id: string;
  code: string;
  quantity: number;
  forceConfirm: boolean;
};

function speakText(text: string, enabled: boolean) {
  if (!enabled || typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.1;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore speech errors
  }
}

type ScanLog = {
  id: string;
  name: string;
  weight: string;
  price: number;
  quantity: number;
  code: string;
  time: string;
};

function playBeep() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    // ignore audio errors
  }
}

function playErrorBeep() {
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    // ignore audio errors
  }
}

function ScannerContent() {
  const params = useSearchParams();
  const urlSessionId = params.get("s") || "";
  const urlPairKey = params.get("k") || "";

  const [sessionId, setSessionId] = useState(urlSessionId);
  const [pairKey, setPairKey] = useState(urlPairKey);
  const [pairingCamActive, setPairingCamActive] = useState(false);
  const pairingScannerRef = useRef<any>(null);

  useEffect(() => {
    if (urlSessionId && urlPairKey) {
      setSessionId(urlSessionId);
      setPairKey(urlPairKey);
      try {
        localStorage.setItem(
          SAVED_PAIR_KEY,
          JSON.stringify({ sessionId: urlSessionId, pairKey: urlPairKey })
        );
      } catch {
        // ignore
      }
      return;
    }
    try {
      const raw = localStorage.getItem(SAVED_PAIR_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.sessionId && parsed?.pairKey) {
          setSessionId(String(parsed.sessionId));
          setPairKey(String(parsed.pairKey));
        }
      }
    } catch {
      // ignore
    }
  }, [urlSessionId, urlPairKey]);

  const [pairStatus, setPairStatus] = useState<"pairing" | "paired" | "error">("pairing");
  const [pairError, setPairError] = useState("");
  const [mode, setMode] = useState<string>("billing");
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const [lookupMode, setLookupMode] = useState(false);
  const [lookupPosition, setLookupPosition] = useState<"center" | "below">("center");
  const lookupModeRef = useRef(lookupMode);
  lookupModeRef.current = lookupMode;
  const [lookupResult, setLookupResult] = useState<
    | {
        kind: "product";
        name: string;
        weight: string;
        price: number;
        stock: number;
        barcode: string;
        batchNo?: string;
        expiryDate?: string;
      }
    | {
        kind: "order";
        orderId: string;
        source: "Online" | "Wholesale";
        status: string;
        customerName: string;
        phone: string;
        address: string;
        totalAmount: number;
        items: { name: string; weight?: string; quantity: number }[];
      }
    | { kind: "raw"; text: string }
    | null
  >(null);

  const productsRef = useRef<
    { id: string; name: string; slug: string; variants: any[] }[]
  >([]);

  useEffect(() => {
    getDocs(collection(db, "products"))
      .then((snap) => {
        productsRef.current = snap.docs.map((d) => ({
          id: d.id,
          name: String(d.data().name ?? ""),
          slug: String(d.data().slug ?? ""),
          variants: Array.isArray(d.data().variants) ? d.data().variants : [],
        }));
      })
      .catch(() => {});
  }, []);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [isSecure, setIsSecure] = useState(true);

  useEffect(() => {
    setIsSecure(Boolean(window.isSecureContext));
  }, []);
  const [qty, setQty] = useState(1);
  const [manualCode, setManualCode] = useState("");
  const [sending, setSending] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [retryQueue, setRetryQueue] = useState<QueuedScan[]>([]);
  const [captureTarget, setCaptureTarget] = useState<{
    productName: string;
    currentLabel: string;
    nextLabel?: string;
    currentIndex: number;
    totalCount: number;
  } | null>(null);
  const [lastFeedback, setLastFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [logs, setLogs] = useState<ScanLog[]>([]);
  const [pendingMultiQty, setPendingMultiQty] = useState<{
    code: string;
    name: string;
    weight: string;
    remaining: number;
    required: number;
    packed: number;
    confirmQty: number;
  } | null>(null);

  const scannerRef = useRef<any>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const qtyRef = useRef(qty);
  qtyRef.current = qty;
  const voiceRef = useRef(voiceEnabled);
  voiceRef.current = voiceEnabled;

  // Load persisted offline retry queue
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RETRY_QUEUE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRetryQueue(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(RETRY_QUEUE_KEY, JSON.stringify(retryQueue));
    } catch {
      // ignore
    }
  }, [retryQueue]);

  useEffect(() => {
    if (!sessionId || !pairKey) {
      setPairStatus("error");
      setPairError("Not paired yet. Tap below to scan the QR code on your desktop Admin screen.");
      return;
    }
    setPairStatus("pairing");
    setPairError("");

    fetch("/api/scanner/pair", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ sessionId, pairKey }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Pairing failed");
        setMode(data.mode || "billing");
        setPairStatus("paired");
      })
      .catch((err: any) => {
        setPairStatus("error");
        setPairError(err?.message || "Failed to pair with browser tab");
      });

    // Keep mode & captureTarget synced in real time via Firestore onSnapshot
    const unsubSession = onSnapshot(
      doc(db, "site_settings", `scanner_session_${sessionId}`),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data?.mode) setMode(data.mode);
        if (data?.capture_target !== undefined) {
          setCaptureTarget(data.capture_target || null);
        }
      },
      () => {}
    );

  
  return () => unsubSession();
  }, [sessionId, pairKey]);

  const sendCode = useCallback(
    async (rawCode: string, overrideQty?: number, forceConfirm = false) => {
      const code = rawCode.trim();
      if (!code) return;

      // Standalone Lookup / Info Mode (works anywhere, even without PC pairing!)
      if (lookupModeRef.current) {
        const now = Date.now();
        if (
          lastScanRef.current.code === code &&
          now - lastScanRef.current.at < 1500
        ) {
          return;
        }
        lastScanRef.current = { code, at: now };

        // 1. Check if Shipping Box Label QR (/box/<id>, RNR-BOX:<id>, or JSON)
        let boxOrderId: string | null = null;
        if (code.startsWith("{")) {
          try {
            const p = JSON.parse(code);
            if (p?.type === "RNR_BOX" && p?.orderId) boxOrderId = String(p.orderId);
          } catch {
            // ignore
          }
        } else if (code.includes("/box/")) {
          boxOrderId = code.split("/box/").pop()?.split(/[?#]/)[0] || null;
        } else if (code.toUpperCase().startsWith("RNR-BOX:")) {
          boxOrderId = code.slice(8).trim() || null;
        }

        if (boxOrderId) {
          playBeep();
          if (navigator.vibrate) navigator.vibrate(60);
          try {
            const oSnap = await getDoc(doc(db, "orders", boxOrderId));
            if (oSnap.exists()) {
              const o = oSnap.data();
              const addr =
                typeof o.address === "string"
                  ? o.address
                  : [
                      o.address?.street,
                      o.address?.landmark,
                      o.address?.city,
                      o.address?.state,
                      o.address?.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ");
              setLookupResult({
                kind: "order",
                orderId: boxOrderId,
                source: "Online",
                status: String(o.status || "pending"),
                customerName: String(o.customer_name || "Customer"),
                phone: String(o.phone || o.customer_phone || ""),
                address: addr,
                totalAmount: Number(o.total_amount || 0),
                items: Array.isArray(o.items) ? o.items : [],
              });
              setLastFeedback({ ok: true, text: `Box Info: #${boxOrderId.slice(-6).toUpperCase()}` });
              return;
            }
            // Check wholesale_orders_v1
            const wSnap = await getDoc(doc(db, "site_settings", "wholesale_orders_v1"));
            const wList: any[] = Array.isArray(wSnap.data()?.items) ? wSnap.data()?.items : [];
            const wo = wList.find((x) => x.id === boxOrderId);
            if (wo) {
              setLookupResult({
                kind: "order",
                orderId: boxOrderId,
                source: "Wholesale",
                status: String(wo.delivery_status || "pending"),
                customerName: String(wo.shop_name || wo.wholesaler_name || "Wholesaler"),
                phone: String(wo.phone || ""),
                address: [wo.address, wo.city].filter(Boolean).join(", "),
                totalAmount: Number(wo.total_amount || 0),
                items: Array.isArray(wo.items) ? wo.items : [],
              });
              setLastFeedback({ ok: true, text: `Wholesale Box Info: ${wo.shop_name}` });
              return;
            }
          } catch {
            // fall through
          }
          setLookupResult({ kind: "raw", text: `Order/Box ID not found: ${boxOrderId}` });
          return;
        }

        // 2. Check Product Barcode or Batch QR
        const match = findProductVariantByBarcode(productsRef.current, code);
        if (match) {
          playBeep();
          if (navigator.vibrate) navigator.vibrate(60);
          let batchNo = match.batchNo;
          let expiryDate = match.expiryDate;
          if (!batchNo) {
            try {
              const bSnap = await getDoc(doc(db, "site_settings", "batches_v1"));
              const bList: any[] = Array.isArray(bSnap.data()?.items) ? bSnap.data()?.items : [];
              const foundBatch = bList.find(
                (b) =>
                  String(b.product_name || "").trim().toLowerCase() ===
                  match.product.name.trim().toLowerCase()
              );
              if (foundBatch) {
                batchNo = foundBatch.batch_no;
                expiryDate = foundBatch.expiry_date;
              }
            } catch {
              // ignore
            }
          }
          setLookupResult({
            kind: "product",
            name: match.product.name,
            weight: match.variant.weight_label,
            price: Number(match.variant.price) || 0,
            stock: Number(match.variant.stock_quantity) || 0,
            barcode: match.barcode,
            batchNo,
            expiryDate,
          });
          setLastFeedback({
            ok: true,
            text: `${match.product.name} (${match.variant.weight_label})${batchNo ? ` · Batch: ${batchNo}` : ""}`,
          });
          return;
        }

        // 3. Raw fallback
        playBeep();
        setLookupResult({ kind: "raw", text: code });
        setLastFeedback({ ok: true, text: `Scanned: ${code}` });
        return;
      }

      if (!sessionId || !pairKey) return;

      const now = Date.now();
      if (
        !forceConfirm &&
        lastScanRef.current.code === code &&
        now - lastScanRef.current.at < 1800
      ) {
        return;
      }
      lastScanRef.current = { code, at: now };

      const activeMode = modeRef.current;
      const scanQty = Math.max(1, Number(overrideQty ?? qtyRef.current) || 1);

      // Fast direct-to-Firestore path for billing, stock_in, and capture (0 serverless lag!)
      if (
        activeMode === "capture" ||
        ((activeMode === "billing" || activeMode === "stock_in") &&
          productsRef.current.length > 0)
      ) {
        const eventId = `evt_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .slice(2, 6)}`;

        if (activeMode === "capture") {
          playBeep();
          if (navigator.vibrate) navigator.vibrate(60);
          const eventPayload = {
            id: eventId,
            code,
            product_id: "",
            product_name: "Captured Barcode",
            weight_label: "",
            price: 0,
            stock_quantity: 0,
            variant_index: 0,
            quantity: 1,
            mode: "capture",
            created_at: new Date().toISOString(),
          };
          speakText("Barcode captured", voiceRef.current);
          setLastFeedback({ ok: true, text: `Captured Barcode: ${code}` });
          setLogs((prev) => [
            {
              id: eventId,
              name: "Captured Barcode",
              weight: "SKU",
              price: 0,
              quantity: 1,
              code,
              time: new Date().toLocaleTimeString(),
            },
            ...prev.slice(0, 14),
          ]);
          try {
            await updateDoc(
              doc(db, "site_settings", `scanner_session_${sessionId}`),
              { events: arrayUnion(eventPayload) }
            );
            return;
          } catch {
            // Fall through to API fallback
          }
        } else {
          const match = findProductVariantByBarcode(productsRef.current, code);
          if (match) {
            playBeep();
            if (navigator.vibrate) navigator.vibrate(60);
            const eventPayload = {
              id: eventId,
              code: match.barcode,
              product_id: match.product.id,
              product_name: match.product.name,
              weight_label: match.variant.weight_label,
              price: Number(match.variant.price) || 0,
              stock_quantity: Number(match.variant.stock_quantity) || 0,
              variant_index: match.variantIndex,
              quantity: scanQty,
              mode: activeMode,
              ...(match.batchNo ? { batch_no: match.batchNo } : {}),
              ...(match.expiryDate ? { expiry_date: match.expiryDate } : {}),
              created_at: new Date().toISOString(),
            };
            speakText(match.product.name, voiceRef.current);
            setLastFeedback({
              ok: true,
              text: `Sent: ${match.product.name} (${match.variant.weight_label}) × ${scanQty}${match.batchNo ? ` · Batch: ${match.batchNo}` : ""}${match.expiryDate ? ` · Exp: ${match.expiryDate}` : ""}`,
            });
            setLogs((prev) => [
              {
                id: eventId,
                name: match.product.name,
                weight: match.variant.weight_label || "SKU",
                price: eventPayload.price,
                quantity: scanQty,
                code: match.barcode,
                time: new Date().toLocaleTimeString(),
              },
              ...prev.slice(0, 14),
            ]);
            try {
              await updateDoc(
                doc(db, "site_settings", `scanner_session_${sessionId}`),
                { events: arrayUnion(eventPayload) }
              );
              return;
            } catch {
              // Fall through to API fallback
            }
          }
        }
      }

      setSending(true);
      try {
        const res = await fetch("/api/scanner/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            pairKey,
            code,
            quantity: overrideQty ?? qtyRef.current,
            forceConfirm,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          playErrorBeep();
          if (navigator.vibrate) navigator.vibrate([180, 80, 180]);
          const errMsg = data.error || `Not found: ${code}`;
          setLastFeedback({ ok: false, text: errMsg });
          speakText(
            errMsg.toLowerCase().includes("wrong")
              ? "Wrong item!"
              : errMsg.toLowerCase().includes("already")
              ? "Already packed!"
              : "Not found",
            voiceRef.current
          );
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
            required: Number(data.required) || 1,
            packed: Number(data.packed) || 0,
            confirmQty: Number(data.remaining) || 1,
          });
          setLastFeedback({
            ok: true,
            text: `Order needs ${data.remaining} pcs of ${data.item.product_name} â€” tap Confirm below`,
          });
          speakText(
            `${data.remaining} pieces of ${data.item.product_name}`,
            voiceRef.current
          );
          return;
        }

        setPendingMultiQty(null);
        playBeep();
        if (navigator.vibrate) navigator.vibrate(80);

        const item = data.item;
        const spokenMsg =
          item.mode === "capture"
            ? "Barcode captured"
            : item.mode === "box_dispatch"
            ? `Order ${item.code} ready for dispatch`
            : `${item.product_name}`;
        speakText(spokenMsg, voiceRef.current);
        setLastFeedback({
          ok: true,
          text:
            item.mode === "capture"
              ? `Captured Barcode: ${item.code}`
              : item.mode === "pack_verify" || item.mode === "box_dispatch"
              ? item.message || `Verified: ${item.product_name}`
              : `Sent: ${item.product_name} (${item.weight_label}) Ã— ${item.quantity}`,
        });
        setLogs((prev) => [
          {
            id: data.eventId || String(Date.now()),
            name: item.mode === "capture" ? "Captured Barcode" : item.product_name,
            weight: item.weight_label || "SKU",
            price: item.price,
            quantity: item.quantity,
            code: item.code,
            time: new Date().toLocaleTimeString(),
          },
          ...prev.slice(0, 14),
        ]);
      } catch {
        const queued: QueuedScan = {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          code,
          quantity: overrideQty ?? qtyRef.current,
          forceConfirm,
        };
        setRetryQueue((prev) => [...prev, queued]);
        setLastFeedback({
          ok: false,
          text: `Wi-Fi offline â€” queued ${code} to auto-retry`,
        });
      } finally {
        setSending(false);
      }
    },
    [sessionId, pairKey]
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
        "Live camera requires HTTPS on mobile browsers. Use 'Scan via Camera Photo' below (works on HTTP) or open on your HTTPS site."
      );
      return;
    }
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (scannerRef.current) {
        await stopCamera();
      }
      const qr = new Html5Qrcode("rnr-phone-scanner-reader", {
        experimentalFeatures: { useBarCodeDetectorIfSupported: true },
        verbose: false,
      });
      scannerRef.current = qr;
      await qr.start(
        { facingMode: "environment" },
        {
          fps: 15,
          qrbox: { width: 240, height: 180 },
        },
        (decodedText: string) => {
          sendCode(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err: any) {
      setCameraError(
        err?.message ||
          "Camera access denied or unavailable. Try 'Scan via Camera Photo' below."
      );
      setCameraActive(false);
    }
  }, [sendCode, stopCamera]);

  const handlePhotoScan = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      setCameraError("");
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        const qr = new Html5Qrcode("rnr-phone-scanner-photo-tmp");
        const decoded = await qr.scanFile(file, false);
        qr.clear();
        await sendCode(decoded);
      } catch {
        setLastFeedback({
          ok: false,
          text: "Could not read a QR or barcode from that photo. Try a clearer close-up.",
        });
      }
    },
    [sendCode]
  );

  useEffect(() => {
  
  return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  // Auto-flush offline retry queue every 3s or when back online
  useEffect(() => {
    if (retryQueue.length === 0 || !sessionId || !pairKey) return;

    const flush = async () => {
      const next = retryQueue[0];
      if (!next) return;
      try {
        const res = await fetch("/api/scanner/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            pairKey,
            code: next.code,
            quantity: next.quantity,
            forceConfirm: next.forceConfirm,
          }),
        });
        if (res.ok || res.status < 500) {
          setRetryQueue((prev) => prev.filter((q) => q.id !== next.id));
          if (res.ok) {
            setLastFeedback({ ok: true, text: `Synced queued scan: ${next.code}` });
          }
        }
      } catch {
        // still offline, will retry
      }
    };

    const timer = setInterval(flush, 3000);
    window.addEventListener("online", flush);
  
  return () => {
      clearInterval(timer);
      window.removeEventListener("online", flush);
    };
  }, [retryQueue, sessionId, pairKey]);


  const startPairingCamera = useCallback(async () => {
    setPairError("");
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (pairingScannerRef.current) {
        await pairingScannerRef.current.stop().catch(() => {});
      }
      const qr = new Html5Qrcode("rnr-pair-qr-reader", {
        experimentalFeatures: { useBarCodeDetectorIfSupported: true },
        verbose: false,
      });
      pairingScannerRef.current = qr;
      setPairingCamActive(true);
      await qr.start(
        { facingMode: "environment" },
        { fps: 15, qrbox: { width: 240, height: 240 } },
        (decodedText: string) => {
          try {
            const u = new URL(decodedText);
            const s = u.searchParams.get("s") || "";
            const k = u.searchParams.get("k") || "";
            if (s && k) {
              qr.stop().catch(() => {});
              setPairingCamActive(false);
              setSessionId(s);
              setPairKey(k);
              try {
                localStorage.setItem(
                  SAVED_PAIR_KEY,
                  JSON.stringify({ sessionId: s, pairKey: k })
                );
              } catch {
                // ignore
              }
              playBeep();
            }
          } catch {
            // not a valid pairing URL
          }
        },
        () => {}
      );
    } catch (err: any) {
      setPairingCamActive(false);
      setPairError(err?.message || "Camera permission needed to scan desktop QR.");
    }
  }, []);

  const handleResetPairing = useCallback(() => {
    try {
      localStorage.removeItem(SAVED_PAIR_KEY);
    } catch {
      // ignore
    }
    if (scannerRef.current) {
      scannerRef.current.stop().catch(() => {});
      setCameraActive(false);
    }
    setSessionId("");
    setPairKey("");
    setPairStatus("error");
    setPairError("Scan the QR code on your desktop Admin screen to pair.");
  }, []);
  return (
    <div className="min-h-screen bg-[#111111] text-white px-4 py-5 flex flex-col max-w-md mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white text-[#111111] flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-wide uppercase">
              RNRFoods Scanner
            </h1>
            <p className="text-[11px] text-neutral-400">
              Mode:{" "}
              <span className="text-white font-semibold uppercase">
                {mode === "stock_in"
                  ? "Stock-In"
                  : mode === "capture"
                  ? "Capture Barcode"
                  : mode === "pack_verify"
                  ? "Pack & Verify"
                  : mode === "box_dispatch"
                  ? "Box Dispatch"
                  : "Billing"}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVoiceEnabled((v) => !v)}
            className={`p-2 rounded-xl border text-xs ${
              voiceEnabled
                ? "bg-white/10 border-white/20 text-white"
                : "bg-neutral-900 border-neutral-800 text-neutral-500"
            }`}
            title={voiceEnabled ? "Voice Readout On" : "Voice Readout Muted"}
          >
            {voiceEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          {pairStatus === "paired" && (
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold border border-emerald-500/30">
              <CheckCircle2 className="w-3.5 h-3.5" /> Paired
            </span>
            <button
              type="button"
              onClick={handleResetPairing}
              className="px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-800 text-[10px] font-semibold text-neutral-300 hover:text-white"
            >
              Switch PC
            </button>
          </div>
        )}
        {pairStatus === "pairing" && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-neutral-300 text-[11px]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Pairing...
          </span>
        )}
        </div>
      </div>

      {retryQueue.length > 0 && (
        <div className="mb-3 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs font-semibold flex items-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            Offline Queue: {retryQueue.length} scan(s) waiting to sync...
          </span>
        </div>
      )}

      {/* Mode Switcher: Synced to PC vs Standalone Lookup Info */}
      <div className="grid grid-cols-2 gap-2 mb-3 bg-neutral-900 p-1 rounded-xl border border-neutral-800">
        <button
          type="button"
          onClick={() => setLookupMode(false)}
          className={`py-2 px-3 rounded-lg text-xs font-bold transition ${
            !lookupMode
              ? "bg-white text-[#111111]"
              : "text-neutral-400 hover:text-white"
          }`}
        >
          Sync to PC Admin
        </button>
        <button
          type="button"
          onClick={() => {
            setLookupMode(true);
            setCameraError("");
          }}
          className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            lookupMode
              ? "bg-sky-400 text-[#111111]"
              : "text-neutral-400 hover:text-white"
          }`}
        >
          <Info className="w-3.5 h-3.5" /> Lookup Info Only
        </button>
      </div>

      {lookupMode && (
        <div className="flex items-center justify-between gap-2 mb-3 px-3 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-[11px]">
          <span className="text-neutral-400 font-semibold">Show Info:</span>
          <div className="flex rounded-lg bg-neutral-800 p-0.5">
            <button
              type="button"
              onClick={() => setLookupPosition("center")}
              className={`px-2.5 py-1 rounded-md font-bold transition ${
                lookupPosition === "center"
                  ? "bg-sky-400 text-[#111111]"
                  : "text-neutral-400"
              }`}
            >
              Center Popup
            </button>
            <button
              type="button"
              onClick={() => setLookupPosition("below")}
              className={`px-2.5 py-1 rounded-md font-bold transition ${
                lookupPosition === "below"
                  ? "bg-sky-400 text-[#111111]"
                  : "text-neutral-400"
              }`}
            >
              Below
            </button>
          </div>
        </div>
      )}

      {!lookupMode && pairStatus === "error" ? (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 text-center my-6 space-y-4">
          <QrCode className="w-10 h-10 text-white mx-auto" />
          <div>
            <h2 className="text-base font-bold text-white">Pair with Desktop Admin</h2>
            <p className="text-xs text-neutral-400 mt-1">{pairError}</p>
          </div>
          <div
            id="rnr-pair-qr-reader"
            className={`w-full rounded-xl overflow-hidden bg-black ${
              pairingCamActive ? "min-h-[240px]" : "hidden"
            }`}
          />
          {!pairingCamActive && (
            <button
              type="button"
              onClick={startPairingCamera}
              className="w-full py-3 rounded-xl bg-white text-[#111111] font-bold text-sm flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" /> Scan Desktop QR to Pair
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Camera Viewfinder */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3 mb-4">
            <div
              id="rnr-phone-scanner-reader"
              className="w-full rounded-xl overflow-hidden bg-black min-h-[220px] flex items-center justify-center"
            />
            <div id="rnr-phone-scanner-photo-tmp" className="hidden" />
            {cameraError && (
              <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 mt-2 text-center">
                {cameraError}
              </p>
            )}
            <div className="mt-3 flex flex-col gap-2">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="w-full py-3 rounded-xl bg-white text-[#111111] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99]"
                >
                  <Camera className="w-4 h-4" /> Start Live Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="w-full py-3 rounded-xl bg-red-600 text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.99]"
                >
                  <StopCircle className="w-4 h-4" /> Stop Camera
                </button>
              )}
              <label className="w-full py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer text-center">
                <Camera className="w-4 h-4" /> Scan via Camera Photo (Works on HTTP)
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoScan}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Quantity & Feedback */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 mb-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
                Quantity per Scan
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-lg bg-neutral-800 flex items-center justify-center"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-bold text-sm">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="w-8 h-8 rounded-lg bg-neutral-800 flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {pendingMultiQty && (
              <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="w-full max-w-sm bg-neutral-900 border-2 border-emerald-500 rounded-3xl p-5 space-y-4 shadow-2xl">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                        Multi-Quantity Item
                      </p>
                      <h3 className="text-base font-bold text-white mt-0.5">
                        {pendingMultiQty.name} ({pendingMultiQty.weight})
                      </h3>
                      <p className="text-xs text-emerald-200 mt-1">
                        Order needs{" "}
                        <strong className="text-white text-sm">
                          {pendingMultiQty.remaining}
                        </strong>{" "}
                        pcs ({pendingMultiQty.packed}/{pendingMultiQty.required}{" "}
                        packed)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingMultiQty(null)}
                      className="px-2.5 py-1 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold"
                    >
                      Close
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={sending}
                    onClick={() =>
                      sendCode(
                        pendingMultiQty.code,
                        pendingMultiQty.remaining,
                        true
                      )
                    }
                    className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#111111] font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
                  >
                    <CheckCircle2 className="w-5 h-5" /> Confirm All{" "}
                    {pendingMultiQty.remaining} pcs
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-neutral-800">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPendingMultiQty((p) =>
                            p
                              ? {
                                  ...p,
                                  confirmQty: Math.max(1, p.confirmQty - 1),
                                }
                              : p
                          )
                        }
                        className="w-9 h-9 rounded-xl bg-neutral-800 flex items-center justify-center"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold">
                        {pendingMultiQty.confirmQty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingMultiQty((p) =>
                            p
                              ? {
                                  ...p,
                                  confirmQty: Math.min(
                                    p.remaining,
                                    p.confirmQty + 1
                                  ),
                                }
                              : p
                          )
                        }
                        className="w-9 h-9 rounded-xl bg-neutral-800 flex items-center justify-center"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={sending}
                      onClick={() =>
                        sendCode(
                          pendingMultiQty.code,
                          pendingMultiQty.confirmQty,
                          true
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-white text-[#111111] text-xs font-bold"
                    >
                      Confirm {pendingMultiQty.confirmQty} pcs
                    </button>
                  </div>
                </div>
              </div>
            )}

            {lookupMode && lookupResult && (
              <div
                className={
                  lookupPosition === "center"
                    ? "fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                    : "mb-3"
                }
              >
                <div
                  className={`bg-neutral-900 border border-sky-500/40 rounded-2xl p-4 space-y-2.5 ${
                    lookupPosition === "center"
                      ? "w-full max-w-sm shadow-2xl border-2 border-sky-400"
                      : ""
                  }`}
                >
                {lookupResult.kind === "product" ? (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-400">
                          <Package className="w-3 h-3" /> Product Details
                        </span>
                        <h3 className="text-base font-bold text-white mt-0.5">
                          {lookupResult.name}
                        </h3>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-white text-[#111111] text-xs font-extrabold">
                        ₹{lookupResult.price.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-neutral-800/80 rounded-xl p-2">
                        <div className="text-[10px] text-neutral-400">Weight</div>
                        <div className="font-bold text-white">{lookupResult.weight}</div>
                      </div>
                      <div className="bg-neutral-800/80 rounded-xl p-2">
                        <div className="text-[10px] text-neutral-400">Current Stock</div>
                        <div className="font-bold text-emerald-400">{lookupResult.stock} pcs</div>
                      </div>
                      {lookupResult.batchNo && (
                        <div className="bg-neutral-800/80 rounded-xl p-2">
                          <div className="text-[10px] text-neutral-400">Batch No</div>
                          <div className="font-bold font-mono text-amber-300">{lookupResult.batchNo}</div>
                        </div>
                      )}
                      {lookupResult.expiryDate && (
                        <div className="bg-neutral-800/80 rounded-xl p-2">
                          <div className="text-[10px] text-neutral-400">Expiry Date</div>
                          <div className="font-bold text-white">{lookupResult.expiryDate}</div>
                        </div>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-neutral-400">
                      SKU: {lookupResult.barcode}
                    </div>
                  </>
                ) : lookupResult.kind === "order" ? (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-400">
                          <Truck className="w-3 h-3" /> {lookupResult.source} Shipping Box
                        </span>
                        <h3 className="text-base font-bold text-white mt-0.5">
                          {lookupResult.customerName}
                        </h3>
                        <p className="text-[11px] text-neutral-400">
                          Order #{lookupResult.orderId.slice(-6).toUpperCase()} · Status:{" "}
                          <strong className="text-emerald-300 uppercase">
                            {lookupResult.status.replace(/_/g, " ")}
                          </strong>
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-white text-[#111111] text-xs font-extrabold">
                        ₹{lookupResult.totalAmount.toLocaleString("en-IN")}
                      </span>
                    </div>
                    {lookupResult.phone && (
                      <a
                        href={`tel:${lookupResult.phone}`}
                        className="inline-block text-xs font-semibold text-sky-300 underline"
                      >
                        Ph: {lookupResult.phone}
                      </a>
                    )}
                    {lookupResult.address && (
                      <p className="text-xs text-neutral-300 bg-neutral-800/70 rounded-xl p-2">
                        {lookupResult.address}
                      </p>
                    )}
                    {lookupResult.items.length > 0 && (
                      <div className="border-t border-neutral-800 pt-2 space-y-1 text-xs">
                        {lookupResult.items.map((it, i) => (
                          <div key={i} className="flex justify-between text-neutral-200">
                            <span>
                              {it.name} {it.weight ? `(${it.weight})` : ""}
                            </span>
                            <span className="font-bold">× {it.quantity}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                      Scanned Data
                    </div>
                    <p className="text-xs font-mono text-white break-all mt-1">
                      {lookupResult.text}
                    </p>
                  </div>
                )}
                  <button
                    type="button"
                    onClick={() => setLookupResult(null)}
                    className="w-full py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-bold text-white mt-2"
                  >
                    Close / Scan Next
                  </button>
                </div>
              </div>
            )}

            {lastFeedback && (
              <div
                className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                  lastFeedback.ok
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "bg-red-500/15 text-red-300 border border-red-500/30"
                }`}
              >
                {lastFeedback.ok ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{lastFeedback.text}</span>
              </div>
            )}

            {/* Manual Code Fallback */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendCode(manualCode);
                setManualCode("");
              }}
              className="flex gap-2 pt-1"
            >
              <input
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Or type barcode / SKU..."
                className="flex-1 px-3 py-2 rounded-xl bg-neutral-800 border border-neutral-700 text-xs text-white placeholder:text-neutral-500 font-mono focus:outline-none focus:border-white"
              />
              <button
                type="submit"
                disabled={sending || !manualCode.trim()}
                className="px-3.5 py-2 rounded-xl bg-white text-[#111111] text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </form>
          </div>

          {/* Capture Next Variant Banner */}
          {mode === "capture" && captureTarget && (
            <div className="bg-blue-500/15 border border-blue-500/40 rounded-2xl p-3.5 mb-4 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-blue-300">
                <span>Scan Variant {captureTarget.currentIndex + 1} of {captureTarget.totalCount}</span>
                {captureTarget.productName && (
                  <span className="truncate max-w-[160px]">{captureTarget.productName}</span>
                )}
              </div>
              <p className="text-sm font-bold text-white">
                Now Scan: <span className="text-blue-300">{captureTarget.currentLabel}</span>
              </p>
              <p className="text-xs text-neutral-300">
                {captureTarget.nextLabel
                  ? `Up Next: ${captureTarget.nextLabel}`
                  : "Last variant in this product"}
              </p>
            </div>
          )}

          {/* Recent Scans */}
          <div className="flex-1">
            <h2 className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2">
              Sent to Browser ({logs.length})
            </h2>
            {logs.length === 0 ? (
              <p className="text-xs text-neutral-500 text-center py-6 border border-dashed border-neutral-800 rounded-2xl">
                Scan any product QR or barcode to send it to your desktop tab.
              </p>
            ) : (
              <div className="space-y-2">
                {logs.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-xl px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-white">
                        {l.name}{" "}
                        <span className="text-neutral-400 font-normal">
                          ({l.weight})
                        </span>
                      </p>
                      <p className="text-[10px] font-mono text-neutral-500">
                        {l.code} â€¢ {l.time}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-400">
                      Ã— {l.quantity}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function ScannerPage() {

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#111111] text-white flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      }
    >
      <ScannerContent />
    </Suspense>
  );
}
