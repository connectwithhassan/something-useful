"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  FileUp,
  GraduationCap,
} from "lucide-react";

const SAMPLE_QUESTIONS = [
  {
    id: 1,
    question: "11+ Verbal Reasoning: Which word is closest in meaning to 'RESILIENT'?",
    options: ["Fragile", "Adaptable", "Temporary", "Hesitant"],
    answer: 1,
  },
  {
    id: 2,
    question: "GCSE Mathematics: If 3x + 7 = 22, what is the value of 2x - 1?",
    options: ["7", "9", "11", "13"],
    answer: 1,
  },
];

export default function ExamPlatformDemoPage() {
  const [tab, setTab] = useState<"student" | "teacher" | "analytics">("student");
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const score = SAMPLE_QUESTIONS.reduce((acc, q) => {
    return acc + (selectedAnswers[q.id] === q.answer ? 1 : 0);
  }, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Zero-Login Demo Header */}
      <header className="bg-slate-950 text-white px-6 py-3.5 border-b border-slate-800 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-indigo-500 flex items-center justify-center">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm">
                Smart Exam Platform — Instant 30-Sec Demo
              </div>
              <div className="text-[11px] text-slate-400">
                Zero-Login Interactive Preview · White-Label Ready
              </div>
            </div>
          </div>

          <Link
            href="/checkout/smart-exam-platform"
            className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm px-4 py-2 rounded-lg shadow-sm transition"
          >
            Get This For Your School – $199
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Role Switcher */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setTab("student")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "student"
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <Clock className="h-4 w-4" /> Student Live Mock Exam
          </button>
          <button
            onClick={() => setTab("teacher")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "teacher"
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <FileUp className="h-4 w-4" /> Word / PDF Question Importer
          </button>
          <button
            onClick={() => setTab("analytics")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "analytics"
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
            }`}
          >
            <BarChart3 className="h-4 w-4" /> Instant Scorecards & Parent PDF
          </button>
        </div>

        {tab === "student" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-3xl">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
              <div>
                <h2 className="font-bold text-lg">
                  Sample 11+ & GCSE Timed Mock Assessment
                </h2>
                <p className="text-xs text-slate-500">
                  Interactive student view — click options below and grade instantly
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                Timer: 29:45 remaining
              </span>
            </div>

            <div className="space-y-6">
              {SAMPLE_QUESTIONS.map((q) => (
                <div key={q.id} className="space-y-2.5">
                  <div className="font-semibold text-sm text-slate-900">
                    {q.question}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, idx) => {
                      const picked = selectedAnswers[q.id] === idx;
                      return (
                        <button
                          key={opt}
                          onClick={() =>
                            setSelectedAnswers({ ...selectedAnswers, [q.id]: idx })
                          }
                          className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition ${
                            picked
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between">
              {submitted ? (
                <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                  Auto-Graded Score: {score} / {SAMPLE_QUESTIONS.length} (Instant Parent Report Ready)
                </div>
              ) : (
                <span className="text-xs text-slate-500">
                  Select answers above to preview auto-grading
                </span>
              )}
              <button
                onClick={() => setSubmitted(true)}
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-lg"
              >
                Submit Mock Test
              </button>
            </div>
          </div>
        )}

        {tab === "teacher" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-3xl">
            <h2 className="font-bold text-lg mb-2 flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-indigo-600" />
              1-Click Word (.docx) & PDF Exam Importer
            </h2>
            <p className="text-xs text-slate-600 mb-5">
              Included in the $199 setup: send us your first 5 PDF mock papers and our team uploads & formats your entire question bank for day-1 launch.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="font-bold text-slate-900 mb-1">1. Upload PDF / Word</div>
                <div className="text-slate-600">Drop existing 11+, GCSE, SAT, or ACT exam sheets.</div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="font-bold text-slate-900 mb-1">2. Auto-Tag Topics</div>
                <div className="text-slate-600">Questions tagged by difficulty, subject & answer key.</div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="font-bold text-slate-900 mb-1">3. Publish to Cohort</div>
                <div className="text-slate-600">Students take timed mocks on your branded subdomain.</div>
              </div>
            </div>
          </div>
        )}

        {tab === "analytics" && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-3xl">
            <h2 className="font-bold text-lg mb-4">
              Cohort Mastery & Parent Progress Report
            </h2>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="bg-indigo-50 rounded-xl p-4">
                <div className="text-xs text-indigo-700 font-semibold">Cohort Avg</div>
                <div className="text-2xl font-bold text-indigo-950">84.6%</div>
              </div>
              <div className="bg-emerald-50 rounded-xl p-4">
                <div className="text-xs text-emerald-700 font-semibold">Mocks Graded</div>
                <div className="text-2xl font-bold text-emerald-950">1,240</div>
              </div>
              <div className="bg-amber-50 rounded-xl p-4">
                <div className="text-xs text-amber-700 font-semibold">Hours Saved</div>
                <div className="text-2xl font-bold text-amber-950">62 hrs/mo</div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
