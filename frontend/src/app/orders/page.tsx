"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  KeyRound,
  Mail,
  Rocket,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { API_BASE, apiFetch } from "@/lib/api";
import type { EmailLogItem, OrderItem } from "@/lib/types";

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [emails, setEmails] = useState<EmailLogItem[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [provisioning, setProvisioning] = useState(false);

  const loadOrders = useCallback(async () => {
    const [o, e] = await Promise.all([
      apiFetch<OrderItem[]>("/api/orders"),
      apiFetch<EmailLogItem[]>("/api/emails"),
    ]);
    setOrders(o);
    setEmails(e);
    setSelectedOrderId((prev) => prev ?? (o[0]?.id || null));
  }, []);

  useEffect(() => {
    loadOrders().catch(() => {});
  }, [loadOrders]);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) || orders[0];
  const selectedEmail = emails.find((e) => e.order_id === selectedOrder?.id);

  async function handleProvision(orderId: number) {
    setProvisioning(true);
    try {
      await apiFetch(`/api/orders/${orderId}/provision`, { method: "POST" });
      await loadOrders();
    } finally {
      setProvisioning(false);
    }
  }

  return (
    <AdminShell
      title="Confirmed Orders & Automated Deal Emails"
      subtitle="Module 5: Paddle / Lemon Squeezy payments trigger instant [NEW ORDER CONFIRMED] emails and 1-Click Workspace Provisioning"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Orders List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Paid School Orders ({orders.length})
          </div>
          {orders.map((order) => {
            const active = order.id === selectedOrder?.id;
            return (
              <div
                key={order.id}
                onClick={() => setSelectedOrderId(order.id)}
                className={`cursor-pointer rounded-xl border p-4 transition ${
                  active
                    ? "bg-indigo-50/60 border-indigo-300 shadow-xs"
                    : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      {order.institute_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      {order.city ? `${order.city}, ` : ""}
                      {order.country} · {order.product_name}
                    </div>
                  </div>
                  <StatusBadge value={order.payment_status} />
                </div>

                <div className="flex items-center justify-between text-xs mt-3 pt-2.5 border-t border-slate-200/70">
                  <span className="font-semibold text-emerald-700">
                    ${order.setup_amount_usd} Setup + ${order.monthly_amount_usd}/mo
                  </span>
                  <span className="text-slate-500">
                    {order.provisioned ? "Provisioned Live" : "Awaiting Provisioning"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Order + Email Preview */}
        <div className="lg:col-span-7 space-y-5">
          {selectedOrder && (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                  <div>
                    <div className="text-xs font-mono text-slate-400">
                      {selectedOrder.order_code}
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {selectedOrder.institute_name}
                    </h2>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Decision Maker: {selectedOrder.decision_maker_name} (
                      {selectedOrder.decision_maker_email})
                    </div>
                  </div>

                  {!selectedOrder.provisioned ? (
                    <button
                      onClick={() => handleProvision(selectedOrder.id)}
                      disabled={provisioning}
                      className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold px-4 py-2.5 rounded-lg shadow-xs"
                    >
                      <Rocket className="h-4 w-4" />
                      {provisioning
                        ? "Provisioning..."
                        : "1-Click Provision Workspace"}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-lg text-xs font-bold">
                      <CheckCircle2 className="h-4 w-4" /> Workspace Provisioned
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs mb-4">
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                    <div className="text-slate-500">Desired Subdomain</div>
                    <div className="font-mono font-semibold text-slate-900 mt-0.5">
                      {selectedOrder.desired_subdomain}
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                    <div className="text-slate-500">Student Count</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      ~{selectedOrder.student_count} Students
                    </div>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                    <div className="text-slate-500">Payment Provider</div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {selectedOrder.payment_provider} ({selectedOrder.subscription_status})
                    </div>
                  </div>
                </div>

                {/* Uploaded Files */}
                <div className="mb-4">
                  <div className="text-xs font-semibold text-slate-600 mb-1.5">
                    Onboarding Files Uploaded
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedOrder.uploaded_files.length > 0 ? (
                      selectedOrder.uploaded_files.map((f, i) => (
                        <a
                          key={i}
                          href={f.url ? `${API_BASE}${f.url}` : "#"}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800"
                        >
                          <FileText className="h-3.5 w-3.5 text-indigo-600" />
                          {f.filename}
                          {f.url && <ExternalLink className="h-3 w-3" />}
                        </a>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">
                        No files attached
                      </span>
                    )}
                  </div>
                </div>

                {/* Provisioned Tenant Box */}
                {selectedOrder.provisioned && selectedOrder.provisioned_credentials && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs">
                    <div className="flex items-center gap-2 font-bold text-emerald-900 mb-2">
                      <KeyRound className="h-4 w-4" />
                      Live Tenant Credentials Generated
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-emerald-900">
                      <div>
                        Portal URL:{" "}
                        <code className="font-semibold">
                          {selectedOrder.provisioned_url}
                        </code>
                      </div>
                      <div>
                        Tenant ID:{" "}
                        <code className="font-semibold">
                          {selectedOrder.provisioned_credentials.tenant_id}
                        </code>
                      </div>
                      <div>
                        Admin Email:{" "}
                        <code className="font-semibold">
                          {selectedOrder.provisioned_credentials.admin_email}
                        </code>
                      </div>
                      <div>
                        Temp Password:{" "}
                        <code className="font-semibold">
                          {selectedOrder.provisioned_credentials.temporary_password}
                        </code>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Exact Order Deal Email Preview */}
              {selectedEmail && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Mail className="h-4 w-4 text-emerald-400" />
                      Automated Order Deal Email ({selectedEmail.provider} ·{" "}
                      {selectedEmail.status})
                    </div>
                    <span className="text-[11px] text-slate-300">
                      To: {selectedEmail.to_email}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="text-sm font-bold text-slate-900 pb-3 mb-3 border-b border-slate-200">
                      Subject: {selectedEmail.subject}
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-lg p-4">
                      {selectedEmail.body_text}
                    </pre>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
