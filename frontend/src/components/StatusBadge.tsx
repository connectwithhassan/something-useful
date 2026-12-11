import React from "react";

const VARIANT_STYLES: Record<string, string> = {
  EXAM: "bg-indigo-50 text-indigo-700 border-indigo-200",
  SMS: "bg-emerald-50 text-emerald-700 border-emerald-200",
  DRAFT_PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  NEEDS_APPROVAL: "bg-amber-50 text-amber-800 border-amber-200",
  HIGH_TICKET_CALL: "bg-purple-50 text-purple-700 border-purple-200",
  PAID: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  WON: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CLOSED_WON: "bg-emerald-50 text-emerald-700 border-emerald-200",
  APPROVED_SENT: "bg-sky-50 text-sky-700 border-sky-200",
  SENT: "bg-sky-50 text-sky-700 border-sky-200",
  CONTACTED: "bg-sky-50 text-sky-700 border-sky-200",
  QUEUED: "bg-violet-50 text-violet-700 border-violet-200",
  AUDITED: "bg-slate-100 text-slate-700 border-slate-200",
  SCRAPED: "bg-slate-100 text-slate-600 border-slate-200",
  REPLIED: "bg-indigo-50 text-indigo-700 border-indigo-200",
  OPTED_OUT: "bg-rose-50 text-rose-700 border-rose-200",
  REJECTED: "bg-rose-50 text-rose-700 border-rose-200",
};

export function StatusBadge({
  value,
  label,
}: {
  value: string;
  label?: string;
}) {
  const cls =
    VARIANT_STYLES[value] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}
    >
      {label ?? value.replaceAll("_", " ")}
    </span>
  );
}
