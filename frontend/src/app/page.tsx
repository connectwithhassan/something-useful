"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Clock,
  DollarSign,
  Globe,
  Inbox,
  Play,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import type { DashboardOverview } from "@/lib/types";

const PKT_PRESETS = [
  { label: "Live Real Clock", value: null },
  { label: "6:30 PM PKT (UK Active)", value: 18.5 },
  { label: "7:30 PM PKT (UK + US East)", value: 19.5 },
  { label: "9:30 PM PKT (US West)", value: 21.5 },
  { label: "5:30 AM PKT (AU Auto-Queue)", value: 5.5 },
];

export default function CommandCenterPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [simHour, setSimHour] = useState<number | null>(null);
  const [tickMessage, setTickMessage] = useState<string>("");
  const [dispatching, setDispatching] = useState(false);

  const loadOverview = useCallback(async (hour: number | null) => {
    const qs = hour !== null ? `?simulated_pkt_hour=${hour}` : "";
    const res = await apiFetch<DashboardOverview>(`/api/dashboard/overview${qs}`);
    setData(res);
  }, []);

  useEffect(() => {
    loadOverview(simHour).catch(() => {});
  }, [simHour, loadOverview]);

  async function handleDispatchTick() {
    setDispatching(true);
    setTickMessage("");
    try {
      const res = await apiFetch<{
        dispatched_count: number;
        message: string;
      }>("/api/router/tick", {
        method: "POST",
        body: JSON.stringify({ simulated_pkt_hour: simHour }),
      });
      setTickMessage(res.message);
      await loadOverview(simHour);
    } catch (err) {
      setTickMessage(err instanceof Error ? err.message : "Dispatch failed");
    } finally {
      setDispatching(false);
    }
  }

  return (
    <AdminShell
      title="Command Center & PKT Geo-Router"
      subtitle="Synchronize 6:00 PM – 10:00 PM PKT outreach with live UK, USA, and Australia school admin hours"
      actions={
        <button
          onClick={handleDispatchTick}
          disabled={dispatching}
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm transition"
        >
          <Play className="h-4 w-4" />
          {dispatching ? "Dispatching..." : "Run PKT Scheduler Tick"}
        </button>
      }
    >
      {/* Simulator Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-2.5">
          <Clock className="h-5 w-5 text-indigo-600" />
          <div>
            <div className="text-sm font-semibold text-slate-900">
              PKT Timezone Simulator
            </div>
            <div className="text-xs text-slate-500">
              Test how the scheduler routes UK, US East/Central, US West, and Australia slots
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {PKT_PRESETS.map((preset) => {
            const active = simHour === preset.value;
            return (
              <button
                key={preset.label}
                onClick={() => setSimHour(preset.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  active
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {tickMessage && (
        <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-sm flex items-center justify-between">
          <span>{tickMessage}</span>
          <button
            onClick={() => setTickMessage("")}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Grid */}
      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Qualified Private Leads</span>
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {data.kpis.total_leads}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {data.kpis.audited_leads} audited by AI Matcher
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>PKT Outreach Queue</span>
                <Send className="h-4 w-4 text-sky-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {data.kpis.queued_pending} staged
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {data.kpis.sent_outreach} dispatched via Smartlead/Sandbox
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>AI Closer Inbox</span>
                <Inbox className="h-4 w-4 text-amber-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-2">
                {data.kpis.pending_drafts} drafts pending
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Mode: {data.active_campaign?.reply_mode || "DRAFT"} (Supervised Beta)
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Confirmed Orders & MRR</span>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-2">
                ${data.kpis.setup_revenue_usd} + ${data.kpis.mrr_usd}/mo
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {data.kpis.paid_orders} paid school(s) via Paddle
              </div>
            </div>
          </div>

          {/* 4 Geo-Routing Cards */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe className="h-4 w-4 text-indigo-600" />
                Live Geo-Routing Windows ({data.routing.pkt_time})
              </h2>
              <StatusBadge
                value={data.routing.routing_state}
                label={data.routing.routing_state.replaceAll("_", " ")}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.routing.regions.map((region) => {
                const counts = data.queue_by_region[region.region_code] || {
                  pending: 0,
                  sent: 0,
                };
                return (
                  <div
                    key={region.region_code}
                    className={`rounded-xl border p-5 transition ${
                      region.is_active
                        ? "bg-emerald-50/60 border-emerald-300 shadow-sm"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            {region.label}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          PKT Slot: <strong className="text-slate-700">{region.pkt_window}</strong>
                        </div>
                        <div className="text-xs text-slate-500">
                          Target Local: {region.target_local_window}
                        </div>
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          region.is_active
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {region.is_active ? "ACTIVE NOW" : "STAGED"}
                      </span>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs">
                      <span className="text-slate-600">
                        Local Clock: <strong>{region.local_time}</strong>
                      </span>
                      <span className="font-medium text-slate-700">
                        {counts.pending} queued · {counts.sent} sent
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Split: Australia Overnight Digest & Quick Workflow Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center gap-2 font-bold text-slate-900 text-sm mb-2">
                <Activity className="h-4 w-4 text-indigo-600" />
                Australia Auto-Queue Overnight Digest
              </div>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {data.australia_overnight_digest.note}
              </p>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <div className="text-lg font-bold text-slate-900">
                    {data.australia_overnight_digest.total_au_leads}
                  </div>
                  <div className="text-[11px] text-slate-500">AU Leads</div>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <div className="text-lg font-bold text-violet-700">
                    {data.australia_overnight_digest.au_queued_for_4am_pkt}
                  </div>
                  <div className="text-[11px] text-slate-500">Ready 4–7 AM PKT</div>
                </div>
                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                  <div className="text-lg font-bold text-emerald-700">
                    {data.australia_overnight_digest.au_dispatched_overnight}
                  </div>
                  <div className="text-[11px] text-slate-500">Sent Overnight</div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 font-bold text-slate-900 text-sm mb-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  5-Module Autonomous Pipeline Shortcuts
                </div>
                <p className="text-xs text-slate-600 mb-4">
                  Jump directly to any module to scrape private institutes, review Draft Mode replies, or preview confirmed Paddle order emails.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/leads"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800"
                >
                  Scrape & Match Leads
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/inbox"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800"
                >
                  Approve AI Drafts
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/orders"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800"
                >
                  Inspect Order Emails
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/campaigns"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800"
                >
                  Edit Niche & RAG Docs
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </AdminShell>
  );
}
