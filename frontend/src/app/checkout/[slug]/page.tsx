"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { Lead, OrderItem, Product } from "@/lib/types";

export default function PublicCheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Loading checkout portal...
        </div>
      }
    >
      <CheckoutContent params={params} />
    </Suspense>
  );
}

function CheckoutContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const searchParams = useSearchParams();
  const leadIdParam = searchParams.get("lead");

  const [products, setProducts] = useState<Product[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>(slug);
  const [instituteName, setInstituteName] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("UK");
  const [decisionMakerName, setDecisionMakerName] = useState("");
  const [decisionMakerEmail, setDecisionMakerEmail] = useState("");
  const [desiredSubdomain, setDesiredSubdomain] = useState("");
  const [studentCount, setStudentCount] = useState("180");
  const [paymentProvider, setPaymentProvider] = useState("Paddle");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<OrderItem | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<Product[]>("/api/products")
      .then((list) => {
        setProducts(list);
        if (list.some((p) => p.slug === slug)) {
          setSelectedSlug(slug);
        }
      })
      .catch(() => {});

    if (leadIdParam) {
      apiFetch<Lead>(`/api/leads/${leadIdParam}`)
        .then((lead) => {
          setInstituteName(lead.institute_name);
          setCity(lead.city.split(",")[0] || lead.city);
          setCountry(lead.country);
          setDecisionMakerName(lead.contact_name);
          setDecisionMakerEmail(lead.contact_email);
          const cleanHost = lead.website
            .replace(/^https?:\/\//, "")
            .replace(/\/.*$/, "");
          setDesiredSubdomain(`portal.${cleanHost}`);
        })
        .catch(() => {});
    }
  }, [slug, leadIdParam]);

  const activeProduct =
    products.find((p) => p.slug === selectedSlug) || products[0];

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeProduct) return;
    setSubmitting(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("product_slug", activeProduct.slug);
      formData.append("institute_name", instituteName);
      formData.append("city", city);
      formData.append("country", country);
      formData.append("decision_maker_name", decisionMakerName);
      formData.append("decision_maker_email", decisionMakerEmail);
      formData.append("desired_subdomain", desiredSubdomain);
      formData.append("student_count", studentCount);
      formData.append("payment_provider", paymentProvider);
      if (leadIdParam) formData.append("lead_id", leadIdParam);
      for (const f of files) {
        formData.append("files", f);
      }

      const order = await apiFetch<OrderItem>("/api/checkout/submit", {
        method: "POST",
        body: formData,
      });
      setCompletedOrder(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
              E
            </div>
            <div>
              <div className="font-bold text-sm text-slate-900">
                EdTech Turnkey Onboarding & Checkout
              </div>
              <div className="text-[11px] text-slate-500">
                24-Hour White-Label Launch · UK / USA / Australia
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-emerald-700 font-semibold">
            <Lock className="h-3.5 w-3.5" />
            Secured by Paddle / Lemon Squeezy
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {completedOrder ? (
          <div className="bg-white border border-emerald-200 rounded-2xl p-8 max-w-2xl mx-auto shadow-sm">
            <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">
              Order Confirmed — Welcome aboard, {completedOrder.institute_name}!
            </h1>
            <p className="text-sm text-slate-600 mb-6">
              Your payment of{" "}
              <strong>${completedOrder.setup_amount_usd}.00</strong> via{" "}
              {completedOrder.payment_provider} is confirmed and your{" "}
              <strong>${completedOrder.monthly_amount_usd}/mo</strong>{" "}
              subscription is active. Our team has received your automated Order
              Deal Sheet and will launch{" "}
              <code className="bg-slate-100 px-1.5 py-0.5 rounded">
                {completedOrder.desired_subdomain}
              </code>{" "}
              within 24 hours.
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-1.5 mb-6">
              <div>
                <strong>Order Reference:</strong> {completedOrder.order_code}
              </div>
              <div>
                <strong>Product:</strong> {completedOrder.product_name}
              </div>
              <div>
                <strong>Decision Maker:</strong>{" "}
                {completedOrder.decision_maker_name} (
                {completedOrder.decision_maker_email})
              </div>
              <div>
                <strong>Uploaded Files:</strong>{" "}
                {completedOrder.uploaded_files.length > 0
                  ? completedOrder.uploaded_files
                      .map((f) => f.filename)
                      .join(", ")
                  : "None attached"}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/orders"
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg"
              >
                View Order Deal Email in Admin Console
              </Link>
              <button
                onClick={() => setCompletedOrder(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold px-4 py-2.5 rounded-lg"
              >
                Place Another Order
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Form */}
            <form
              onSubmit={handleCheckoutSubmit}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs"
            >
              <div>
                <h1 className="text-xl font-bold text-slate-900">
                  Launch Your School Portal in 24 Hours
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Zero-call setup pilot — enter your school details, upload your
                  logo/student Excel or mock exam PDFs, and activate.
                </p>
              </div>

              {/* Package Switcher */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  1. Select Turnkey Package
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {products.map((prod) => {
                    const active = prod.slug === activeProduct?.slug;
                    return (
                      <button
                        type="button"
                        key={prod.id}
                        onClick={() => setSelectedSlug(prod.slug)}
                        className={`text-left p-3.5 rounded-xl border transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="font-bold text-sm text-slate-900">
                          {prod.name}
                        </div>
                        <div className="text-xs font-semibold text-indigo-700 mt-1">
                          ${prod.setup_price_usd} Setup + ${prod.monthly_price_usd}/mo
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    School / Institute Name *
                  </label>
                  <input
                    required
                    value={instituteName}
                    onChange={(e) => setInstituteName(e.target.value)}
                    placeholder="Oakridge Academy"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Country *
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="UK">UK (GBP / VAT handled)</option>
                    <option value="USA">USA (USD)</option>
                    <option value="Australia">Australia (AUD / GST handled)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    City
                  </label>
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Manchester"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Approx. Student Count *
                  </label>
                  <input
                    type="number"
                    required
                    value={studentCount}
                    onChange={(e) => setStudentCount(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Principal / Admin Name *
                  </label>
                  <input
                    required
                    value={decisionMakerName}
                    onChange={(e) => setDecisionMakerName(e.target.value)}
                    placeholder="Sarah Jenkins"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Admin Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={decisionMakerEmail}
                    onChange={(e) => setDecisionMakerEmail(e.target.value)}
                    placeholder="s.jenkins@oakridge.co.uk"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Desired Custom Subdomain *
                </label>
                <input
                  required
                  value={desiredSubdomain}
                  onChange={(e) => setDesiredSubdomain(e.target.value)}
                  placeholder="portal.oakridge.co.uk"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>

              {/* File Upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Upload School Logo & Student Excel / Mock Exam PDFs
                </label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-4 cursor-pointer hover:border-indigo-400 bg-slate-50/60">
                  <Upload className="h-5 w-5 text-indigo-600 mb-1" />
                  <span className="text-xs font-medium text-slate-700">
                    Click to attach Logo.png, Students_List.xlsx, or Exam PDFs
                  </span>
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) =>
                      setFiles(Array.from(e.target.files || []))
                    }
                  />
                </label>
                {files.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {files.map((f, i) => (
                      <span
                        key={i}
                        className="text-xs bg-indigo-50 text-indigo-800 px-2.5 py-1 rounded-md border border-indigo-200"
                      >
                        {f.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Payment Gateway
                </label>
                <div className="flex gap-3">
                  {["Paddle", "Lemon Squeezy"].map((gw) => (
                    <button
                      type="button"
                      key={gw}
                      onClick={() => setPaymentProvider(gw)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border ${
                        paymentProvider === gw
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-300"
                      }`}
                    >
                      {gw} (Cards / Apple Pay)
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3 rounded-lg">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !activeProduct}
                className="w-full inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm py-3.5 rounded-xl shadow-sm transition"
              >
                <CreditCard className="h-4 w-4" />
                {submitting
                  ? "Processing Checkout..."
                  : `Pay $${activeProduct?.setup_price_usd ?? 299} Setup & Activate $${activeProduct?.monthly_price_usd ?? 99}/mo`}
              </button>
            </form>

            {/* Right Summary Card */}
            <div className="lg:col-span-5 space-y-4">
              {activeProduct && (
                <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-sm">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 mb-2">
                    <Sparkles className="h-3.5 w-3.5" />
                    Included in Your Pilot Package
                  </div>
                  <h2 className="text-xl font-bold">{activeProduct.name}</h2>
                  <p className="text-xs text-slate-300 mt-1 mb-5">
                    {activeProduct.offer_summary}
                  </p>

                  <ul className="space-y-2.5 text-xs text-slate-200 mb-6">
                    {activeProduct.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="border-t border-slate-800 pt-4 flex items-baseline justify-between">
                    <span className="text-xs text-slate-400">Due Today</span>
                    <span className="text-2xl font-bold">
                      ${activeProduct.setup_price_usd}.00
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-slate-400 mt-1">
                    <span>Ongoing Monthly</span>
                    <span>${activeProduct.monthly_price_usd}/month</span>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                <div>
                  <strong>Tax & Payout Compliance:</strong> Paddle / Lemon
                  Squeezy acts as Merchant of Record, automatically handling UK
                  VAT, US sales tax, and Australian GST with direct international
                  card & Apple Pay support.
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
