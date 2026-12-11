"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Clock,
  Globe,
  Inbox,
  LayoutDashboard,
  MailCheck,
  Rocket,
  SlidersHorizontal,
  Sparkles,
  Users,
  ExternalLink,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { RoutingStatus } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Command Center", icon: LayoutDashboard },
  { href: "/campaigns", label: "Campaign & KB Studio", icon: SlidersHorizontal },
  { href: "/leads", label: "Lead Scraper & Matcher", icon: Users },
  { href: "/inbox", label: "AI Sales Closer", icon: Inbox },
  { href: "/orders", label: "Orders & Deal Emails", icon: MailCheck },
];

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [routing, setRouting] = useState<RoutingStatus | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<RoutingStatus>("/api/router/status")
      .then((data) => {
        if (active) setRouting(data);
      })
      .catch(() => {});
    const id = setInterval(() => {
      apiFetch<RoutingStatus>("/api/router/status")
        .then((data) => {
          if (active) setRouting(data);
        })
        .catch(() => {});
    }, 30000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-slate-950 text-slate-100 flex flex-col border-r border-slate-800">
        <div className="px-5 py-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-500 flex items-center justify-center shadow-sm">
              <Rocket className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight text-white">
                EdTech Sales Engine
              </div>
              <div className="text-[11px] text-slate-400">
                Autonomous B2B Closer
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-5 mt-5 border-t border-slate-800">
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Customer-Facing Portals
            </div>
            <Link
              href="/demo/exam-platform"
              target="_blank"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-900 hover:text-white"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                Exam Platform Demo
              </span>
              <ExternalLink className="h-3 w-3 text-slate-500" />
            </Link>
            <Link
              href="/demo/school-management"
              target="_blank"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-900 hover:text-white"
            >
              <span className="flex items-center gap-2">
                <Globe className="h-3.5 w-3.5 text-emerald-400" />
                School ERP Demo
              </span>
              <ExternalLink className="h-3 w-3 text-slate-500" />
            </Link>
            <Link
              href="/checkout/school-management-system"
              target="_blank"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-300 hover:bg-slate-900 hover:text-white"
            >
              <span className="flex items-center gap-2">
                <MailCheck className="h-3.5 w-3.5 text-amber-400" />
                Public Checkout Portal
              </span>
              <ExternalLink className="h-3 w-3 text-slate-500" />
            </Link>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-400">
          <div className="font-medium text-slate-300 mb-1">
            PKT Working Window
          </div>
          <div>6:00 PM – 10:00 PM PKT (Live)</div>
          <div className="text-slate-500 mt-0.5">
            4:00 AM – 7:00 AM PKT (AU Auto)
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {routing && (
              <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-full px-3.5 py-1.5 text-xs">
                <Clock className="h-3.5 w-3.5 text-indigo-600" />
                <span className="font-semibold text-slate-800">
                  {routing.pkt_time}
                </span>
                <span className="text-slate-300">|</span>
                {routing.active_regions.length > 0 ? (
                  <span className="font-semibold text-emerald-700">
                    Active: {routing.active_regions.join(", ")}
                  </span>
                ) : (
                  <span className="text-slate-500">Idle / Staging</span>
                )}
              </div>
            )}
            {actions}
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
