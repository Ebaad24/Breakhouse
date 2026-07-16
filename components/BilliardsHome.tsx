"use client";

import { BottomNav } from "./BottomNav";
import { DashboardView } from "./DashboardView";
import { Header } from "./Header";
import { LogCard } from "./LogCard";
import { SessionDetails } from "./SessionDetails";
import { TableCard } from "./TableCard";
import { tables } from "../data/tables";
import { useSessions } from "../hooks/useSessions";
import {
  calculateElapsedSeconds,
  calculateRunningCharge,
  formatCurrency,
  formatDuration,
} from "../lib/session";
import type { NavigationItem, TableName } from "../types/home";
import type {
  CompletedExtraItem,
  PaymentStatus,
  SessionHistoryEntry,
  TableExtras,
} from "../types/session";
import { useMemo, useState } from "react";

function HomeView({ onSelectTable }: { onSelectTable: (table: TableName) => void }) {
  const { startSession } = useSessions();

  return (
    <section className="mt-4 grid gap-6 sm:mt-5 sm:grid-cols-2 sm:gap-6 lg:gap-6">
      {tables.map((table) => (
        <TableCard
          key={table}
          name={table}
          onStartSession={startSession}
          onOpenDetails={onSelectTable}
        />
      ))}
    </section>
  );
}

function formatLogDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

type LogPaymentFilter = "All" | PaymentStatus;

const logPaymentFilters: LogPaymentFilter[] = ["All", "Paid", "Pending"];
const paymentStatusOptions: PaymentStatus[] = ["Paid", "Pending"];

function getSessionPaymentStatus(entry: SessionHistoryEntry): PaymentStatus {
  return entry.paymentStatus ?? "Paid";
}

function getGameUnitLabel(tableName: TableName) {
  if (tableName.toLowerCase().includes("pool")) {
    return "Game";
  }

  if (tableName.toLowerCase().includes("snooker")) {
    return "Frame";
  }

  return "Game / Frame";
}

function getGamesSectionLabel(gameUnitLabel: string) {
  if (gameUnitLabel === "Game") {
    return "Games";
  }

  if (gameUnitLabel === "Frame") {
    return "Frames";
  }

  return "Games / Frames";
}

type EditableExtra = {
  key: string;
  name: string;
  price: number;
  quantity: string;
};

function formatDateTimeInput(timestamp: number) {
  const date = new Date(timestamp);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);

  return localDate.toISOString().slice(0, 16);
}

function parseDateTimeInput(value: string) {
  const timestamp = new Date(value).getTime();

  return Number.isFinite(timestamp) ? timestamp : null;
}

function getEditableExtras(entry: SessionHistoryEntry): EditableExtra[] {
  const extraKeys = Object.keys(entry.extras);

  return entry.extrasPurchased.map((extra, index) => ({
    key: extraKeys.find((key) => key === extra.name) ?? extraKeys[index] ?? extra.name,
    name: extra.name,
    price: extra.price,
    quantity: String(extra.quantity),
  }));
}

function buildEditedExtras(editableExtras: EditableExtra[]) {
  const extrasPurchased = editableExtras.reduce<CompletedExtraItem[]>((items, extra) => {
    const quantity = Number(extra.quantity);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      return items;
    }

    items.push({
      name: extra.name,
      quantity,
      price: extra.price,
      total: extra.price * quantity,
    });

    return items;
  }, []);
  const extras = editableExtras.reduce<TableExtras>((nextExtras, extra) => {
    const quantity = Number(extra.quantity);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      return nextExtras;
    }

    nextExtras[extra.key] = quantity;
    return nextExtras;
  }, {});
  const extrasTotal = extrasPurchased.reduce((total, extra) => total + extra.total, 0);

  return { extras, extrasPurchased, extrasTotal };
}

function getDiscountPreview(value: string, subtotal: number) {
  if (value.trim() === "") {
    return 0;
  }

  const discount = Number(value);

  if (!Number.isFinite(discount) || discount <= 0) {
    return 0;
  }

  return Math.min(discount, subtotal);
}

function LogsDateSection({
  dateLabel,
  sessionCount,
  isOpen,
  onToggle,
  children,
}: {
  dateLabel: string;
  sessionCount: number;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[1.5rem] border border-white/8 bg-white/[0.05] shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm">
      <button
        type="button"
        className="flex h-[72px] w-full items-center gap-3 px-5 text-left transition-colors duration-200 hover:bg-white/[0.02] sm:h-[76px] sm:px-6"
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/8 bg-black/18 text-[0.7rem] leading-none text-[#e8d9a6] transition-transform duration-300 ${
            isOpen ? "rotate-90" : "rotate-0"
          }`}
          aria-hidden="true"
        >
          ▶
        </span>

        <h3 className="flex flex-1 items-center self-center text-base font-semibold leading-none tracking-tight text-[#f8f4ea] sm:text-[1.05rem]">
          {dateLabel}
        </h3>

        <span className="flex shrink-0 items-center self-center text-xs font-medium leading-none tracking-[0.18em] text-[#d4af37] uppercase sm:text-[0.78rem]">
          {sessionCount} {sessionCount === 1 ? "Session" : "Sessions"}
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="space-y-3 sm:space-y-4">{children}</div>
        </div>
      </div>
    </section>
  );
}

function DashboardPinModal({
  open,
  enteredPin,
  errorMessage,
  onClose,
  onEnteredPinChange,
  onContinue,
}: {
  open: boolean;
  enteredPin: string;
  errorMessage: string;
  onClose: () => void;
  onEnteredPinChange: (value: string) => void;
  onContinue: () => void;
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 px-4 py-6 backdrop-blur-sm sm:px-6">
      <div className="w-[90%] max-w-md rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
        <div className="border-b border-white/8 px-5 py-4 sm:px-6 sm:py-5">
          <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">Enter Dashboard PIN</p>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6 sm:py-6">
          <label className="block space-y-2">
            <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
              4-digit PIN
            </span>
            <input
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-base tracking-[0.3em] text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
              inputMode="numeric"
              maxLength={4}
              value={enteredPin}
              onChange={(event) => onEnteredPinChange(event.target.value)}
              placeholder="••••"
            />
          </label>

          {errorMessage ? (
            <p className="text-sm font-medium text-[#d84b43]">{errorMessage}</p>
          ) : null}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#d4af37] px-4 text-sm font-semibold text-[#10110d] transition-all duration-200 active:scale-[0.985]"
              onClick={onContinue}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CompletedLogDetailsModal({
  entry,
  onClose,
  onSave,
  onDelete,
}: {
  entry: SessionHistoryEntry | null;
  onClose: () => void;
  onSave: (entry: SessionHistoryEntry) => void;
  onDelete: (sessionId: string) => void;
}) {
  if (!entry) {
    return null;
  }

  if (entry.splitSnapshot) {
    return (
      <CompletedSplitLogDetailsContent
        key={entry.sessionId}
        entry={entry}
        onClose={onClose}
        onSave={onSave}
        onDelete={onDelete}
      />
    );
  }

  return (
    <CompletedLogDetailsContent
      key={entry.sessionId}
      entry={entry}
      onClose={onClose}
      onSave={onSave}
      onDelete={onDelete}
    />
  );
}

function CompletedSplitLogDetailsContent({
  entry,
  onClose,
  onSave,
  onDelete,
}: {
  entry: SessionHistoryEntry;
  onClose: () => void;
  onSave: (entry: SessionHistoryEntry) => void;
  onDelete: (sessionId: string) => void;
}) {
  const snapshot = entry.splitSnapshot;
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [openPlayerIds, setOpenPlayerIds] = useState<Set<string>>(() =>
    new Set(snapshot?.players[0] ? [snapshot.players[0].id] : []),
  );
  const [gamesOpen, setGamesOpen] = useState(false);
  const [editNotes, setEditNotes] = useState(entry.notes ?? "");
  const [editDiscount, setEditDiscount] = useState(() =>
    entry.discount && entry.discount > 0 ? String(entry.discount) : "",
  );
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>(() =>
    getSessionPaymentStatus(entry),
  );
  const [editError, setEditError] = useState("");

  if (!snapshot) {
    return null;
  }

  const trimmedNotes = (snapshot.notes ?? "").trim();
  const gameUnitLabel = getGameUnitLabel(entry.tableName);
  const gamesSectionLabel = getGamesSectionLabel(gameUnitLabel);
  const discount = entry.discount ?? snapshot.discount ?? 0;
  const payableTotal = entry.payableTotal ?? snapshot.payableTotal ?? entry.grandTotal;
  const subtotal = entry.subtotal ?? snapshot.subtotal ?? entry.grandTotal;
  const editDiscountPreview = getDiscountPreview(editDiscount, subtotal);
  const editPayableTotal = subtotal - editDiscountPreview;

  const togglePlayer = (playerId: string) => {
    setOpenPlayerIds((currentIds) => {
      const nextIds = new Set(currentIds);

      if (nextIds.has(playerId)) {
        nextIds.delete(playerId);
      } else {
        nextIds.add(playerId);
      }

      return nextIds;
    });
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setShowDeleteConfirm(false);
    setEditNotes(entry.notes ?? "");
    setEditDiscount(entry.discount && entry.discount > 0 ? String(entry.discount) : "");
    setEditPaymentStatus(getSessionPaymentStatus(entry));
    setEditError("");
  };

  const handleSaveEdit = () => {
    const rawDiscount = editDiscount.trim() === "" ? 0 : Number(editDiscount);

    if (!Number.isFinite(rawDiscount) || rawDiscount < 0) {
      setEditError("Discount cannot be negative.");
      return;
    }

    if (rawDiscount > subtotal) {
      setEditError("Discount cannot exceed subtotal.");
      return;
    }

    const nextPayableTotal = subtotal - rawDiscount;

    onSave({
      ...entry,
      notes: editNotes,
      discount: rawDiscount,
      payableTotal: nextPayableTotal,
      grandTotal: nextPayableTotal,
      paymentStatus: editPaymentStatus,
      splitSnapshot: {
        ...snapshot,
        notes: editNotes,
        discount: rawDiscount,
        payableTotal: nextPayableTotal,
        paymentStatus: editPaymentStatus,
      },
    });
    setIsEditing(false);
    setShowDeleteConfirm(false);
    setEditError("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-4 pb-3 pt-3 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
      <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-h-[calc(100dvh-3rem)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">
              {isEditing ? "Edit Split Log" : "Split Session Log"}
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#f5f1e8] sm:text-2xl">
              {entry.tableName}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isEditing ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#d84b43]/35 bg-[#d84b43]/10 text-[#ffb4ae] transition-all duration-200 active:scale-[0.98]"
                aria-label="Delete log"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6l-1 14H6L5 6" />
                  <path d="M10 11v5" />
                  <path d="M14 11v5" />
                </svg>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  setShowDeleteConfirm(false);
                }}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-4 text-sm font-semibold text-[#e8d9a6] transition-all duration-200 active:scale-[0.98]"
              >
                Edit
              </button>
            )}
            {!isEditing ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#f5f1e8] transition-all duration-200 active:scale-[0.98]"
                aria-label="Close completed log"
              >
                <span className="text-2xl leading-none">×</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {!isEditing ? (
            <>
              <div className="grid gap-2.5 sm:gap-3">
                {[
                  ["Start Time", new Date(snapshot.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })],
                  ["End Time", new Date(snapshot.endedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })],
                  ["Duration", formatDuration(snapshot.totalSeconds)],
                  ["Overall Subtotal", formatCurrency(subtotal)],
                  ["Overall Discount", formatCurrency(discount)],
                  ["Overall Payable", formatCurrency(payableTotal)],
                  ["Payment Status", getSessionPaymentStatus(entry)],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3"
                  >
                    <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">{label}</span>
                    <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{value}</span>
                  </div>
                ))}
              </div>

              {trimmedNotes ? (
                <section className="mt-4 rounded-[1.5rem] border border-white/8 bg-white/[0.04] px-4 py-3 sm:mt-5 sm:px-5 sm:py-4">
                  <p className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">Notes</p>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#f5f1e8] sm:text-base">
                    {trimmedNotes}
                  </p>
                </section>
              ) : null}

              <section className="mt-4 overflow-hidden rounded-[1.5rem] border border-white/8 bg-white/[0.04] sm:mt-5">
                <div className="border-b border-white/8 px-4 py-3 sm:px-5">
                  <p className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">Players</p>
                </div>
                <div className="space-y-2 px-4 py-3 sm:px-5 sm:py-4">
                  {snapshot.players.map((player) => {
                    const playerOpen = openPlayerIds.has(player.id);

                    return (
                      <div key={player.id} className="overflow-hidden rounded-2xl border border-white/8 bg-black/18">
                        <button
                          type="button"
                          className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left"
                          onClick={() => togglePlayer(player.id)}
                          aria-expanded={playerOpen}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#f5f1e8]">{player.name}</p>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#aeb4a5] uppercase">
                                {player.status}
                              </span>
                              <span className="rounded-full border border-[#d4af37]/25 bg-[#d4af37]/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#e8d9a6] uppercase">
                                {player.paymentStatus}
                              </span>
                            </div>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-[#e8d9a6]">
                            {formatCurrency(player.payableTotal)}
                          </span>
                        </button>

                        <div
                          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            playerOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                          }`}
                        >
                          <div className={`min-h-0 overflow-hidden px-3.5 ${playerOpen ? "pb-3" : "h-0 pb-0"}`}>
                            <div className="space-y-1.5 border-t border-white/8 pt-2">
                              {[
                                ["Opening", player.openingBalance],
                                ["Game/Frame Charges", player.gameCharges],
                                ["Extras", player.extrasTotal],
                                ["Discount", player.discount],
                                ["Payable", player.payableTotal],
                              ].map(([label, value]) => (
                                <div key={label} className="flex items-center justify-between gap-4 text-xs">
                                  <span className="font-medium tracking-[0.12em] text-[#8f9688] uppercase">{label}</span>
                                  <span className="font-semibold text-[#f5f1e8]">{formatCurrency(value as number)}</span>
                                </div>
                              ))}
                              {player.checkoutAt ? (
                                <div className="flex items-center justify-between gap-4 text-xs">
                                  <span className="font-medium tracking-[0.12em] text-[#8f9688] uppercase">Checkout</span>
                                  <span className="font-semibold text-[#f5f1e8]">
                                    {new Date(player.checkoutAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                  </span>
                                </div>
                              ) : null}

                              <div className="pt-2">
                                <p className="text-[10px] font-medium tracking-[0.14em] text-[#d4af37] uppercase">Assigned Extras</p>
                                {player.extras.length > 0 ? (
                                  <div className="mt-2 space-y-1.5">
                                    {player.extras.map((extra, index) => (
                                      <div key={`${extra.itemId}-${index}`} className="flex items-center justify-between gap-3 text-xs text-[#f5f1e8]">
                                        <span className="min-w-0 truncate">
                                          {extra.name} ×{extra.quantity}
                                        </span>
                                        <span className="shrink-0 font-semibold text-[#e8d9a6]">{formatCurrency(extra.total)}</span>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="mt-2 text-xs text-[#8f9688]">No assigned extras.</p>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="mt-4 overflow-hidden rounded-[1.5rem] border border-white/8 bg-white/[0.04] sm:mt-5">
                <button
                  type="button"
                  className="flex min-h-12 w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors duration-200 hover:bg-white/[0.02] sm:min-h-[3.25rem] sm:px-5"
                  onClick={() => setGamesOpen((current) => !current)}
                  aria-expanded={gamesOpen}
                >
                  <span className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">
                    {gamesSectionLabel} {gamesOpen ? "▲" : "▼"}
                  </span>
                  <span className="text-xs font-semibold tracking-[0.16em] text-[#e8d9a6] uppercase">
                    {snapshot.games.length}
                  </span>
                </button>
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    gamesOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className={`min-h-0 overflow-hidden px-4 sm:px-5 ${gamesOpen ? "pb-3 sm:pb-4" : "h-0 pb-0"}`}>
                    <div className="space-y-2">
                      {snapshot.games.map((game) => (
                        <div key={game.id} className="rounded-2xl border border-white/8 bg-black/18 px-3.5 py-2.5">
                          <div className="flex items-center justify-between gap-4">
                            <p className="text-sm font-semibold text-[#f5f1e8]">
                              {gameUnitLabel} {game.number}
                            </p>
                            <span className="text-sm font-semibold tracking-tight text-[#e8d9a6]">
                              {formatCurrency(game.cost)}
                            </span>
                          </div>
                          <div className="mt-2 space-y-1.5 border-t border-white/8 pt-2">
                            {[
                              ["Duration", formatDuration(game.durationSeconds)],
                              ["Winner", game.winnerName],
                              ["Payer", game.payerName ?? "Not assigned"],
                            ].map(([label, value]) => (
                              <div key={label} className="flex items-center justify-between gap-4 text-xs">
                                <span className="font-medium tracking-[0.12em] text-[#8f9688] uppercase">{label}</span>
                                <span className="font-semibold text-[#f5f1e8]">{value}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <div className="space-y-4">
              <label className="block space-y-2">
                <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">Notes</span>
                <textarea
                  value={editNotes}
                  onChange={(event) => setEditNotes(event.target.value)}
                  placeholder="Customer name, remarks, agreements..."
                  className="min-h-24 w-full resize-y rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-6 text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">Overall Discount</span>
                  <input
                    type="number"
                    min="0"
                    value={editDiscount}
                    onChange={(event) => {
                      setEditDiscount(event.target.value);
                      setEditError("");
                    }}
                    placeholder="0"
                    className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
                  />
                </label>
                <div className="space-y-2">
                  <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">Overall Payment Status</span>
                  <div className="grid h-12 grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1">
                    {paymentStatusOptions.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setEditPaymentStatus(status)}
                        className={`rounded-[0.85rem] text-sm font-semibold transition-all duration-200 ${
                          editPaymentStatus === status ? "bg-[#d4af37] text-[#10110d]" : "text-[#e8d9a6]"
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-2.5 sm:gap-3">
                <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Subtotal</span>
                  <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Discount</span>
                  <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatCurrency(editDiscountPreview)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-[#d4af37]/30 bg-[#d4af37]/8 px-4 py-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Payable Total</span>
                  <span className="text-2xl font-semibold tracking-tight text-[#f5f1e8] sm:text-4xl">{formatCurrency(editPayableTotal)}</span>
                </div>
              </div>

              {editError ? <p className="text-sm font-medium text-[#ffb4ae]">{editError}</p> : null}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[#d4af37] px-4 text-sm font-semibold text-[#10110d] transition-all duration-200 active:scale-[0.985]"
                >
                  Save
                </button>
              </div>
            </div>
          )}
        </div>

        {showDeleteConfirm ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/76 px-5 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-[1.5rem] border border-white/10 bg-[#08110d] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
              <p className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">Delete Log</p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-[#f5f1e8]">
                Remove this completed session?
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#aeb4a5]">
                This deletes the saved log and updates dashboard revenue immediately.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(entry.sessionId)}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[#d84b43] px-4 text-sm font-semibold text-white transition-all duration-200 active:scale-[0.985]"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CompletedLogDetailsContent({
  entry,
  onClose,
  onSave,
  onDelete,
}: {
  entry: SessionHistoryEntry;
  onClose: () => void;
  onSave: (entry: SessionHistoryEntry) => void;
  onDelete: (sessionId: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [editStartTime, setEditStartTime] = useState(() => formatDateTimeInput(entry.startedAt));
  const [editEndTime, setEditEndTime] = useState(() => formatDateTimeInput(entry.endedAt));
  const [editNotes, setEditNotes] = useState(entry.notes ?? "");
  const [editDiscount, setEditDiscount] = useState(() =>
    entry.discount && entry.discount > 0 ? String(entry.discount) : "",
  );
  const [editPaymentStatus, setEditPaymentStatus] = useState<PaymentStatus>(() =>
    getSessionPaymentStatus(entry),
  );
  const [editExtras, setEditExtras] = useState<EditableExtra[]>(() => getEditableExtras(entry));
  const [editError, setEditError] = useState("");

  const trimmedNotes = (entry.notes ?? "").trim();
  const subtotal = entry.subtotal ?? entry.grandTotal;
  const discount = entry.discount ?? 0;
  const payableTotal = entry.payableTotal ?? entry.grandTotal;
  const hasDiscount = discount > 0;
  const editStartTimestamp = parseDateTimeInput(editStartTime);
  const editEndTimestamp = parseDateTimeInput(editEndTime);
  const editPauseHistory = entry.pauseHistory ?? [];
  const canPreviewEditedTime =
    editStartTimestamp !== null &&
    editEndTimestamp !== null &&
    editEndTimestamp >= editStartTimestamp;
  const editedDurationSeconds = canPreviewEditedTime
    ? calculateElapsedSeconds(editStartTimestamp, editEndTimestamp, editPauseHistory)
    : 0;
  const editedGameBill = canPreviewEditedTime
    ? calculateRunningCharge(
        editStartTimestamp,
        entry.ratePerMinute,
        editEndTimestamp,
        editPauseHistory,
      )
    : 0;
  const editedExtras = buildEditedExtras(editExtras);
  const editedSubtotal = editedGameBill + editedExtras.extrasTotal;
  const editedDiscount = getDiscountPreview(editDiscount, editedSubtotal);
  const editedPayableTotal = editedSubtotal - editedDiscount;

  const handleCancelEdit = () => {
    setIsEditing(false);
    setShowDeleteConfirm(false);
    setEditStartTime(formatDateTimeInput(entry.startedAt));
    setEditEndTime(formatDateTimeInput(entry.endedAt));
    setEditNotes(entry.notes ?? "");
    setEditDiscount(entry.discount && entry.discount > 0 ? String(entry.discount) : "");
    setEditPaymentStatus(getSessionPaymentStatus(entry));
    setEditExtras(getEditableExtras(entry));
    setEditError("");
  };

  const handleExtraQuantityChange = (index: number, quantity: string) => {
    if (quantity !== "" && !/^\d+$/.test(quantity)) {
      return;
    }

    setEditExtras((currentExtras) =>
      currentExtras.map((extra, extraIndex) =>
        extraIndex === index ? { ...extra, quantity } : extra,
      ),
    );
  };

  const handleSaveEdit = () => {
    const startTimestamp = parseDateTimeInput(editStartTime);
    const endTimestamp = parseDateTimeInput(editEndTime);
    const rawDiscount = editDiscount.trim() === "" ? 0 : Number(editDiscount);
    const hasInvalidQuantity = editExtras.some((extra) => {
      const quantity = extra.quantity.trim() === "" ? 0 : Number(extra.quantity);

      return !Number.isFinite(quantity) || quantity < 0;
    });

    if (startTimestamp === null || endTimestamp === null) {
      setEditError("Enter valid start and end times.");
      return;
    }

    if (endTimestamp < startTimestamp) {
      setEditError("End time cannot be before start time.");
      return;
    }

    if (!Number.isFinite(rawDiscount) || rawDiscount < 0) {
      setEditError("Discount cannot be negative.");
      return;
    }

    if (hasInvalidQuantity) {
      setEditError("Extras quantities cannot be negative.");
      return;
    }

    const durationSeconds = calculateElapsedSeconds(startTimestamp, endTimestamp, editPauseHistory);
    const gameBill = calculateRunningCharge(
      startTimestamp,
      entry.ratePerMinute,
      endTimestamp,
      editPauseHistory,
    );
    const nextEditedExtras = buildEditedExtras(editExtras);
    const nextSubtotal = gameBill + nextEditedExtras.extrasTotal;

    if (rawDiscount > nextSubtotal) {
      setEditError("Discount cannot exceed subtotal.");
      return;
    }

    const nextPayableTotal = nextSubtotal - rawDiscount;

    onSave({
      ...entry,
      startedAt: startTimestamp,
      endedAt: endTimestamp,
      date: endTimestamp,
      notes: editNotes,
      paymentStatus: editPaymentStatus,
      durationSeconds,
      totalSeconds: durationSeconds,
      gameBill,
      tableCharges: gameBill,
      extras: nextEditedExtras.extras,
      extrasPurchased: nextEditedExtras.extrasPurchased,
      extrasTotal: nextEditedExtras.extrasTotal,
      subtotal: nextSubtotal,
      discount: rawDiscount,
      payableTotal: nextPayableTotal,
      grandTotal: nextPayableTotal,
    });
    setIsEditing(false);
    setShowDeleteConfirm(false);
    setEditError("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-4 pb-3 pt-3 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
      <div className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-h-[calc(100dvh-3rem)]">
        <div className="flex items-start justify-between gap-4 border-b border-white/8 px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">
              {isEditing ? "Edit Session Log" : "Session Log"}
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#f5f1e8] sm:text-2xl">
              {entry.tableName}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isEditing ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#d84b43]/35 bg-[#d84b43]/10 text-[#ffb4ae] transition-all duration-200 active:scale-[0.98]"
                aria-label="Delete log"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="M19 6l-1 14H6L5 6" />
                  <path d="M10 11v5" />
                  <path d="M14 11v5" />
                </svg>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  setShowDeleteConfirm(false);
                }}
                className="inline-flex h-10 items-center justify-center rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-4 text-sm font-semibold text-[#e8d9a6] transition-all duration-200 active:scale-[0.98]"
              >
                Edit
              </button>
            )}
            {!isEditing ? (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#f5f1e8] transition-all duration-200 active:scale-[0.98]"
                aria-label="Close completed log"
              >
                <span className="text-2xl leading-none">×</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {!isEditing ? (
            <>
          <div className="grid gap-2.5 sm:gap-3">
            <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
              <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Duration</span>
              <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatDuration(entry.totalSeconds)}</span>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
              <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Game Bill</span>
              <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatCurrency(entry.gameBill)}</span>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
              <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Extras</span>
              <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatCurrency(entry.extrasTotal)}</span>
            </div>
            {hasDiscount ? (
              <>
                <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Original Subtotal</span>
                  <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Discount</span>
                  <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatCurrency(discount)}</span>
                </div>
              </>
            ) : null}
            <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-[#d4af37]/30 bg-[#d4af37]/8 px-4 py-3">
              <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Payable Total</span>
              <span className="text-2xl font-semibold tracking-tight text-[#f5f1e8] sm:text-4xl">{formatCurrency(payableTotal)}</span>
            </div>
          </div>

          {trimmedNotes ? (
            <section className="mt-4 rounded-[1.5rem] border border-white/8 bg-white/[0.04] px-4 py-3 sm:mt-5 sm:px-5 sm:py-4">
              <p className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">Notes</p>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#f5f1e8] sm:text-base">
                {trimmedNotes}
              </p>
            </section>
          ) : null}

            </>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">Start Time</span>
                  <input
                    type="datetime-local"
                    value={editStartTime}
                    onChange={(event) => {
                      setEditStartTime(event.target.value);
                      setEditError("");
                    }}
                    className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-[#f5f1e8] outline-none transition-colors focus:border-[#d4af37]/60"
                  />
                </label>
                <label className="block space-y-2">
                  <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">End Time</span>
                  <input
                    type="datetime-local"
                    value={editEndTime}
                    onChange={(event) => {
                      setEditEndTime(event.target.value);
                      setEditError("");
                    }}
                    className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-[#f5f1e8] outline-none transition-colors focus:border-[#d4af37]/60"
                  />
                </label>
              </div>

              <label className="block space-y-2">
                <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">Notes</span>
                <textarea
                  value={editNotes}
                  onChange={(event) => setEditNotes(event.target.value)}
                  placeholder="Customer name, remarks, agreements..."
                  className="min-h-24 w-full resize-y rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-6 text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
                />
              </label>

              <section className="rounded-[1.5rem] border border-white/8 bg-white/[0.04] p-4">
                <p className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">Extras</p>
                {editExtras.length > 0 ? (
                  <div className="mt-3 space-y-3">
                    {editExtras.map((extra, index) => (
                      <div
                        key={`${extra.name}-${extra.price}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-[1.1rem] border border-white/8 bg-black/10 px-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#f5f1e8]">{extra.name}</p>
                          <p className="mt-1 text-xs text-[#8f9688]">{formatCurrency(extra.price)} each</p>
                        </div>
                        <input
                          type="number"
                          min="0"
                          inputMode="numeric"
                          value={extra.quantity}
                          onChange={(event) => {
                            handleExtraQuantityChange(index, event.target.value);
                            setEditError("");
                          }}
                          className="h-11 w-20 shrink-0 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-right text-sm font-semibold text-[#f5f1e8] outline-none transition-colors focus:border-[#d4af37]/60"
                          aria-label={`${extra.name} quantity`}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[#8f9688]">No extras were added to this session.</p>
                )}
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-2">
                  <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">Discount</span>
                  <input
                    type="number"
                    min="0"
                    value={editDiscount}
                    onChange={(event) => {
                      setEditDiscount(event.target.value);
                      setEditError("");
                    }}
                    placeholder="0"
                    className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
                  />
                </label>

                <div className="space-y-2">
                  <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">Payment Status</span>
                  <div className="grid h-12 grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1">
                    {paymentStatusOptions.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setEditPaymentStatus(status)}
                        className={`rounded-[0.85rem] text-sm font-semibold transition-all duration-200 ${
                          editPaymentStatus === status
                            ? "bg-[#d4af37] text-[#10110d]"
                            : "text-[#e8d9a6]"
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-2.5 sm:gap-3">
                <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Duration</span>
                  <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatDuration(editedDurationSeconds)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Subtotal</span>
                  <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatCurrency(editedSubtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Discount</span>
                  <span className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">{formatCurrency(editedDiscount)}</span>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-[#d4af37]/30 bg-[#d4af37]/8 px-4 py-3">
                  <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">Payable Total</span>
                  <span className="text-2xl font-semibold tracking-tight text-[#f5f1e8] sm:text-4xl">{formatCurrency(editedPayableTotal)}</span>
                </div>
              </div>

              {editError ? (
                <p className="text-sm font-medium text-[#ffb4ae]">{editError}</p>
              ) : null}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[#d4af37] px-4 text-sm font-semibold text-[#10110d] transition-all duration-200 active:scale-[0.985]"
                >
                  Save
                </button>
              </div>
            </div>
          )}
        </div>
        {showDeleteConfirm ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/76 px-5 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-[1.5rem] border border-white/10 bg-[#08110d] p-5 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
              <p className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">Delete Log</p>
              <h3 className="mt-3 text-xl font-semibold tracking-tight text-[#f5f1e8]">
                Remove this completed session?
              </h3>
              <p className="mt-2 text-sm leading-6 text-[#aeb4a5]">
                This deletes the saved log and updates dashboard revenue immediately.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(entry.sessionId)}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[#d84b43] px-4 text-sm font-semibold text-white transition-all duration-200 active:scale-[0.985]"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function LogsView() {
  const { sessionHistory, updateCompletedSession, deleteCompletedSession } = useSessions();
  const todayLogLabel = formatLogDate(new Date());
  const [activePaymentFilter, setActivePaymentFilter] = useState<LogPaymentFilter>("All");

  const filteredSessionHistory = useMemo(() => {
    if (activePaymentFilter === "All") {
      return sessionHistory;
    }

    return sessionHistory.filter((session) => getSessionPaymentStatus(session) === activePaymentFilter);
  }, [activePaymentFilter, sessionHistory]);

  const logGroups = useMemo(() => {
    const sectionMap = new Map<string, SessionHistoryEntry[]>();
    const groupedSections: Array<{ dateLabel: string; entries: SessionHistoryEntry[] }> = [];

    filteredSessionHistory.forEach((session) => {
      const dateLabel = formatLogDate(new Date(session.date));
      let dateEntries = sectionMap.get(dateLabel);

      if (!dateEntries) {
        dateEntries = [];
        sectionMap.set(dateLabel, dateEntries);
        groupedSections.push({ dateLabel, entries: dateEntries });
      }

      dateEntries.push(session);
    });

    return groupedSections;
  }, [filteredSessionHistory]);

  const [openDateLabels, setOpenDateLabels] = useState<Set<string>>(() => {
    const initialOpenLabel = logGroups.find((group) => group.dateLabel === todayLogLabel)?.dateLabel ?? null;

    return initialOpenLabel ? new Set([initialOpenLabel]) : new Set();
  });
  const [lastSeenHistoryLength, setLastSeenHistoryLength] = useState(sessionHistory.length);
  const [selectedLogEntry, setSelectedLogEntry] = useState<SessionHistoryEntry | null>(null);

  const hasTodayGroup = logGroups.some((group) => group.dateLabel === todayLogLabel);
  const shouldForceOpenToday = hasTodayGroup && sessionHistory.length > lastSeenHistoryLength;

  const toggleDateSection = (dateLabel: string) => {
    setOpenDateLabels((currentOpenLabels) => {
      const nextOpenLabels = new Set(currentOpenLabels);

      if (nextOpenLabels.has(dateLabel)) {
        nextOpenLabels.delete(dateLabel);

        if (dateLabel === todayLogLabel) {
          setLastSeenHistoryLength(sessionHistory.length);
        }
      } else {
        nextOpenLabels.add(dateLabel);
      }

      return nextOpenLabels;
    });
  };

  if (sessionHistory.length === 0) {
    return (
      <section className="mt-4 flex min-h-[calc(100vh-10rem)] items-center justify-center px-2 sm:mt-5">
        <div className="w-full max-w-xl rounded-[1.75rem] border border-white/8 bg-white/[0.05] px-6 py-12 text-center shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm sm:px-8 sm:py-14">
          <div className="text-4xl sm:text-5xl">📋</div>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-[#f5f1e8] sm:text-3xl">
            No completed sessions yet
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#aeb4a5] sm:text-base">
            Completed game sessions will appear here after ending a session.
          </p>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="space-y-3 sm:space-y-4">
      <header className="rounded-[1.6rem] border border-white/8 bg-white/[0.04] px-5 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.2)] backdrop-blur-sm sm:px-6 sm:py-2.5">
        <h1 className="text-[1.7rem] font-semibold tracking-tight text-[#f8f4ea] sm:text-[1.75rem]">
          Logs
        </h1>
      </header>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {logPaymentFilters.map((filter) => {
          const selected = activePaymentFilter === filter;

          return (
            <button
              key={filter}
              type="button"
              className={`h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition-all duration-200 active:scale-[0.985] ${
                selected
                  ? "border-[#d4af37] bg-[#d4af37] text-[#10110d]"
                  : "border-white/10 bg-white/[0.04] text-[#e8d9a6]"
              }`}
              onClick={() => setActivePaymentFilter(filter)}
            >
              {filter}
            </button>
          );
        })}
      </div>

      <div className="space-y-3 sm:space-y-4">
        {logGroups.length > 0 ? logGroups.map((group) => (
          <LogsDateSection
            key={group.dateLabel}
            dateLabel={group.dateLabel}
            sessionCount={group.entries.length}
            isOpen={openDateLabels.has(group.dateLabel) || (group.dateLabel === todayLogLabel && shouldForceOpenToday)}
            onToggle={() => toggleDateSection(group.dateLabel)}
          >
            {group.entries.map((entry) => (
              <LogCard key={entry.sessionId} entry={entry} onSelect={setSelectedLogEntry} />
            ))}
          </LogsDateSection>
        )) : (
          <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.05] px-5 py-8 text-center shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm sm:px-6">
            <p className="text-sm font-medium text-[#aeb4a5]">
              No {activePaymentFilter.toLowerCase()} sessions found.
            </p>
          </div>
        )}
      </div>
      </section>

      <CompletedLogDetailsModal
        entry={selectedLogEntry}
        onClose={() => setSelectedLogEntry(null)}
        onSave={(updatedEntry) => {
          updateCompletedSession(updatedEntry);
          setSelectedLogEntry(updatedEntry);
        }}
        onDelete={(sessionId) => {
          deleteCompletedSession(sessionId);
          setSelectedLogEntry(null);
        }}
      />
    </>
  );
}

export default function BilliardsHome() {
  const { dashboardPin } = useSessions();
  const [activeView, setActiveView] = useState<NavigationItem>("Home");
  const [selectedTable, setSelectedTable] = useState<TableName | null>(null);
  const [showDashboardPinModal, setShowDashboardPinModal] = useState(false);
  const [dashboardPinEntry, setDashboardPinEntry] = useState("");
  const [dashboardPinError, setDashboardPinError] = useState("");
  const isLogsView = activeView === "Logs";

  const requestDashboard = () => {
    if (activeView === "Dashboard") {
      return;
    }

    setDashboardPinEntry("");
    setDashboardPinError("");
    setShowDashboardPinModal(true);
  };

  const closeDashboardPinModal = () => {
    setShowDashboardPinModal(false);
    setDashboardPinEntry("");
    setDashboardPinError("");
  };

  const handleDashboardPinContinue = () => {
    if (dashboardPinEntry !== dashboardPin) {
      setDashboardPinError("Incorrect PIN");
      return;
    }

    closeDashboardPinModal();
    setActiveView("Dashboard");
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(212,175,55,0.14),_transparent_28%),linear-gradient(180deg,_#08110d_0%,_#050807_100%)] text-[#f5f1e8]">
      <main className={`mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-28 lg:px-8 ${isLogsView ? "pt-3 sm:px-6 sm:pt-3" : "pt-3 sm:px-6 sm:pt-4"}`}>
        {isLogsView ? null : <Header />}

        {activeView === "Home" ? (
          <HomeView onSelectTable={setSelectedTable} />
        ) : activeView === "Logs" ? (
          <LogsView />
        ) : (
          <DashboardView />
        )}
      </main>

      <BottomNav
        activeItem={activeView}
        onSelectItem={(item) => {
          if (item === "Dashboard") {
            requestDashboard();
            return;
          }

          setActiveView(item);
        }}
      />

      <DashboardPinModal
        open={showDashboardPinModal}
        enteredPin={dashboardPinEntry}
        errorMessage={dashboardPinError}
        onClose={closeDashboardPinModal}
        onEnteredPinChange={setDashboardPinEntry}
        onContinue={handleDashboardPinContinue}
      />

      {selectedTable ? (
        <SessionDetails
          tableName={selectedTable}
          onClose={() => setSelectedTable(null)}
          onDone={() => {
            setSelectedTable(null);
            setActiveView("Home");
          }}
        />
      ) : null}
    </div>
  );
}
