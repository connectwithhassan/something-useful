"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Bot,
  Check,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { apiFetch } from "@/lib/api";
import type { ConversationDetail, ConversationSummary } from "@/lib/types";

const QUICK_TEST_REPLIES = [
  "Can we import Word/PDF questions directly?",
  "Is student data secure under UK GDPR / FERPA?",
  "How much would this cost for 200 students?",
  "We need a $3,500 custom ERP for 1000 students — can we schedule a call?",
];

export default function InboxPage() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [simReply, setSimReply] = useState("");
  const [sendingSim, setSendingSim] = useState(false);
  const [editedBodies, setEditedBodies] = useState<Record<number, string>>({});

  const loadConversations = useCallback(async () => {
    const list = await apiFetch<ConversationSummary[]>("/api/conversations");
    setConversations(list);
    setSelectedId((prev) => prev ?? (list[0]?.id || null));
  }, []);

  const loadDetail = useCallback(async (id: number) => {
    const d = await apiFetch<ConversationDetail>(`/api/conversations/${id}`);
    setDetail(d);
    const drafts: Record<number, string> = {};
    for (const m of d.messages) {
      if (m.approval_status === "DRAFT_PENDING") {
        drafts[m.id] = m.body;
      }
    }
    setEditedBodies((prev) => ({ ...drafts, ...prev }));
  }, []);

  useEffect(() => {
    loadConversations().catch(() => {});
  }, [loadConversations]);

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId).catch(() => {});
    }
  }, [selectedId, loadDetail]);

  async function handleSimulateReply(textToSend?: string) {
    if (!selectedId) return;
    const text = (textToSend ?? simReply).trim();
    if (!text) return;
    setSendingSim(true);
    try {
      await apiFetch(`/api/conversations/${selectedId}/simulate-reply`, {
        method: "POST",
        body: JSON.stringify({ reply_text: text }),
      });
      if (!textToSend) setSimReply("");
      await Promise.all([loadConversations(), loadDetail(selectedId)]);
    } finally {
      setSendingSim(false);
    }
  }

  async function handleApprove(msgId: number) {
    await apiFetch(`/api/messages/${msgId}/approve`, {
      method: "POST",
      body: JSON.stringify({ edited_body: editedBodies[msgId] }),
    });
    if (selectedId) {
      await Promise.all([loadConversations(), loadDetail(selectedId)]);
    }
  }

  async function handleReject(msgId: number) {
    await apiFetch(`/api/messages/${msgId}/reject`, { method: "POST" });
    if (selectedId) {
      await Promise.all([loadConversations(), loadDetail(selectedId)]);
    }
  }

  return (
    <AdminShell
      title="AI Sales Closer & Supervised Beta Inbox"
      subtitle="Module 4: RAG answers from Knowledge Base, locked pricing, high-ticket Calendly routing, and 1-click Draft approval"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Thread List */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col max-h-[760px]">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 font-bold text-xs uppercase tracking-wider text-slate-600">
            School Threads ({conversations.length})
          </div>
          <div className="divide-y divide-slate-100 overflow-y-auto">
            {conversations.map((conv) => {
              const active = conv.id === selectedId;
              return (
                <button
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  className={`w-full text-left p-4 transition ${
                    active ? "bg-indigo-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-semibold text-sm text-slate-900">
                      {conv.lead.institute_name}
                    </span>
                    <StatusBadge value={conv.product_code} />
                  </div>
                  <div className="text-xs text-slate-500 mb-2">
                    {conv.lead.contact_name} · {conv.lead.country}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge value={conv.status} />
                    {conv.has_pending_draft && (
                      <span className="text-[11px] font-bold text-amber-700">
                        Draft Ready
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Conversation Thread & Simulator */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {detail ? (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="font-bold text-base text-slate-900">
                      {detail.lead.institute_name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {detail.lead.contact_name} ({detail.lead.contact_email}) ·{" "}
                      {detail.lead.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={detail.product_code} />
                    <StatusBadge value={detail.status} />
                  </div>
                </div>

                <div className="space-y-4 mt-4 max-h-[430px] overflow-y-auto pr-1">
                  {detail.messages.map((msg) => {
                    const isInbound = msg.direction === "INBOUND";
                    const isDraft = msg.approval_status === "DRAFT_PENDING";
                    return (
                      <div
                        key={msg.id}
                        className={`rounded-xl border p-4 ${
                          isInbound
                            ? "bg-slate-50 border-slate-200"
                            : isDraft
                            ? "bg-amber-50/60 border-amber-300"
                            : "bg-indigo-50/40 border-indigo-200"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                            {isInbound ? (
                              <>
                                <User className="h-3.5 w-3.5 text-slate-600" />
                                Prospect Reply ({detail.lead.contact_name})
                              </>
                            ) : (
                              <>
                                <Bot className="h-3.5 w-3.5 text-indigo-600" />
                                AI Sales Closer
                              </>
                            )}
                          </div>
                          <StatusBadge value={msg.approval_status} />
                        </div>

                        {isDraft ? (
                          <div className="space-y-3">
                            <textarea
                              rows={8}
                              value={editedBodies[msg.id] ?? msg.body}
                              onChange={(e) =>
                                setEditedBodies({
                                  ...editedBodies,
                                  [msg.id]: e.target.value,
                                })
                              }
                              className="w-full rounded-lg border border-amber-300 bg-white p-3 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex flex-wrap gap-1.5">
                                {msg.kb_sources.map((kb) => (
                                  <span
                                    key={kb.id}
                                    className="text-[11px] bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-700"
                                  >
                                    KB: {kb.title}
                                  </span>
                                ))}
                                {msg.guardrails_checked?.price_locked && (
                                  <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-semibold">
                                    <ShieldCheck className="h-3 w-3" /> Price Locked
                                  </span>
                                )}
                                {msg.guardrails_checked?.high_ticket_calendly_routed && (
                                  <span className="text-[11px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded font-semibold">
                                    6–10 PM PKT Calendly
                                  </span>
                                )}
                              </div>

                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleReject(msg.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-300 bg-white text-rose-700 hover:bg-rose-50 text-xs font-semibold"
                                >
                                  <X className="h-3.5 w-3.5" /> Reject
                                </button>
                                <button
                                  onClick={() => handleApprove(msg.id)}
                                  className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                                >
                                  <Check className="h-3.5 w-3.5" /> Approve & Send
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-700 leading-relaxed">
                              {msg.body}
                            </pre>
                            {msg.kb_sources.length > 0 && (
                              <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex flex-wrap gap-1.5">
                                {msg.kb_sources.map((kb) => (
                                  <span
                                    key={kb.id}
                                    className="text-[11px] bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-600"
                                  >
                                    RAG Source: {kb.title}
                                  </span>
                                ))}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Simulate Client Reply Panel */}
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  Simulate Incoming Principal Reply (Test RAG + Guardrails)
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  {QUICK_TEST_REPLIES.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleSimulateReply(prompt)}
                      disabled={sendingSim}
                      className="text-xs bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 px-2.5 py-1.5 rounded-lg transition text-left"
                    >
                      “{prompt}”
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    value={simReply}
                    onChange={(e) => setSimReply(e.target.value)}
                    placeholder="Type a custom prospect question..."
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    onClick={() => handleSimulateReply()}
                    disabled={sendingSim}
                    className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold px-4 py-2 rounded-lg"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sendingSim ? "Generating..." : "Simulate Reply"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              Select a conversation thread to inspect AI Sales Closer replies.
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
