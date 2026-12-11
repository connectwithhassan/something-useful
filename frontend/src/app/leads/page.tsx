"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Filter,
  MessageSquare,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import type { Lead } from "@/lib/types";

export default function LeadsPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [countryFilter, setCountryFilter] = useState<string>("ALL");
  const [fitFilter, setFitFilter] = useState<string>("ALL");
  const [scraping, setScraping] = useState(false);
  const [scrapeInfo, setScrapeInfo] = useState<string>("");
  const [scrapeCountries, setScrapeCountries] = useState<string[]>([
    "UK",
    "USA",
    "Australia",
  ]);
  const [scrapeLimit, setScrapeLimit] = useState<number>(6);

  const loadLeads = useCallback(async () => {
    const res = await apiFetch<Lead[]>("/api/leads");
    setLeads(res);
  }, []);

  useEffect(() => {
    loadLeads().catch(() => {});
  }, [loadLeads]);

  async function handleScrape() {
    setScraping(true);
    setScrapeInfo("");
    try {
      const res = await apiFetch<{
        added_count: number;
        filtered_government_count: number;
      }>("/api/leads/scrape", {
        method: "POST",
        body: JSON.stringify({
          countries: scrapeCountries,
          audiences: [
            "Private Schools",
            "Tuition Centers",
            "Test-Prep Academies",
          ],
          limit: scrapeLimit,
          auto_audit: true,
        }),
      });
      setScrapeInfo(
        `Scraped & audited ${res.added_count} qualified private institute(s). Filtered out ${res.filtered_government_count} government/state school(s).`
      );
      await loadLeads();
    } finally {
      setScraping(false);
    }
  }

  async function handleQueueLead(id: number) {
    await apiFetch(`/api/leads/${id}/queue`, { method: "POST" });
    await loadLeads();
  }

  async function handleQueueAllAudited() {
    const res = await apiFetch<{ queued_count: number }>(
      "/api/leads/queue-all-audited",
      { method: "POST" }
    );
    setScrapeInfo(`Queued ${res.queued_count} audited lead(s) into PKT slots.`);
    await loadLeads();
  }

  async function handleOpenConversation(id: number) {
    const res = await apiFetch<{ conversation_id: number }>(
      `/api/leads/${id}/start-conversation`,
      { method: "POST" }
    );
    router.push(`/inbox?conv=${res.conversation_id}`);
  }

  const filtered = leads.filter((l) => {
    if (countryFilter !== "ALL" && l.country !== countryFilter) return false;
    if (fitFilter !== "ALL" && l.product_fit !== fitFilter) return false;
    return true;
  });

  return (
    <AdminShell
      title="Lead Scraper & AI Product-Matcher"
      subtitle="Module 3: Excludes government/state schools, audits websites, and assigns Smart Exam Platform (EXAM) vs School Management (SMS)"
      actions={
        <button
          onClick={handleQueueAllAudited}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded-lg"
        >
          <Send className="h-3.5 w-3.5" />
          Queue All Audited
        </button>
      }
    >
      {/* Scrape Launcher */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <div className="text-xs font-semibold text-slate-500 mb-1.5">
              Target Countries (Outscraper + Firecrawl)
            </div>
            <div className="flex gap-2">
              {["UK", "USA", "Australia"].map((c) => {
                const active = scrapeCountries.includes(c);
                return (
                  <button
                    key={c}
                    onClick={() => {
                      if (active && scrapeCountries.length === 1) return;
                      setScrapeCountries(
                        active
                          ? scrapeCountries.filter((x) => x !== c)
                          : [...scrapeCountries, c]
                      );
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                      active
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-slate-50 text-slate-600 border-slate-200"
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-500 mb-1.5">
              Batch Size
            </div>
            <select
              value={scrapeLimit}
              onChange={(e) => setScrapeLimit(Number(e.target.value))}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium"
            >
              <option value={4}>4 Institutes</option>
              <option value={6}>6 Institutes</option>
              <option value={10}>10 Institutes</option>
            </select>
          </div>
        </div>

        <button
          onClick={handleScrape}
          disabled={scraping}
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2.5 rounded-lg shadow-xs"
        >
          <Search className="h-4 w-4" />
          {scraping ? "Scraping & Auditing..." : "Scrape & AI-Match New Leads"}
        </button>
      </div>

      {scrapeInfo && (
        <div className="mb-5 bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{scrapeInfo}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Filter className="h-3.5 w-3.5" /> Filter:
        </div>
        <select
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Countries</option>
          <option value="UK">UK</option>
          <option value="USA">USA</option>
          <option value="Australia">Australia</option>
        </select>
        <select
          value={fitFilter}
          onChange={(e) => setFitFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Product Fits</option>
          <option value="EXAM">EXAM (Smart Exam Platform)</option>
          <option value="SMS">SMS (School Management System)</option>
        </select>
        <span className="text-xs text-slate-500 ml-auto">
          Showing {filtered.length} of {leads.length} leads
        </span>
      </div>

      {/* Leads Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Institute & Decision Maker</th>
                <th className="py-3 px-4">Region / PKT Slot</th>
                <th className="py-3 px-4">AI Product Fit & Audit Finding</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 align-top">
                    <div className="font-semibold text-slate-900">
                      {lead.institute_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {lead.institute_type} · {lead.city}
                    </div>
                    <div className="text-xs text-indigo-600 mt-1">
                      {lead.contact_name} ({lead.contact_role}) —{" "}
                      {lead.contact_email}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 align-top">
                    <div className="text-xs font-semibold text-slate-800">
                      {lead.country}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Slot: {lead.region_slot}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 align-top max-w-md">
                    <div className="flex items-center gap-2 mb-1">
                      {lead.product_fit ? (
                        <StatusBadge
                          value={lead.product_fit}
                          label={
                            lead.product_fit === "EXAM"
                              ? "EXAM ($199+$59/mo)"
                              : "SMS ($299+$99/mo)"
                          }
                        />
                      ) : (
                        <span className="text-xs text-slate-400">Pending</span>
                      )}
                      {lead.confidence_score && (
                        <span className="text-[11px] text-slate-500">
                          {Math.round(lead.confidence_score * 100)}% fit
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-snug">
                      {lead.detected_pain_point || "Not audited yet"}
                    </p>
                  </td>

                  <td className="py-3.5 px-4 align-top">
                    <StatusBadge value={lead.status} />
                  </td>

                  <td className="py-3.5 px-4 align-top text-right">
                    <div className="inline-flex items-center gap-2">
                      {lead.status === "AUDITED" && (
                        <button
                          onClick={() => handleQueueLead(lead.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Queue PKT
                        </button>
                      )}
                      <button
                        onClick={() => handleOpenConversation(lead.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold"
                      >
                        <MessageSquare className="h-3.5 w-3.5" /> Thread
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
