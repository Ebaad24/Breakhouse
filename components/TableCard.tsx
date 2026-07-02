"use client";

import { useMemo } from "react";
import { useSessions, useSessionMetrics } from "../hooks/useSessions";
import { calculateExtrasTotal, formatCurrency, formatDuration, buildExtraPriceMap } from "../lib/session";
import type { TableName } from "../types/home";
import { StatusBadge } from "./StatusBadge";

type TableCardProps = {
  name: TableName;
  onStartSession: (tableName: TableName) => void;
  onOpenDetails: (tableName: TableName) => void;
};

export function TableCard({ name, onStartSession, onOpenDetails }: TableCardProps) {
  const { extraMenuItems } = useSessions();
  const sessionMetrics = useSessionMetrics(name);
  const extraPriceMap = useMemo(() => buildExtraPriceMap(extraMenuItems), [extraMenuItems]);
  const occupied = Boolean(sessionMetrics);

  if (occupied && sessionMetrics) {
    const { elapsedSeconds, runningCharge, session } = sessionMetrics;
    const extrasBill = calculateExtrasTotal(session.extras, extraPriceMap);
    const runningBill = runningCharge + extrasBill;

    return (
      <button
        type="button"
        className="rounded-[1.5rem] border border-white/8 bg-white/[0.05] px-5 pb-7 pt-5 text-left shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm transition-all duration-200 sm:min-h-[220px] sm:px-6 sm:pb-7 sm:pt-[22px]"
        aria-label={`Tap for details on ${name}`}
        onClick={() => onOpenDetails(name)}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-[#f5f1e8] sm:text-2xl">
              {name}
            </h2>
          </div>
        </div>

        <div className="mt-4">
          <StatusBadge status="occupied" />
        </div>

        <div className="mt-4 grid gap-3 rounded-2xl border border-white/6 bg-black/18 px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
              Timer
            </span>
            <span className="text-lg font-semibold tracking-[0.12em] text-[#f5f1e8]">
              {formatDuration(elapsedSeconds)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
              Bill
            </span>
            <span className="text-lg font-semibold tracking-tight text-[#e8d9a6]">
              {formatCurrency(runningBill)}
            </span>
          </div>
        </div>

        <p className="mt-4 px-1 text-xs font-medium tracking-[0.16em] text-[#8f9688] uppercase">
          Tap for details
        </p>
      </button>
    );
  }

  return (
    <article className="rounded-[1.5rem] border border-white/8 bg-white/[0.05] px-5 pb-7 pt-5 shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm transition-all duration-200 sm:min-h-[220px] sm:px-6 sm:pb-7 sm:pt-[22px]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#f5f1e8] sm:text-2xl">
            {name}
          </h2>
        </div>
      </div>

      <div className="mt-4">
        <StatusBadge status="available" />
      </div>

      <button
        type="button"
        className="mx-auto mt-7 inline-flex h-12 w-[calc(100%-1.5rem)] items-center justify-center rounded-full bg-[#d4af37] px-4 py-3.5 text-sm font-semibold tracking-wide text-[#10110d] shadow-[0_14px_30px_rgba(212,175,55,0.22)] transition-all duration-200 active:scale-[0.985]"
        onClick={() => onStartSession(name)}
      >
        Start Session
      </button>
    </article>
  );
}