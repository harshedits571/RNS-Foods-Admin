"use client";

import { FileText } from "lucide-react";

export type ProductSpecsForm = {
  details_summary: string;
  form: string;
  storage: string;
  shelf_life: string;
  certification: string;
  origin_text: string;
  manufactured_by: string;
  sensory_text: string;
  sensory_tags_text: string;
  shipping_text: string;
  guarantee_text: string;
};

export const DEFAULT_PRODUCT_SPECS_FORM: ProductSpecsForm = {
  details_summary:
    "100% natural spices without added preservatives, starch fillers, MSG, artificial flavors, or synthetic colors.",
  form: "Fresh Ground Powder",
  storage: "Cool, Dry Airtight",
  shelf_life: "12 Months Batch",
  certification: "FSSAI Approved",
  origin_text:
    "Sourced directly from certified spice-growing agricultural regions across Maharashtra, Karnataka, and Kerala. Ground in small batches using low-heat stone mills to ensure that the delicate essential oils do not evaporate during the grinding cycle.",
  manufactured_by: "Manufactured & Marketed by: RNR Foods / RNRFoods.",
  sensory_text:
    "Delivers robust aromatic warmth, clean culinary depth, and natural golden/ruby pigmentation that blooms immediately upon heating with oil or ghee.",
  sensory_tags_text: "Pungent & Warm, High Volatile Oil, Rich Color Bloom",
  shipping_text:
    "Orders placed through the website or WhatsApp are confirmed quickly and dispatched within 24 hours. We offer fast courier delivery pan-India.",
  guarantee_text:
    "Freshness Guarantee: If you receive a damaged pouch or seal defect, contact our support for an immediate free replacement.",
};

export function serializeSpecs(form: ProductSpecsForm) {
  return {
    details_summary: form.details_summary.trim(),
    form: form.form.trim(),
    storage: form.storage.trim(),
    shelf_life: form.shelf_life.trim(),
    certification: form.certification.trim(),
    origin_text: form.origin_text.trim(),
    manufactured_by: form.manufactured_by.trim(),
    sensory_text: form.sensory_text.trim(),
    sensory_tags: form.sensory_tags_text
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    shipping_text: form.shipping_text.trim(),
    guarantee_text: form.guarantee_text.trim(),
  };
}

export function deserializeSpecs(specs?: any): ProductSpecsForm {
  if (!specs) return DEFAULT_PRODUCT_SPECS_FORM;
  return {
    details_summary:
      specs.details_summary || DEFAULT_PRODUCT_SPECS_FORM.details_summary,
    form: specs.form || DEFAULT_PRODUCT_SPECS_FORM.form,
    storage: specs.storage || DEFAULT_PRODUCT_SPECS_FORM.storage,
    shelf_life: specs.shelf_life || DEFAULT_PRODUCT_SPECS_FORM.shelf_life,
    certification:
      specs.certification || DEFAULT_PRODUCT_SPECS_FORM.certification,
    origin_text: specs.origin_text || DEFAULT_PRODUCT_SPECS_FORM.origin_text,
    manufactured_by:
      specs.manufactured_by || DEFAULT_PRODUCT_SPECS_FORM.manufactured_by,
    sensory_text:
      specs.sensory_text || DEFAULT_PRODUCT_SPECS_FORM.sensory_text,
    sensory_tags_text: Array.isArray(specs.sensory_tags)
      ? specs.sensory_tags.join(", ")
      : DEFAULT_PRODUCT_SPECS_FORM.sensory_tags_text,
    shipping_text:
      specs.shipping_text || DEFAULT_PRODUCT_SPECS_FORM.shipping_text,
    guarantee_text:
      specs.guarantee_text || DEFAULT_PRODUCT_SPECS_FORM.guarantee_text,
  };
}

export default function ProductSpecsFields({
  specs,
  onChange,
}: {
  specs: ProductSpecsForm;
  onChange: (next: ProductSpecsForm) => void;
}) {
  const set = (field: keyof ProductSpecsForm, val: string) =>
    onChange({ ...specs, [field]: val });

  return (
    <div className="bg-white rounded-2xl border border-[#EAEAEA] shadow-sm p-6 sm:p-7 space-y-5">
      <div className="flex items-center gap-2 pb-3 border-b border-[#EAEAEA]">
        <FileText className="w-4 h-4 text-[#111111]" />
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#111111]">
            Product Specifications & Information
          </h2>
          <p className="text-[11px] text-[#707072]">
            Customize the accordion specifications shown on this product&apos;s detail page.
          </p>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
          Details & Ingredients Summary
        </label>
        <textarea
          rows={2}
          value={specs.details_summary}
          onChange={(e) => set("details_summary", e.target.value)}
          className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#707072] mb-1">
            Form
          </label>
          <input
            type="text"
            value={specs.form}
            onChange={(e) => set("form", e.target.value)}
            className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#707072] mb-1">
            Storage
          </label>
          <input
            type="text"
            value={specs.storage}
            onChange={(e) => set("storage", e.target.value)}
            className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#707072] mb-1">
            Shelf Life
          </label>
          <input
            type="text"
            value={specs.shelf_life}
            onChange={(e) => set("shelf_life", e.target.value)}
            className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#707072] mb-1">
            Certification
          </label>
          <input
            type="text"
            value={specs.certification}
            onChange={(e) => set("certification", e.target.value)}
            className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
            Origin, Sourcing & Milling Process
          </label>
          <textarea
            rows={3}
            value={specs.origin_text}
            onChange={(e) => set("origin_text", e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
            Sensory & Aroma Profile
          </label>
          <textarea
            rows={3}
            value={specs.sensory_text}
            onChange={(e) => set("sensory_text", e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
            Manufactured & Marketed By
          </label>
          <input
            type="text"
            value={specs.manufactured_by}
            onChange={(e) => set("manufactured_by", e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
            Sensory Tags (Comma-separated)
          </label>
          <input
            type="text"
            value={specs.sensory_tags_text}
            onChange={(e) => set("sensory_tags_text", e.target.value)}
            placeholder="Pungent & Warm, High Volatile Oil, Rich Color Bloom"
            className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
            Shipping & Delivery Info
          </label>
          <textarea
            rows={2}
            value={specs.shipping_text}
            onChange={(e) => set("shipping_text", e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#4B4B4D] mb-1.5">
            Freshness / Quality Guarantee
          </label>
          <textarea
            rows={2}
            value={specs.guarantee_text}
            onChange={(e) => set("guarantee_text", e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl text-xs"
          />
        </div>
      </div>
    </div>
  );
}
