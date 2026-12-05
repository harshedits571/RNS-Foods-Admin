"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Mail,
  MessageCircle,
  Send,
  Users,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Search,
  Eye,
  ExternalLink,
  Clock,
  FlaskConical,
  ImagePlus,
  X,
} from "lucide-react";

type Recipient = {
  key: string;
  name: string;
  email: string;
  phone: string;
  isWholesaler: boolean;
  orderCount: number;
};

type CatalogProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  weight?: string;
  image?: string;
};

type CampaignLog = {
  id: string;
  channel: "email" | "whatsapp";
  campaignType: "promotional" | "custom";
  segment: string;
  subject: string;
  message: string;
  productNames: string[];
  provider: string;
  totalTargets: number;
  sentCount: number;
  failedCount: number;
  created_at: string;
};

export default function CampaignsPage() {
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [campaignType, setCampaignType] = useState<"promotional" | "custom">(
    "promotional"
  );
  const [segment, setSegment] = useState<
    "all" | "customers" | "wholesalers" | "repeat_buyers"
  >("all");

  const [emailStatus, setEmailStatus] = useState<{
    configured: boolean;
    provider: string;
    label: string;
  } | null>(null);
  const [whatsappStatus, setWhatsappStatus] = useState<{
    configured: boolean;
    provider: string;
    label: string;
  } | null>(null);

  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [unsubscribedCount, setUnsubscribedCount] = useState(0);
  const [logs, setLogs] = useState<CampaignLog[]>([]);
  const [loadingAudience, setLoadingAudience] = useState(true);

  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<CatalogProduct[]>(
    []
  );

  // Composer fields
  const [subject, setSubject] = useState(
    "Fresh Stock Arrived at RNRFoods — Pure Spices Ready!"
  );
  const [headline, setHeadline] = useState(
    "Fresh Batch Just Packed for Your Kitchen!"
  );
  const [message, setMessage] = useState(
    "We have restocked our freshest ground spices and masalas. Order today for fast home delivery!"
  );
  const [ctaText, setCtaText] = useState("Shop Fresh Spices");
  const [ctaUrl, setCtaUrl] = useState("");
  const [inboxStyle, setInboxStyle] = useState<"primary" | "promo">("primary");
  const [bannerImages, setBannerImages] = useState<string[]>([]);
  const [bannerUrlInput, setBannerUrlInput] = useState("");
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [waTemplateName, setWaTemplateName] = useState("");
  const [testEmail, setTestEmail] = useState("");

  const [sending, setSending] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const [sendingTest, setSendingTest] = useState(false);
  const [waQuickLinks, setWaQuickLinks] = useState<
    { name: string; phone: string; url: string }[]
  >([]);

  const loadAudience = async (seg: string) => {
    setLoadingAudience(true);
    try {
      const res = await fetch(
        `/api/admin/campaigns?segment=${encodeURIComponent(seg)}`
      );
      if (res.ok) {
        const data = await res.json();
        setEmailStatus(data.emailStatus);
        setWhatsappStatus(data.whatsappStatus);
        setRecipients(data.recipients || []);
        setUnsubscribedCount(data.unsubscribedCount || 0);
        setLogs(data.logs || []);
      }
    } catch {
      toast.error("Failed to load campaign audience");
    } finally {
      setLoadingAudience(false);
    }
  };

  useEffect(() => {
    loadAudience(segment);
  }, [segment]);

  useEffect(() => {
    fetch("/api/admin/products")
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => {
        if (!Array.isArray(list)) return;
        const mapped: CatalogProduct[] = list.map((p: any) => {
          const firstVar =
            Array.isArray(p.variants) && p.variants.length > 0
              ? p.variants[0]
              : null;
          return {
            id: p.id,
            name: String(p.name || "Product"),
            slug: String(p.slug || p.id),
            price: Number(firstVar?.price ?? p.price ?? 0),
            weight: firstVar?.weight ? String(firstVar.weight) : undefined,
            image:
              (Array.isArray(p.images) && p.images[0]) ||
              p.image_url ||
              undefined,
          };
        });
        setProducts(mapped);
      })
      .catch(() => {});
  }, []);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products.slice(0, 12);
    return products
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 12);
  }, [products, productSearch]);

  const emailTargetsCount = useMemo(
    () => recipients.filter((r) => Boolean(r.email)).length,
    [recipients]
  );

  const phoneTargetsCount = useMemo(
    () =>
      recipients.filter((r) => r.phone.replace(/\D/g, "").length >= 10).length,
    [recipients]
  );

  const toggleProduct = (p: CatalogProduct) => {
    setSelectedProducts((prev) =>
      prev.some((x) => x.id === p.id)
        ? prev.filter((x) => x.id !== p.id)
        : [...prev, p].slice(0, 6)
    );
  };

  const handleSendTestEmail = async () => {
    if (!testEmail.trim()) {
      toast.error("Enter your email address to send a test");
      return;
    }
    setSendingTest(true);
    try {
      const res = await fetch("/api/admin/campaigns/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "email",
          campaignType,
          segment,
          subject,
          headline,
          message,
          ctaText,
          ctaUrl,
          inboxStyle,
          bannerImages,
          products: campaignType === "promotional" ? selectedProducts : [],
          testEmail: testEmail.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Test email failed");
        return;
      }
      toast.success(`Test email sent to ${testEmail.trim()}!`);
    } catch {
      toast.error("Failed to send test email");
    } finally {
      setSendingTest(false);
    }
  };

  const handleSendCampaign = async () => {
    if (!message.trim()) {
      toast.error("Please write a message first");
      return;
    }
    if (channel === "email" && !subject.trim()) {
      toast.error("Please enter an email subject");
      return;
    }

    const targetCount =
      channel === "email" ? emailTargetsCount : phoneTargetsCount;
    if (targetCount === 0) {
      toast.error("No recipients found in this audience");
      return;
    }

    setSending(true);
    setWaQuickLinks([]);
    try {
      const res = await fetch("/api/admin/campaigns/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          campaignType,
          segment,
          subject,
          headline,
          message,
          ctaText,
          ctaUrl,
          inboxStyle,
          bannerImages,
          templateName: waTemplateName,
          products: campaignType === "promotional" ? selectedProducts : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Campaign failed");
        return;
      }

      if (channel === "whatsapp" && data.mode === "manual_links") {
        setWaQuickLinks(data.links || []);
        toast.success(
          `Prepared ${data.links?.length || 0} WhatsApp message links!`
        );
      } else {
        toast.success(
          `Campaign sent! Delivered: ${data.sentCount}, Failed: ${data.failedCount}`
        );
        loadAudience(segment);
      }
    } catch {
      toast.error("Failed to send campaign");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111111]">
            Email &amp; WhatsApp Campaigns
          </h1>
          <p className="text-sm text-[#707072] mt-1">
            Notify customers about new stock, offers, or custom updates.
          </p>
        </div>

        {/* Channel Switcher */}
        <div className="inline-flex bg-[#F3F3F5] p-1 rounded-xl border border-[#EAEAEA]">
          <button
            type="button"
            onClick={() => setChannel("email")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
              channel === "email"
                ? "bg-[#111111] text-white"
                : "text-[#555] hover:text-[#111111]"
            }`}
          >
            <Mail className="w-4 h-4" /> Email Campaign
          </button>
          <button
            type="button"
            onClick={() => setChannel("whatsapp")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
              channel === "whatsapp"
                ? "bg-[#007D48] text-white"
                : "text-[#555] hover:text-[#111111]"
            }`}
          >
            <MessageCircle className="w-4 h-4" /> WhatsApp Campaign
          </button>
        </div>
      </div>

      {/* Provider Status Banner */}
      {channel === "email" && emailStatus && (
        <div
          className={`rounded-2xl p-4 border flex items-start gap-3 ${
            emailStatus.configured
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
              : "bg-amber-50 border-amber-200 text-amber-950"
          }`}
        >
          {emailStatus.configured ? (
            <CheckCircle2 className="w-5 h-5 text-[#007D48] flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          )}
          <div className="text-xs leading-relaxed">
            <div className="font-bold text-sm">
              Email Sender: {emailStatus.label}
            </div>
            {!emailStatus.configured ? (
              <p className="mt-1 text-amber-900">
                To send using your Gmail right now, add{" "}
                <code className="bg-white px-1.5 py-0.5 rounded border">
                  GMAIL_USER
                </code>{" "}
                and{" "}
                <code className="bg-white px-1.5 py-0.5 rounded border">
                  GMAIL_APP_PASSWORD
                </code>{" "}
                in Vercel Environment Variables. Later when you upgrade to a
                custom domain, add{" "}
                <code className="bg-white px-1.5 py-0.5 rounded border">
                  RESEND_API_KEY
                </code>{" "}
                +{" "}
                <code className="bg-white px-1.5 py-0.5 rounded border">
                  RESEND_FROM_EMAIL
                </code>
                .
              </p>
            ) : (
              <p className="mt-0.5 text-emerald-900">
                Emails are sent individually with a 1-click Unsubscribe link to
                keep your sender reputation clean.
              </p>
            )}
          </div>
        </div>
      )}

      {channel === "whatsapp" && whatsappStatus && (
        <div
          className={`rounded-2xl p-4 border flex items-start gap-3 ${
            whatsappStatus.configured
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
              : "bg-sky-50 border-sky-200 text-sky-950"
          }`}
        >
          <MessageCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <div className="font-bold text-sm">
              WhatsApp Mode: {whatsappStatus.label}
            </div>
            {!whatsappStatus.configured && (
              <p className="mt-1">
                Without Meta Cloud API keys, clicking Generate creates ready-to-send
                1-click WhatsApp links for your selected customers. Add{" "}
                <code className="bg-white px-1.5 py-0.5 rounded border">
                  WHATSAPP_TOKEN
                </code>{" "}
                and{" "}
                <code className="bg-white px-1.5 py-0.5 rounded border">
                  WHATSAPP_PHONE_NUMBER_ID
                </code>{" "}
                in Vercel to automate bulk WhatsApp sends.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Composer */}
        <div className="lg:col-span-7 space-y-5">
          {/* Audience Card */}
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-[#111111] flex items-center gap-2">
                <Users className="w-4 h-4" /> 1. Choose Audience
              </h2>
              <span className="text-xs text-[#707072]">
                {loadingAudience
                  ? "Loading..."
                  : `${
                      channel === "email"
                        ? emailTargetsCount
                        : phoneTargetsCount
                    } recipients (${unsubscribedCount} unsubscribed)`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { key: "all", label: "All Users" },
                { key: "customers", label: "Retail Only" },
                { key: "wholesalers", label: "Wholesalers" },
                { key: "repeat_buyers", label: "Repeat Buyers" },
              ].map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => setSegment(seg.key as any)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                    segment === seg.key
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-[#555] border-[#EAEAEA] hover:bg-[#F7F7F8]"
                  }`}
                >
                  {seg.label}
                </button>
              ))}
            </div>
          </div>

          {/* Message Composer */}
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-[#111111] flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> 2. Write Message
              </h2>
              <div className="inline-flex bg-[#F3F3F5] p-0.5 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setCampaignType("promotional")}
                  className={`px-3 py-1 rounded-md font-bold ${
                    campaignType === "promotional"
                      ? "bg-white text-[#111111] shadow-sm"
                      : "text-[#666]"
                  }`}
                >
                  Promotional (With Photos)
                </button>
                <button
                  type="button"
                  onClick={() => setCampaignType("custom")}
                  className={`px-3 py-1 rounded-md font-bold ${
                    campaignType === "custom"
                      ? "bg-white text-[#111111] shadow-sm"
                      : "text-[#666]"
                  }`}
                >
                  Custom Message
                </button>
              </div>
            </div>

            {channel === "email" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#555] mb-1.5">
                    Inbox Delivery Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setInboxStyle("primary")}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border text-left transition ${
                        inboxStyle === "primary"
                          ? "bg-[#111111] text-white border-[#111111]"
                          : "bg-white text-[#555] border-[#EAEAEA]"
                      }`}
                    >
                      <div>Personal / Primary Style</div>
                      <div className="text-[10px] font-normal opacity-80">
                        Clean personal layout (best for Primary tab)
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInboxStyle("promo")}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border text-left transition ${
                        inboxStyle === "promo"
                          ? "bg-[#111111] text-white border-[#111111]"
                          : "bg-white text-[#555] border-[#EAEAEA]"
                      }`}
                    >
                      <div>Branded Newsletter Card</div>
                      <div className="text-[10px] font-normal opacity-80">
                        Rich banner + CTA (best for 10k+ bulk)
                      </div>
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#555] mb-1">
                    Email Subject Line
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] rounded-xl"
                    placeholder="e.g. Fresh Haldi & Mirchi Stock Just Arrived!"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#555] mb-1">
                    Headline inside Email
                  </label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] rounded-xl"
                    placeholder="e.g. New Harvest Spices Are Back in Stock"
                  />
                </div>
              </>
            )}

            {channel === "whatsapp" && whatsappStatus?.configured && (
              <div>
                <label className="block text-xs font-semibold text-[#555] mb-1">
                  Approved Meta Template Name (Optional for Business Marketing)
                </label>
                <input
                  type="text"
                  value={waTemplateName}
                  onChange={(e) => setWaTemplateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] rounded-xl"
                  placeholder="e.g. new_stock_promo (leave blank for plain text)"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#555] mb-1">
                Message Body
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E5E5E5] rounded-xl"
                placeholder="Write your announcement or promotional offer..."
              />
            </div>

            {channel === "email" && (
              <div className="space-y-3 pt-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#555]">
                    Custom Images / Banners ({bannerImages.length}/5 — full image, no crop)
                  </label>
                  {bannerImages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBannerImages([])}
                      className="text-xs font-bold text-red-600 inline-flex items-center gap-1 hover:underline"
                    >
                      <X className="w-3.5 h-3.5" /> Clear All
                    </button>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <label className="px-4 py-2 rounded-xl border border-[#EAEAEA] bg-[#F7F7F8] hover:bg-[#EFEFF2] text-xs font-bold text-[#111111] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap">
                    <ImagePlus className="w-4 h-4" />
                    {uploadingBanner ? "Processing..." : "Upload Images"}
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      disabled={uploadingBanner}
                      onChange={async (e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length === 0) return;
                        const remaining = 5 - bannerImages.length;
                        if (remaining <= 0) {
                          toast.error("Maximum 5 images allowed.");
                          e.target.value = "";
                          return;
                        }
                        setUploadingBanner(true);
                        try {
                          const newImages: string[] = [];
                          for (const file of files.slice(0, remaining)) {
                            if (
                              !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
                                file.type
                              )
                            ) {
                              toast.error(`${file.name}: Only JPG, PNG, WebP, GIF allowed.`);
                              continue;
                            }
                            if (file.size > 5 * 1024 * 1024) {
                              toast.error(`${file.name}: Must be under 5 MB.`);
                              continue;
                            }
                            const dataUrl = await new Promise<string>((resolve, reject) => {
                              const reader = new FileReader();
                              reader.onerror = () => reject(new Error("Read failed"));
                              reader.onload = () => {
                                const img = new Image();
                                img.onerror = () => reject(new Error("Invalid image"));
                                img.onload = () => {
                                  const maxW = 900;
                                  const scale = img.width > maxW ? maxW / img.width : 1;
                                  const canvas = document.createElement("canvas");
                                  canvas.width = Math.round(img.width * scale);
                                  canvas.height = Math.round(img.height * scale);
                                  const ctx = canvas.getContext("2d");
                                  if (!ctx) {
                                    reject(new Error("Canvas unavailable"));
                                    return;
                                  }
                                  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                                  resolve(canvas.toDataURL("image/jpeg", 0.84));
                                };
                                img.src = String(reader.result);
                              };
                              reader.readAsDataURL(file);
                            });
                            newImages.push(dataUrl);
                          }
                          if (newImages.length > 0) {
                            setBannerImages((prev) => [...prev, ...newImages].slice(0, 5));
                            toast.success(`${newImages.length} image(s) attached!`);
                          }
                        } catch {
                          toast.error("Could not load one or more image files.");
                        } finally {
                          setUploadingBanner(false);
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                  <div className="flex flex-1 gap-2">
                    <input
                      type="text"
                      value={bannerUrlInput}
                      onChange={(e) => setBannerUrlInput(e.target.value)}
                      placeholder="Or paste image https:// URL..."
                      className="flex-1 px-3.5 py-2 text-xs border border-[#E5E5E5] rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const url = bannerUrlInput.trim();
                        if (!/^https?:\/\//i.test(url)) {
                          toast.error("Enter a valid http/https image URL");
                          return;
                        }
                        if (bannerImages.length >= 5) {
                          toast.error("Maximum 5 images allowed.");
                          return;
                        }
                        setBannerImages((prev) => [...prev, url]);
                        setBannerUrlInput("");
                      }}
                      className="px-3 py-2 rounded-xl border border-[#EAEAEA] text-xs font-bold hover:bg-[#F7F7F8]"
                    >
                      Add
                    </button>
                  </div>
                </div>
                {bannerImages.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {bannerImages.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className="relative rounded-xl border border-[#EAEAEA] overflow-hidden bg-[#FAFAFA]"
                      >
                        <img
                          src={imgUrl}
                          alt={`Banner ${idx + 1}`}
                          className="w-full h-auto block"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setBannerImages((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black"
                          title="Remove image"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {channel === "email" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#555] mb-1">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={ctaText}
                    onChange={(e) => setCtaText(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-[#E5E5E5] rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#555] mb-1">
                    Custom Button Link (Optional)
                  </label>
                  <input
                    type="text"
                    value={ctaUrl}
                    onChange={(e) => setCtaUrl(e.target.value)}
                    placeholder="Defaults to /products"
                    className="w-full px-3.5 py-2 text-sm border border-[#E5E5E5] rounded-xl"
                  />
                </div>
              </div>
            )}

            {/* Product Picker for Promotional */}
            {campaignType === "promotional" && (
              <div className="pt-2 border-t border-[#F0F0F0] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#111111]">
                    Attach Products with Photos ({selectedProducts.length}/6)
                  </label>
                  <div className="relative w-48">
                    <Search className="w-3.5 h-3.5 text-[#999] absolute left-2.5 top-2.5" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Search product..."
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-[#E5E5E5] rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {filteredProducts.map((p) => {
                    const selected = selectedProducts.some(
                      (x) => x.id === p.id
                    );
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleProduct(p)}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition ${
                          selected
                            ? "border-[#111111] bg-[#F7F7F8]"
                            : "border-[#EAEAEA] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg object-cover border border-[#EEE] flex-shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[#F3F3F5] flex-shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#111111] truncate">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-[#707072]">
                            ₹{p.price} {p.weight ? `· ${p.weight}` : ""}
                          </div>
                        </div>
                        {selected && (
                          <CheckCircle2 className="w-4 h-4 text-[#007D48] flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Send Actions */}
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-5 space-y-4">
            {channel === "email" && mounted && (
              <div className="flex flex-col sm:flex-row gap-2 pb-4 border-b border-[#F0F0F0]">
                <input
                  type="text"
                  inputMode="email"
                  autoComplete="off"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-form-type="other"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="Enter your email to test first..."
                  className="flex-1 px-3.5 py-2.5 text-sm border border-[#E5E5E5] rounded-xl"
                />
                <button
                  type="button"
                  disabled={sendingTest}
                  onClick={handleSendTestEmail}
                  className="px-4 py-2.5 rounded-xl border border-[#111111] text-[#111111] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#F5F5F5]"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  {sendingTest ? "Sending Test..." : "Send Test Email"}
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={sending}
              onClick={handleSendCampaign}
              className={`w-full py-3.5 rounded-2xl text-white text-sm font-bold flex items-center justify-center gap-2 transition ${
                channel === "email"
                  ? "bg-[#111111] hover:bg-black"
                  : "bg-[#007D48] hover:bg-[#00663b]"
              }`}
            >
              <Send className="w-4 h-4" />
              {sending
                ? "Sending..."
                : channel === "email"
                ? `Send Email to ${emailTargetsCount} Recipient(s)`
                : whatsappStatus?.configured
                ? `Send WhatsApp to ${phoneTargetsCount} Recipient(s)`
                : `Generate WhatsApp Links (${phoneTargetsCount} Recipients)`}
            </button>
          </div>
        </div>

        {/* Right: Live Preview + WhatsApp Links + History */}
        <div className="lg:col-span-5 space-y-5">
          {/* Live Preview */}
          <div className="bg-white border border-[#EAEAEA] rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#EAEAEA] flex items-center gap-2 text-xs font-bold text-[#111111]">
              <Eye className="w-4 h-4" /> Live{" "}
              {channel === "email" ? "Email" : "WhatsApp"} Preview
            </div>

            {channel === "email" ? (
              <div className="p-4 bg-[#F4F4F5]">
                <div className="bg-white rounded-xl border border-[#E5E5E5] overflow-hidden">
                  <div className="bg-[#111111] px-4 py-3 text-white">
                    <div className="font-bold text-sm">RNRFoods</div>
                    <div className="text-[11px] text-zinc-300">
                      Pure &amp; Authentic Spices
                    </div>
                  </div>
                  <div className="p-4 space-y-3 text-xs">
                    <div className="text-[11px] text-[#707072]">
                      Subject: <strong className="text-[#111]">{subject}</strong>
                    </div>
                    {bannerImages.length > 0 && (
                      <div className="space-y-2">
                        {bannerImages.map((imgUrl, idx) => (
                          <img
                            key={idx}
                            src={imgUrl}
                            alt={`Banner preview ${idx + 1}`}
                            className="w-full h-auto rounded-lg border border-[#EEE] block"
                          />
                        ))}
                      </div>
                    )}
                    {headline && (
                      <h3 className="text-base font-bold text-[#111111]">
                        {headline}
                      </h3>
                    )}
                    <p className="text-[#333]">Hi Customer,</p>
                    <p className="text-[#333] whitespace-pre-line">{message}</p>

                    {campaignType === "promotional" &&
                      selectedProducts.length > 0 && (
                        <div className="space-y-2 pt-1">
                          {selectedProducts.map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center gap-2.5 p-2 rounded-lg border border-[#EEE] bg-[#FAFAFA]"
                            >
                              {p.image && (
                                <img
                                  src={p.image}
                                  alt={p.name}
                                  className="w-11 h-11 rounded-md object-cover"
                                />
                              )}
                              <div className="flex-1 min-w-0">
                                <div className="font-bold text-[#111] truncate">
                                  {p.name}
                                </div>
                                <div className="text-[#b91c1c] font-bold">
                                  ₹{p.price}
                                </div>
                              </div>
                              <span className="px-2.5 py-1 rounded bg-[#111] text-white text-[10px] font-bold">
                                Shop Now
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                    <div className="pt-2 text-center">
                      <span className="inline-block px-4 py-2 rounded-lg bg-[#b91c1c] text-white font-bold text-xs">
                        {ctaText || "Visit RNRFoods Store"}
                      </span>
                    </div>
                  </div>
                  <div className="bg-[#FAFAFA] px-4 py-2.5 border-t border-[#EEE] text-[10px] text-[#71717a] text-center">
                    Unsubscribe from promotional emails
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-[#E5DDD5]">
                <div className="bg-white rounded-2xl p-3.5 text-xs text-[#111] shadow-sm space-y-2 max-w-xs">
                  <p>Hi Customer,</p>
                  <p className="whitespace-pre-line">{message}</p>
                  {campaignType === "promotional" &&
                    selectedProducts.length > 0 && (
                      <div className="pt-1 text-[#007D48] font-medium space-y-0.5">
                        {selectedProducts.map((p) => (
                          <div key={p.id}>
                            • {p.name} - ₹{p.price}
                          </div>
                        ))}
                      </div>
                    )}
                </div>
              </div>
            )}
          </div>

          {/* Generated Quick WhatsApp Links (when Meta API is not configured) */}
          {waQuickLinks.length > 0 && (
            <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4 space-y-2.5">
              <div className="text-xs font-bold text-[#111111]">
                Quick WhatsApp Send List ({waQuickLinks.length})
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-[#F0F0F0]">
                {waQuickLinks.map((item, i) => (
                  <div
                    key={i}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-[#111]">{item.name}</div>
                      <div className="text-[#707072]">{item.phone}</div>
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#007D48] text-white font-bold"
                    >
                      Send <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Campaign History */}
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-4 space-y-3">
            <div className="text-xs font-bold text-[#111111] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Recent Campaigns
            </div>
            {logs.length === 0 ? (
              <p className="text-xs text-[#707072]">No campaigns sent yet.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {logs.slice(0, 10).map((l) => (
                  <div
                    key={l.id}
                    className="p-2.5 rounded-xl bg-[#FAFAFA] border border-[#F0F0F0] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#111] truncate">
                        {l.subject}
                      </span>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-white border border-[#EAEAEA]">
                        {l.channel}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#707072]">
                      Sent: <strong>{l.sentCount}</strong> / {l.totalTargets} ·{" "}
                      {new Date(l.created_at).toLocaleDateString("en-IN")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
