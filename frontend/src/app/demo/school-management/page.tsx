"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  MessageCircle,
  Users,
} from "lucide-react";

const SAMPLE_FEES = [
  { student: "Amina Tariq", grade: "Year 7", fee: "$450", status: "Paid", reminder: "Receipt Sent" },
  { student: "Liam Carter", grade: "Year 9", fee: "$450", status: "Due in 3d", reminder: "WhatsApp Queued" },
  { student: "Maya Patel", grade: "Year 5", fee: "$420", status: "Paid", reminder: "Receipt Sent" },
];

export default function SchoolManagementDemoPage() {
  const [tab, setTab] = useState<"principal" | "fees" | "parent">("principal");
  const [reminded, setReminded] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Zero-Login Demo Header */}
      <header className="bg-slate-950 text-white px-6 py-3.5 border-b border-slate-800 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-emerald-500 flex items-center justify-center">
              <Building2 className="h-5 w-5 text-slate-950" />
            </div>
            <div>
              <div className="font-bold text-sm">
                School Management System — Instant 30-Sec Demo
              </div>
              <div className="text-[11px] text-slate-400">
                Zero-Login Interactive Preview · 24h Excel Migration Included
              </div>
            </div>
          </div>

          <Link
            href="/checkout/school-management-system"
            className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2 rounded-lg shadow-sm transition"
          >
            Get This For Your School – $299
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setTab("principal")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "principal"
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Users className="h-4 w-4" /> Principal Dashboard
          </button>
          <button
            onClick={() => setTab("fees")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "fees"
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <CreditCard className="h-4 w-4" /> Fee Ledger & WhatsApp Reminders
          </button>
          <button
            onClick={() => setTab("parent")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "parent"
                ? "bg-emerald-600 text-white border-emerald-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <MessageCircle className="h-4 w-4" /> Parent & Student Portal
          </button>
        </div>

        {tab === "principal" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-semibold text-slate-500">Enrolled Students</div>
              <div className="text-3xl font-bold text-slate-900 mt-1">184</div>
              <div className="text-xs text-emerald-700 mt-1">Migrated from Excel in 24h</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-semibold text-slate-500">Today&apos;s Attendance</div>
              <div className="text-3xl font-bold text-slate-900 mt-1">96.2%</div>
              <div className="text-xs text-slate-500 mt-1">Auto-notified absent parents</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="text-xs font-semibold text-slate-500">Term Fee Collection</div>
              <div className="text-3xl font-bold text-emerald-700 mt-1">94.8%</div>
              <div className="text-xs text-slate-500 mt-1">Automated Email & WhatsApp nudges</div>
            </div>
          </div>
        )}

        {tab === "fees" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-3xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-lg">Automated Fee & Reminder Ledger</h2>
                <p className="text-xs text-slate-500">
                  Replace manual Excel follow-ups with 1-click WhatsApp & Email reminders
                </p>
              </div>
              <button
                onClick={() => setReminded(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg"
              >
                Send Due Reminders Now
              </button>
            </div>

            {reminded && (
              <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs px-3.5 py-2.5 rounded-lg flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Queued WhatsApp & Email fee reminder for Liam Carter&apos;s guardian.
              </div>
            )}

            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase">
                  <th className="py-2">Student</th>
                  <th className="py-2">Grade</th>
                  <th className="py-2">Term Fee</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Automation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SAMPLE_FEES.map((row) => (
                  <tr key={row.student}>
                    <td className="py-3 font-semibold">{row.student}</td>
                    <td className="py-3">{row.grade}</td>
                    <td className="py-3">{row.fee}</td>
                    <td className="py-3 font-semibold">{row.status}</td>
                    <td className="py-3 text-slate-600">{row.reminder}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "parent" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-2xl">
            <h2 className="font-bold text-lg mb-2">
              Branded Parent & Student Login (portal.yourschool.co.uk)
            </h2>
            <p className="text-xs text-slate-600 mb-4">
              Parents log in on mobile or desktop to view attendance, report cards, announcements, and pay tuition invoices online — replacing static PDF admission forms.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
              <div><strong>Student:</strong> Amina Tariq · Year 7</div>
              <div><strong>Attendance This Term:</strong> 98% (0 Unexcused)</div>
              <div><strong>Latest Report Card:</strong> Published — Mathematics A, Science A*</div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
