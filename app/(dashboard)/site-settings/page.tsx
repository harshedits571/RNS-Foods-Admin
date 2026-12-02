"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import {
  Loader2,
  Save,
  Upload,
  Image as ImageIcon,
  Type,
  RotateCcw,
  Sparkles,
  Bell,
} from "lucide-react";
import { uploadImageToFirebase } from "@/lib/firebase/db";

const DEFAULTS = {
  hero_title: "Pure Ground Spices.",
  hero_heading: "Uncompromised Aroma.",
  hero_description:
    "Single-origin handpicked spices, stone-ground with traditional patience in Malegaon & Nashik. No preservatives, zero artificial colors, 100% authentic flavor.",
  hero_image_url: "/hero-spice-bg.jpg",
  hero_cta_text: "Shop All Masalas",
  hero_cta_link: "/products",
  whatsapp_cta_text: "Order on WhatsApp",
  telegram_bot_token: "",
  telegram_chat_id: "",
};

export default function SiteSettingsPage() {
  const [form, setForm] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("/hero-spice-bg.jpg");

  useEffect(() => {
    fetch("/api/admin/site-settings")
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.error) {
          setForm({
            hero_title: data.hero_title ?? DEFAULTS.hero_title,
            hero_heading: data.hero_heading ?? DEFAULTS.hero_heading,
            hero_description: data.hero_description ?? DEFAULTS.hero_description,
            hero_image_url: data.hero_image_url ?? DEFAULTS.hero_image_url,
            hero_cta_text: data.hero_cta_text ?? DEFAULTS.hero_cta_text,
            hero_cta_link: data.hero_cta_link ?? DEFAULTS.hero_cta_link,
            whatsapp_cta_text:
              data.whatsapp_cta_text ?? DEFAULTS.whatsapp_cta_text,
            telegram_bot_token:
              data.telegram_bot_token ?? DEFAULTS.telegram_bot_token,
            telegram_chat_id:
              data.telegram_chat_id ?? DEFAULTS.telegram_chat_id,
          });
          setPreviewUrl(data.hero_image_url || DEFAULTS.hero_image_url);
        }
      })
      .catch(() => toast.error("Failed to load site settings"))
      .finally(() => setLoading(false));
  }, []);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let imageUrl = form.hero_image_url;
      if (imageFile) {
        imageUrl = await uploadImageToFirebase(imageFile, "site");
      }

      const payload = { ...form, hero_image_url: imageUrl };
      const res = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");

      setForm(payload);
      setImageFile(null);
      setPreviewUrl(imageUrl);
      toast.success("Homepage hero settings saved!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save site settings");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setForm(DEFAULTS);
    setImageFile(null);
    setPreviewUrl(DEFAULTS.hero_image_url);
    toast.info("Reset fields to defaults — click Save Changes to apply.");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="w-8 h-8 animate-spin text-[#111111]" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-[#111111] uppercase tracking-wide">
            Site Settings
          </h1>
          <p className="text-sm text-[#707072]">
            Customize your storefront hero background image, title, heading, and buttons.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E5E5E5] hover:bg-[#F5F5F5] text-xs font-semibold rounded-xl text-[#4B4B4D] transition self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* Live Preview */}
      <div className="bg-[#111111] rounded-2xl overflow-hidden border border-[#EAEAEA] relative min-h-[260px] flex items-center p-6 sm:p-10">
        {previewUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt="Hero preview"
            className="absolute inset-0 w-full h-full object-cover opacity-75"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/35 to-transparent" />
        <div className="relative z-10 max-w-xl space-y-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 text-white backdrop-blur-sm border border-white/20">
            <Sparkles className="w-3 h-3" /> Live Hero Preview
          </span>
          <h2 className="font-display text-3xl sm:text-4xl text-white uppercase leading-[0.95]">
            {form.hero_title || "Your Title"}
            <br />
            <span className="text-white/90">
              {form.hero_heading || "Your Heading"}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-white/85 line-clamp-3">
            {form.hero_description}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="px-4 py-1.5 bg-white text-[#111111] rounded-full text-xs font-semibold">
              {form.hero_cta_text}
            </span>
            <span className="px-4 py-1.5 bg-white/15 text-white border border-white/25 rounded-full text-xs font-medium">
              {form.whatsapp_cta_text}
            </span>
          </div>
        </div>
      </div>

      {/* Edit Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Background Image Card */}
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#F0F0F0]">
            <ImageIcon className="w-4 h-4 text-[#111111]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
              Hero Background Image
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-2">
                Upload New Background Image
              </label>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#E5E5E5] hover:border-[#111111] rounded-xl p-6 cursor-pointer bg-[#FAFAFA] transition">
                <Upload className="w-6 h-6 text-[#707072] mb-2" />
                <span className="text-xs font-semibold text-[#111111]">
                  {imageFile ? imageFile.name : "Click to choose image"}
                </span>
                <span className="text-[11px] text-[#9E9EA0] mt-0.5">
                  Recommended: 1920×1080 JPG or WebP
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-2">
                Or Image URL / Path
              </label>
              <input
                type="text"
                value={form.hero_image_url}
                onChange={(e) => {
                  setForm({ ...form, hero_image_url: e.target.value });
                  if (!imageFile) setPreviewUrl(e.target.value);
                }}
                placeholder="/hero-spice-bg.jpg or https://..."
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
              />
              <p className="text-[11px] text-[#9E9EA0] mt-1.5">
                Uploading a file will automatically replace this URL upon saving.
              </p>
            </div>
          </div>
        </div>

        {/* Text & Headings Card */}
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#F0F0F0]">
            <Type className="w-4 h-4 text-[#111111]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
              Title, Heading & Buttons
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                Title (Line 1)
              </label>
              <input
                type="text"
                required
                value={form.hero_title}
                onChange={(e) =>
                  setForm({ ...form, hero_title: e.target.value })
                }
                placeholder="Pure Ground Spices."
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                Heading (Line 2)
              </label>
              <input
                type="text"
                required
                value={form.hero_heading}
                onChange={(e) =>
                  setForm({ ...form, hero_heading: e.target.value })
                }
                placeholder="Uncompromised Aroma."
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
              Subheading / Description
            </label>
            <textarea
              rows={3}
              required
              value={form.hero_description}
              onChange={(e) =>
                setForm({ ...form, hero_description: e.target.value })
              }
              className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                Primary Button Text
              </label>
              <input
                type="text"
                value={form.hero_cta_text}
                onChange={(e) =>
                  setForm({ ...form, hero_cta_text: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                Primary Button Link
              </label>
              <input
                type="text"
                value={form.hero_cta_link}
                onChange={(e) =>
                  setForm({ ...form, hero_cta_link: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                WhatsApp Button Text
              </label>
              <input
                type="text"
                value={form.whatsapp_cta_text}
                onChange={(e) =>
                  setForm({ ...form, whatsapp_cta_text: e.target.value })
                }
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Telegram Instant Order Alerts */}
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#F0F0F0]">
            <Bell className="w-4 h-4 text-[#111111]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
              Telegram Order Alerts
            </h2>
          </div>
          <p className="text-xs text-[#707072]">
            Receive an instant Telegram message whenever a customer places an order or bulk inquiry. Create a bot via @BotFather and get your Chat ID via @userinfobot.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                Telegram Bot Token
              </label>
              <input
                type="password"
                value={form.telegram_bot_token}
                onChange={(e) =>
                  setForm({ ...form, telegram_bot_token: e.target.value })
                }
                placeholder="123456789:ABCdefGHIjklMNO..."
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
                Telegram Chat ID
              </label>
              <input
                type="text"
                value={form.telegram_chat_id}
                onChange={(e) =>
                  setForm({ ...form, telegram_chat_id: e.target.value })
                }
                placeholder="e.g. 987654321"
                className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111] focus:bg-white"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#111111] hover:bg-[#222222] disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition shadow-sm"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
