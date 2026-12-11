"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, Plus, Save, ShieldCheck, Trash2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { apiFetch } from "@/lib/api";
import type { Campaign, KnowledgeDoc, Product } from "@/lib/types";

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [newAudience, setNewAudience] = useState("");
  const [notice, setNotice] = useState("");

  // New KB Doc form
  const [kbProductId, setKbProductId] = useState<number>(1);
  const [kbTitle, setKbTitle] = useState("");
  const [kbCategory, setKbCategory] = useState("General");
  const [kbContent, setKbContent] = useState("");

  const loadAll = useCallback(async () => {
    const [c, p, d] = await Promise.all([
      apiFetch<Campaign[]>("/api/campaigns"),
      apiFetch<Product[]>("/api/products"),
      apiFetch<KnowledgeDoc[]>("/api/knowledge-base"),
    ]);
    setCampaigns(c);
    setProducts(p);
    setDocs(d);
    if (p.length > 0) setKbProductId(p[0].id);
  }, []);

  useEffect(() => {
    loadAll().catch(() => {});
  }, [loadAll]);

  const activeCampaign = campaigns[0];

  async function updateCampaignField(patch: Partial<Campaign>) {
    if (!activeCampaign) return;
    const updated = await apiFetch<Campaign>(
      `/api/campaigns/${activeCampaign.id}`,
      {
        method: "PATCH",
        body: JSON.stringify(patch),
      }
    );
    setCampaigns([updated, ...campaigns.slice(1)]);
    setNotice("Campaign configuration saved.");
  }

  function handleAddAudience() {
    if (!activeCampaign || !newAudience.trim()) return;
    const next = Array.from(
      new Set([...activeCampaign.target_audiences, newAudience.trim()])
    );
    setNewAudience("");
    updateCampaignField({ target_audiences: next });
  }

  function handleRemoveAudience(aud: string) {
    if (!activeCampaign) return;
    const next = activeCampaign.target_audiences.filter((a) => a !== aud);
    updateCampaignField({ target_audiences: next });
  }

  function handleToggleCountry(country: string) {
    if (!activeCampaign) return;
    const exists = activeCampaign.countries.includes(country);
    const next = exists
      ? activeCampaign.countries.filter((c) => c !== country)
      : [...activeCampaign.countries, country];
    if (next.length === 0) return;
    updateCampaignField({ countries: next });
  }

  async function handleSaveProduct(product: Product) {
    await apiFetch<Product>(`/api/products/${product.id}`, {
      method: "PATCH",
      body: JSON.stringify({
        setup_price_usd: product.setup_price_usd,
        monthly_price_usd: product.monthly_price_usd,
        offer_summary: product.offer_summary,
      }),
    });
    setNotice(`Saved pricing & offer for ${product.name}.`);
    await loadAll();
  }

  async function handleAddKbDoc(e: React.FormEvent) {
    e.preventDefault();
    if (!kbTitle.trim() || !kbContent.trim()) return;
    await apiFetch<KnowledgeDoc>("/api/knowledge-base", {
      method: "POST",
      body: JSON.stringify({
        product_id: kbProductId,
        title: kbTitle.trim(),
        category: kbCategory.trim() || "General",
        content: kbContent.trim(),
      }),
    });
    setKbTitle("");
    setKbContent("");
    setNotice("Added Knowledge Base article for AI Sales Closer RAG.");
    await loadAll();
  }

  async function handleDeleteKbDoc(id: number) {
    await apiFetch(`/api/knowledge-base/${id}`, { method: "DELETE" });
    await loadAll();
  }

  return (
    <AdminShell
      title="Dynamic Campaign & Product Studio"
      subtitle="Module 1 & Module 4 Knowledge Base — switch target niches anytime (Schools, Tuition Centers, Clinics, Real Estate)"
    >
      {notice && (
        <div className="mb-5 bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-lg text-sm flex justify-between">
          <span>{notice}</span>
          <button
            onClick={() => setNotice("")}
            className="text-xs font-semibold underline"
          >
            Close
          </button>
        </div>
      )}

      {/* Campaign Panel */}
      {activeCampaign && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {activeCampaign.name}
              </h2>
              <p className="text-xs text-slate-500">
                Working Window: {activeCampaign.working_window_start} –{" "}
                {activeCampaign.working_window_end} {activeCampaign.timezone}
              </p>
            </div>

            {/* Draft vs Auto Mode */}
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => updateCampaignField({ reply_mode: "DRAFT" })}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  activeCampaign.reply_mode === "DRAFT"
                    ? "bg-amber-500 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Draft Mode (Week 7 Beta)
              </button>
              <button
                onClick={() => updateCampaignField({ reply_mode: "AUTO" })}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                  activeCampaign.reply_mode === "AUTO"
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Auto-Pilot (Week 8)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Target Audiences */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Target Audiences (Reusable for any niche)
              </label>
              <div className="flex flex-wrap gap-2 mb-3">
                {activeCampaign.target_audiences.map((aud) => (
                  <span
                    key={aud}
                    className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-800 border border-indigo-200 px-3 py-1 rounded-full text-xs font-medium"
                  >
                    {aud}
                    <button
                      onClick={() => handleRemoveAudience(aud)}
                      className="text-indigo-500 hover:text-indigo-900 font-bold"
                      title="Remove audience"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={newAudience}
                  onChange={(e) => setNewAudience(e.target.value)}
                  placeholder="Add niche (e.g. Clinics, Real Estate)"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={handleAddAudience}
                  className="inline-flex items-center gap-1 bg-slate-900 text-white text-xs font-semibold px-3.5 py-2 rounded-lg hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </div>

            {/* Countries & Window */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                Target Countries
              </label>
              <div className="flex flex-wrap gap-2 mb-4">
                {["UK", "USA", "Australia"].map((country) => {
                  const selected = activeCampaign.countries.includes(country);
                  return (
                    <button
                      key={country}
                      onClick={() => handleToggleCountry(country)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        selected
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      {country}
                    </button>
                  );
                })}
              </div>
              <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  Daily outreach cap: <strong>{activeCampaign.daily_limit}</strong> schools/day · Guardrails lock pricing & enforce 1-click GDPR/CAN-SPAM opt-out.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zero-Call Offer Matrix (Products) */}
      <h2 className="text-base font-bold text-slate-900 mb-3">
        Active Products (Zero-Call Pilot Offers)
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {products.map((prod, idx) => (
          <div
            key={prod.id}
            className="bg-white border border-slate-200 rounded-xl p-5"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-900">{prod.name}</span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                {prod.code}
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">{prod.tagline}</p>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Setup Fee (USD)
                </label>
                <input
                  type="number"
                  value={prod.setup_price_usd}
                  onChange={(e) => {
                    const copy = [...products];
                    copy[idx] = {
                      ...prod,
                      setup_price_usd: Number(e.target.value),
                    };
                    setProducts(copy);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Monthly Fee (USD)
                </label>
                <input
                  type="number"
                  value={prod.monthly_price_usd}
                  onChange={(e) => {
                    const copy = [...products];
                    copy[idx] = {
                      ...prod,
                      monthly_price_usd: Number(e.target.value),
                    };
                    setProducts(copy);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Offer Summary
              </label>
              <input
                value={prod.offer_summary}
                onChange={(e) => {
                  const copy = [...products];
                  copy[idx] = { ...prod, offer_summary: e.target.value };
                  setProducts(copy);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-500">
                Demo: <code>{prod.demo_url}</code>
              </span>
              <button
                onClick={() => handleSaveProduct(prod)}
                className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
              >
                <Save className="h-3.5 w-3.5" /> Save Offer
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* RAG Knowledge Base */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleAddKbDoc}
          className="bg-white border border-slate-200 rounded-xl p-5 h-fit"
        >
          <div className="flex items-center gap-2 font-bold text-slate-900 text-sm mb-3">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            Add RAG Knowledge Doc
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Product
              </label>
              <select
                value={kbProductId}
                onChange={(e) => setKbProductId(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Title
              </label>
              <input
                value={kbTitle}
                onChange={(e) => setKbTitle(e.target.value)}
                placeholder="e.g. Offline Exam Mode"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Category
              </label>
              <input
                value={kbCategory}
                onChange={(e) => setKbCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Answer Content
              </label>
              <textarea
                rows={4}
                value={kbContent}
                onChange={(e) => setKbContent(e.target.value)}
                placeholder="Exact facts AI Sales Closer will cite..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold py-2 rounded-lg"
            >
              Add to AI Knowledge Base
            </button>
          </div>
        </form>

        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">
            Indexed Product Knowledge Base ({docs.length} docs)
          </h3>
          {docs.map((doc) => {
            const prod = products.find((p) => p.id === doc.product_id);
            return (
              <div
                key={doc.id}
                className="bg-white border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-sm text-slate-900">
                      {doc.title}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {prod?.code || "GEN"} · {doc.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {doc.content}
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteKbDoc(doc.id)}
                  className="text-slate-400 hover:text-rose-600 p-1"
                  title="Delete doc"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </AdminShell>
  );
}
