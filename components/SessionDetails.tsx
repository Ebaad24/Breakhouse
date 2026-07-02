"use client";

import { useMemo, useState } from "react";
import { useSessions, useSessionMetrics } from "../hooks/useSessions";
import {
  calculateExtrasTotal,
  formatCurrency,
  formatDuration,
  buildExtraPriceMap,
} from "../lib/session";
import type { ExtraMenuItem } from "../types/extras";
import type { TableName } from "../types/home";
import type { SessionHistoryEntry } from "../types/session";
import { StatusBadge } from "./StatusBadge";

type SessionDetailsProps = {
  tableName: TableName;
  onClose: () => void;
  onDone: () => void;
};

function BillRow({
  label,
  value,
  prominent,
}: {
  label: string;
  value: string;
  prominent?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-[1.25rem] border px-4 py-3 ${
        prominent
          ? "border-[#d4af37]/30 bg-[#d4af37]/8"
          : "border-white/8 bg-white/[0.04]"
      }`}
    >
      <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">
        {label}
      </span>
      <div className={`font-semibold tracking-tight ${prominent ? "text-2xl text-[#f5f1e8] sm:text-4xl" : "text-lg text-[#e8d9a6] sm:text-2xl"}`}>
        {value}
      </div>
    </div>
  );
}

function ExtraPickerSheet({
  onPick,
  onClose,
  menuItems,
}: {
  menuItems: ExtraMenuItem[];
  onPick: (itemId: string) => void;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
      className="absolute inset-x-0 bottom-0 rounded-t-[1.75rem] border-t border-white/10 bg-[#08110d] px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-4 shadow-[0_-18px_50px_rgba(0,0,0,0.35)]"
        onClick={(event) => event.stopPropagation()}
        role="presentation"
      >
        <div className="mx-auto grid w-full max-w-2xl gap-3">
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="flex h-12 w-full items-center justify-start rounded-2xl border border-white/8 bg-white/[0.04] px-5 text-base font-medium text-[#f5f1e8] transition-all duration-200 active:scale-[0.985] sm:h-14"
              onClick={() => onPick(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SessionDetails({ tableName, onClose, onDone }: SessionDetailsProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showCompletionSheet, setShowCompletionSheet] = useState(false);
  const [showAddItemSheet, setShowAddItemSheet] = useState(false);
  const [completionSession, setCompletionSession] = useState<SessionHistoryEntry | null>(null);
  const {
    finalizeSession,
    freezeSession,
    addExtraItem,
    decrementExtraItem,
    extraMenuItems,
  } = useSessions();
  const sessionMetrics = useSessionMetrics(tableName);
  const extraPriceMap = useMemo(() => buildExtraPriceMap(extraMenuItems), [extraMenuItems]);

  const currentSession = sessionMetrics?.session;
  const gameBill = sessionMetrics?.runningCharge ?? 0;
  const extrasBill = currentSession ? calculateExtrasTotal(currentSession.extras, extraPriceMap) : 0;
  const totalBill = gameBill + extrasBill;

  const handleEndSession = () => {
    const frozenSnapshot = freezeSession(tableName);

    if (!frozenSnapshot) {
      return;
    }

    setCompletionSession(frozenSnapshot);
    setShowConfirm(false);
    setShowAddItemSheet(false);
    setShowCompletionSheet(true);
  };

  const handleDone = () => {
    if (completionSession) {
      finalizeSession(tableName, completionSession);
    }

    setShowConfirm(false);
    setShowCompletionSheet(false);
    setShowAddItemSheet(false);
    setCompletionSession(null);
    onDone();
  };

  const extrasEntries = currentSession
    ? Object.entries(currentSession.extras)
        .map(([itemId, quantity]) => {
          const item = extraMenuItems.find((menuItem) => menuItem.id === itemId);

          if (!item || typeof quantity !== "number" || quantity <= 0) {
            return null;
          }

          return {
            item,
            quantity,
          };
        })
        .filter((entry): entry is { item: ExtraMenuItem; quantity: number } => entry !== null)
    : [];
  const activeExtraMenuItems = extraMenuItems.filter((item) => !item.isDeleted);

  if (showCompletionSheet) {
    if (!completionSession) {
      return null;
    }

    return (
      <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 px-4 pb-3 pt-3 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
        <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-h-[calc(100dvh-3rem)]">
          <div className="border-b border-white/8 px-5 py-4 sm:px-6 sm:py-5">
            <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">
              Session Complete
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#f5f1e8] sm:text-2xl">
              {tableName}
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
            <div className="grid gap-2.5 sm:gap-3.5">
              <BillRow label="Total duration" value={formatDuration(completionSession.totalSeconds)} />
              <BillRow label="Game Bill" value={formatCurrency(completionSession.tableCharges)} />
              <BillRow label="Extras Bill" value={formatCurrency(completionSession.extrasTotal)} />
              <BillRow
                label="Grand total"
                value={formatCurrency(completionSession.grandTotal)}
                prominent
              />
            </div>

            <button
              type="button"
              className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-[#d4af37] px-5 text-sm font-semibold tracking-wide text-[#10110d] shadow-[0_18px_34px_rgba(212,175,55,0.22)] transition-all duration-200 active:scale-[0.985] sm:mt-6 sm:h-14 sm:text-base"
              onClick={handleDone}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!sessionMetrics || !currentSession) {
    return null;
  }

  const extrasSectionHasItems = extrasEntries.length > 0;

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/70 px-4 pb-3 pt-3 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
      <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-h-[calc(100dvh-3rem)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">
              Session Details
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#f5f1e8] sm:text-2xl">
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

        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          <StatusBadge status="occupied" />

          <div className="mt-4 grid gap-2.5 sm:mt-5 sm:gap-3">
            <BillRow label="Timer" value={formatDuration(sessionMetrics.elapsedSeconds)} />
            <BillRow label="Game Bill" value={formatCurrency(gameBill)} />
            <BillRow label="Extras Bill" value={formatCurrency(extrasBill)} />
            <BillRow label="Total Bill" value={formatCurrency(totalBill)} prominent />
          </div>

          <div className="mt-4 rounded-[1.5rem] border border-white/8 bg-white/[0.04] px-4 py-3 sm:mt-5 sm:px-5 sm:py-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">
                Extras
              </span>
            </div>

            {extrasSectionHasItems ? (
              <div className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
                {extrasEntries.map(({ item, quantity }) => {
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 bg-black/18 px-4 py-2.5 sm:py-3"
                    >
                      <span className="text-sm font-medium text-[#f5f1e8]">{item.name}</span>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-lg font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.96] sm:h-11 sm:w-11 sm:text-xl"
                          onClick={() => decrementExtraItem(tableName, item.id)}
                          aria-label={`Decrease ${item.name}`}
                        >
                          −
                        </button>

                        <span className="min-w-7 text-center text-sm font-semibold text-[#e8d9a6] sm:min-w-8 sm:text-base">
                          {quantity}
                        </span>

                        <button
                          type="button"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/65 bg-[#d4af37]/10 text-lg font-semibold text-[#e8d9a6] transition-all duration-200 active:scale-[0.96] sm:h-11 sm:w-11 sm:text-xl"
                          onClick={() => addExtraItem(tableName, item.id)}
                          aria-label={`Increase ${item.name}`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[#d4af37]/70 bg-transparent px-5 text-sm font-semibold tracking-wide text-[#e8d9a6] transition-all duration-200 active:scale-[0.985] sm:h-12"
                  onClick={() => setShowAddItemSheet(true)}
                >
                  Add Item
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-full border border-[#d4af37]/70 bg-transparent px-5 text-sm font-semibold tracking-wide text-[#e8d9a6] transition-all duration-200 active:scale-[0.985] sm:mt-4 sm:h-12"
                onClick={() => setShowAddItemSheet(true)}
              >
                Add Item
              </button>
            )}
          </div>

          <button
            type="button"
            className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#d84b43] px-5 text-sm font-semibold tracking-wide text-white shadow-[0_18px_34px_rgba(216,75,67,0.28)] transition-all duration-200 active:scale-[0.985] sm:mt-6 sm:h-12 sm:text-base"
            onClick={() => setShowConfirm(true)}
          >
            End Session
          </button>
        </div>

        {showConfirm ? (
          <div className="absolute inset-0 flex items-end justify-center rounded-[1.75rem] bg-black/72 px-4 pb-4 pt-4 sm:items-center sm:pb-6 sm:pt-6">
            <div className="w-full rounded-[1.5rem] border border-white/10 bg-[#09120f] px-5 py-4 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-w-md sm:py-5">
              <h3 className="text-lg font-semibold text-[#f5f1e8]">End this session?</h3>
              <p className="mt-2 text-sm leading-6 text-[#aeb4a5]">
                This will freeze the current bill and open the final bill screen.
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

        {showAddItemSheet ? (
          <ExtraPickerSheet
            menuItems={activeExtraMenuItems}
            onPick={(itemName) => {
              addExtraItem(tableName, itemName);
              setShowAddItemSheet(false);
            }}
            onClose={() => setShowAddItemSheet(false)}
          />
        ) : null}
      </div>
    </div>
  );
}
