"use client";

import { useState } from "react";
import { useSessions, useSessionMetrics } from "../hooks/useSessions";
import { calculateElapsedSeconds, calculateRunningCharge, formatCurrency, formatDuration } from "../lib/session";
import type { TableName } from "../types/home";
import type { SessionHistoryEntry } from "../types/session";
import { StatusBadge } from "./StatusBadge";

type SessionDetailsProps = {
  tableName: TableName;
  onClose: () => void;
  onDone: () => void;
};

export function SessionDetails({ tableName, onClose, onDone }: SessionDetailsProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showCompletionSheet, setShowCompletionSheet] = useState(false);
  const [completionSession, setCompletionSession] = useState<SessionHistoryEntry | null>(null);
  const { finalizeSession } = useSessions();
  const sessionMetrics = useSessionMetrics(tableName);

  const handleEndSession = () => {
    if (!sessionMetrics) {
      return;
    }

    const endedAt = Date.now();
    const frozenSnapshot: SessionHistoryEntry = {
      tableName,
      startedAt: sessionMetrics.session.startedAt,
      ratePerMinute: sessionMetrics.session.ratePerMinute,
      endedAt,
      totalSeconds: calculateElapsedSeconds(sessionMetrics.session.startedAt, endedAt),
      tableCharges: calculateRunningCharge(sessionMetrics.session.startedAt, sessionMetrics.session.ratePerMinute, endedAt),
      foodTotal: 0,
      grandTotal: calculateRunningCharge(sessionMetrics.session.startedAt, sessionMetrics.session.ratePerMinute, endedAt),
    };

    setCompletionSession(frozenSnapshot);
    setShowConfirm(false);
    setShowCompletionSheet(true);
  };

  const handleDone = () => {
    if (completionSession) {
      finalizeSession(tableName, completionSession);
    }
    setShowConfirm(false);
    setShowCompletionSheet(false);
    setCompletionSession(null);
    onDone();
  };

  if (showCompletionSheet) {
    if (!completionSession) {
      return null;
    }

    return (
      <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 px-4 pb-4 pt-4 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
        <div className="relative w-full max-w-2xl rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
          <div className="border-b border-white/8 px-5 py-5 sm:px-6">
            <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">
              Session Complete
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#f5f1e8]">
              {tableName}
            </h2>
          </div>

          <div className="px-5 py-5 sm:px-6">
            <div className="grid gap-4 rounded-[1.5rem] border border-white/8 bg-white/[0.04] px-4 py-5 sm:px-5">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
                  Total duration
                </span>
                <span className="text-lg font-semibold tracking-[0.12em] text-[#f5f1e8]">
                  {formatDuration(completionSession.totalSeconds)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
                  Food total
                </span>
                <span className="text-lg font-semibold tracking-tight text-[#e8d9a6]">
                  {formatCurrency(completionSession.foodTotal)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
                  Table charges
                </span>
                <span className="text-lg font-semibold tracking-tight text-[#e8d9a6]">
                  {formatCurrency(completionSession.tableCharges)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-white/8 pt-4">
                <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
                  Grand total
                </span>
                <span className="text-2xl font-semibold tracking-tight text-[#f5f1e8]">
                  {formatCurrency(completionSession.grandTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="mt-6 inline-flex h-14 w-full items-center justify-center rounded-full bg-[#d4af37] px-5 text-base font-semibold tracking-wide text-[#10110d] shadow-[0_18px_34px_rgba(212,175,55,0.22)] transition-all duration-200 active:scale-[0.985]"
              onClick={handleDone}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!sessionMetrics) {
    return null;
  }

  const { elapsedSeconds, runningCharge } = sessionMetrics;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 px-4 pb-4 pt-4 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
      <div className="relative w-full max-w-2xl rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-5 sm:px-6">
          <div>
            <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">
              Session Details
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#f5f1e8]">
              {tableName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#f5f1e8] transition-all duration-200 active:scale-[0.98]"
            aria-label="Close session details"
          >
            <span className="text-2xl leading-none">×</span>
          </button>
        </div>

        <div className="px-5 py-5 sm:px-6">
          <StatusBadge status="occupied" />

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.04] px-4 py-5 sm:px-5">
              <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
                Timer
              </span>
              <div className="mt-3 text-3xl font-semibold tracking-[0.12em] text-[#f5f1e8]">
                {formatDuration(elapsedSeconds)}
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.04] px-4 py-5 sm:px-5">
              <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
                Current bill
              </span>
              <div className="mt-3 text-3xl font-semibold tracking-tight text-[#e8d9a6]">
                {formatCurrency(runningCharge)}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full border border-[#d4af37]/70 bg-transparent px-5 text-sm font-semibold tracking-wide text-[#e8d9a6] transition-all duration-200 active:scale-[0.985]"
            onClick={() => {}}
          >
            + Add Item
          </button>

          <button
            type="button"
            className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-full bg-[#d84b43] px-5 text-base font-semibold tracking-wide text-white shadow-[0_18px_34px_rgba(216,75,67,0.28)] transition-all duration-200 active:scale-[0.985]"
            onClick={() => setShowConfirm(true)}
          >
            End Session
          </button>
        </div>

        {showConfirm ? (
          <div className="absolute inset-0 flex items-end justify-center rounded-[1.75rem] bg-black/72 px-4 pb-4 pt-4 sm:items-center sm:pb-6 sm:pt-6">
            <div className="w-full rounded-[1.5rem] border border-white/10 bg-[#09120f] px-5 py-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-w-md">
              <h3 className="text-lg font-semibold text-[#f5f1e8]">End this session?</h3>
              <p className="mt-2 text-sm leading-6 text-[#aeb4a5]">
                This will stop the live timer and move the table back to Available.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                  onClick={() => setShowConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[#d84b43] px-4 text-sm font-semibold text-white transition-all duration-200 active:scale-[0.985]"
                  onClick={handleEndSession}
                >
                  End Session
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}