"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSessions, useSessionMetrics } from "../hooks/useSessions";
import {
  calculateExtrasTotal,
  formatCurrency,
  formatDuration,
  buildExtraPriceMap,
} from "../lib/session";
import type { ExtraMenuItem } from "../types/extras";
import type { TableName } from "../types/home";
import type {
  CompletedSplitModeSnapshot,
  PaymentStatus,
  SessionHistoryEntry,
  SplitExtraLineItem,
  SplitModeGameEntry,
  SplitModePlayer,
  SplitModeState,
} from "../types/session";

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
      className={`flex min-w-0 items-center justify-between gap-3 rounded-[1.25rem] border px-4 py-3 ${
        prominent
          ? "border-[#d4af37]/30 bg-[#d4af37]/8"
          : "border-white/8 bg-white/[0.04]"
      }`}
    >
      <span className="min-w-0 flex-1 text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">
        {label}
      </span>
      <div className={`min-w-0 max-w-[58%] text-right font-semibold tracking-tight [overflow-wrap:anywhere] ${prominent ? "text-2xl text-[#f5f1e8] sm:text-4xl" : "text-lg text-[#e8d9a6] sm:text-2xl"}`}>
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

function SplitExtraPickerSheet({
  onPick,
  onClose,
  menuItems,
  players,
}: {
  menuItems: ExtraMenuItem[];
  players: SplitModePlayer[];
  onPick: (itemId: string, playerId: string) => void;
  onClose: () => void;
}) {
  const [selectedPlayerId, setSelectedPlayerId] = useState(() => players[0]?.id ?? "");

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
          <label className="block rounded-2xl border border-white/8 bg-white/[0.04] px-4 py-3">
            <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase">
              Assigned to
            </span>
            <select
              className="mt-2 h-11 w-full rounded-2xl border border-white/10 bg-[#08110d] px-3 text-sm font-semibold text-[#e8d9a6] outline-none transition-colors focus:border-[#d4af37]/60"
              value={selectedPlayerId}
              onChange={(event) => setSelectedPlayerId(event.target.value)}
            >
              {players.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.name || "Unnamed Player"}
                </option>
              ))}
            </select>
          </label>

          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="flex h-12 w-full items-center justify-start rounded-2xl border border-white/8 bg-white/[0.04] px-5 text-base font-medium text-[#f5f1e8] transition-all duration-200 active:scale-[0.985] sm:h-14"
              onClick={() => onPick(item.id, selectedPlayerId)}
              disabled={!selectedPlayerId}
            >
              {item.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function resizeNotesTextarea(textarea: HTMLTextAreaElement) {
  const maxHeight = 160;

  textarea.style.height = "44px";
  textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
  textarea.style.overflowY = textarea.scrollHeight > maxHeight ? "auto" : "hidden";
}

function getValidatedDiscount(discountText: string, subtotal: number) {
  const parsedDiscount = Number(discountText);

  if (!Number.isFinite(parsedDiscount) || parsedDiscount <= 0) {
    return 0;
  }

  return Math.min(parsedDiscount, subtotal);
}

function getCompletedBilling(completedSession: SessionHistoryEntry, discountText: string) {
  const subtotal = completedSession.subtotal ?? completedSession.grandTotal;
  const discount = getValidatedDiscount(discountText, subtotal);

  return {
    subtotal,
    discount,
    payableTotal: subtotal - discount,
  };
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

function getSplitPlayerBill(
  player: SplitModePlayer,
  extraLineItems: SplitExtraLineItem[],
  gameEntries: SplitModeGameEntry[],
  extraPriceMap: Record<string, number>,
) {
  if (player.closedBill) {
    return {
      gameAmount: player.closedBill.gameAmount,
      extrasAmount: player.closedBill.extrasAmount,
      subtotal: player.closedBill.subtotal,
      discount: player.closedBill.discount,
      payableTotal: player.closedBill.payableTotal,
      paymentStatus: player.closedBill.paymentStatus,
      closedAt: player.closedBill.closedAt,
    };
  }

  const extrasAmount = extraLineItems.reduce((total, lineItem) => {
    if (lineItem.assignedToPlayerId !== player.id || lineItem.quantity <= 0) {
      return total;
    }

    return total + (extraPriceMap[lineItem.itemId] ?? 0) * lineItem.quantity;
  }, 0);
  const gameCostsAmount = gameEntries.reduce((total, gameEntry) => {
    if (gameEntry.payerPlayerId !== player.id) {
      return total;
    }

    return total + (gameEntry.cost ?? 0);
  }, 0);
  const gameAmount = player.openingGameBalance + gameCostsAmount;
  const subtotal = gameAmount + extrasAmount;

  return {
    gameAmount,
    extrasAmount,
    subtotal,
    discount: 0,
    payableTotal: subtotal,
    paymentStatus: "Paid" as PaymentStatus,
    closedAt: null,
  };
}

function buildCompletedSplitSnapshot({
  completedSession,
  splitMode,
  extraMenuItems,
  extraPriceMap,
  subtotal,
  discount,
  payableTotal,
  paymentStatus,
}: {
  completedSession: SessionHistoryEntry;
  splitMode: SplitModeState;
  extraMenuItems: ExtraMenuItem[];
  extraPriceMap: Record<string, number>;
  subtotal: number;
  discount: number;
  payableTotal: number;
  paymentStatus: PaymentStatus;
}): CompletedSplitModeSnapshot {
  const gameEntries = splitMode.gameEntries ?? [];
  const players = splitMode.players.map((player) => {
    const playerExtras = splitMode.extraLineItems
      .filter((lineItem) => lineItem.assignedToPlayerId === player.id && lineItem.quantity > 0)
      .map((lineItem) => {
        const extraMenuItem = extraMenuItems.find((item) => item.id === lineItem.itemId);
        const unitPrice = extraMenuItem?.price ?? extraPriceMap[lineItem.itemId] ?? 0;

        return {
          itemId: lineItem.itemId,
          name: extraMenuItem?.name ?? lineItem.itemId,
          unitPrice,
          quantity: lineItem.quantity,
          total: unitPrice * lineItem.quantity,
          assignedPlayerId: lineItem.assignedToPlayerId,
        };
      });
    const gameCharges = gameEntries.reduce(
      (total, gameEntry) => total + (gameEntry.payerPlayerId === player.id ? gameEntry.cost ?? 0 : 0),
      0,
    );
    const liveBill = getSplitPlayerBill(player, splitMode.extraLineItems, gameEntries, extraPriceMap);
    const closedBill = player.closedBill;
    const checkoutAt = closedBill?.closedAt ?? null;

    return {
      id: player.id,
      name: player.name,
      status: (checkoutAt !== null && checkoutAt < completedSession.endedAt ? "Checked Out" : "Completed") as
        | "Checked Out"
        | "Completed",
      joinedAt: player.joinedAt ?? splitMode.enabledAt,
      checkoutAt,
      openingBalance: player.openingGameBalance,
      gameCharges,
      extras: playerExtras,
      extrasTotal: closedBill?.extrasAmount ?? liveBill.extrasAmount,
      subtotal: closedBill?.subtotal ?? liveBill.subtotal,
      discount: closedBill?.discount ?? 0,
      payableTotal: closedBill?.payableTotal ?? liveBill.payableTotal,
      paymentStatus: closedBill?.paymentStatus ?? paymentStatus,
    };
  });
  const games = gameEntries.map((gameEntry) => {
    const winner = splitMode.players.find((player) => player.id === gameEntry.winnerPlayerId);
    const payer = gameEntry.payerPlayerId
      ? splitMode.players.find((player) => player.id === gameEntry.payerPlayerId)
      : null;

    return {
      id: gameEntry.id,
      number: gameEntry.number,
      startedAt: gameEntry.startedAt,
      endedAt: gameEntry.endedAt,
      durationSeconds: gameEntry.durationSeconds ?? 0,
      cost: gameEntry.cost ?? 0,
      winnerPlayerId: gameEntry.winnerPlayerId,
      winnerName: winner?.name ?? "Unknown Player",
      payerPlayerId: gameEntry.payerPlayerId,
      payerName: payer?.name ?? null,
    };
  });

  return {
    splitMode: true,
    enabledAt: splitMode.enabledAt,
    tableName: completedSession.tableName,
    startedAt: completedSession.startedAt,
    endedAt: completedSession.endedAt,
    totalSeconds: completedSession.totalSeconds,
    pauseHistory: completedSession.pauseHistory ?? [],
    notes: completedSession.notes ?? "",
    gameBill: completedSession.gameBill,
    extrasTotal: completedSession.extrasTotal,
    subtotal,
    discount,
    payableTotal,
    paymentStatus,
    players,
    games,
  };
}

function finalizeRemainingSplitPlayers(
  splitMode: SplitModeState,
  extraPriceMap: Record<string, number>,
  paymentStatus: PaymentStatus,
  closedAt: number,
) {
  return {
    ...splitMode,
    players: splitMode.players.map((player) => {
      if (player.closedBill) {
        return player;
      }

      const bill = getSplitPlayerBill(
        player,
        splitMode.extraLineItems,
        splitMode.gameEntries ?? [],
        extraPriceMap,
      );

      return {
        ...player,
        closedBill: {
          closedAt,
          gameAmount: bill.gameAmount,
          extrasAmount: bill.extrasAmount,
          subtotal: bill.subtotal,
          discount: 0,
          payableTotal: bill.subtotal,
          paymentStatus,
        },
      };
    }),
  };
}

export function SessionDetails({ tableName, onClose, onDone }: SessionDetailsProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showCompletionSheet, setShowCompletionSheet] = useState(false);
  const [showAddItemSheet, setShowAddItemSheet] = useState(false);
  const [showSplitModeConfirm, setShowSplitModeConfirm] = useState(false);
  const [showExitSplitModeConfirm, setShowExitSplitModeConfirm] = useState(false);
  const [showLapConfirm, setShowLapConfirm] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [playersOpen, setPlayersOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [discountInput, setDiscountInput] = useState("");
  const [playerCheckoutId, setPlayerCheckoutId] = useState<string | null>(null);
  const [playerDiscountInput, setPlayerDiscountInput] = useState("");
  const [playerPaymentStatus, setPlayerPaymentStatus] = useState<PaymentStatus>("Paid");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>("Paid");
  const [completionSession, setCompletionSession] = useState<SessionHistoryEntry | null>(null);
  const notesTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const {
    finalizeSession,
    freezeSession,
    addExtraItem,
    decrementExtraItem,
    updateSessionNotes,
    pauseSession,
    resumeSession,
    enableSplitMode,
    disableSplitMode,
    updateSplitPlayerName,
    closeSplitPlayer,
    addSplitPlayer,
    addSplitGameEntry,
    updateSplitGameEntry,
    addSplitExtraItem,
    decrementSplitExtraItem,
    updateSplitExtraAssignment,
    extraMenuItems,
  } = useSessions();
  const sessionMetrics = useSessionMetrics(tableName);
  const extraPriceMap = useMemo(() => buildExtraPriceMap(extraMenuItems), [extraMenuItems]);

  const currentSession = sessionMetrics?.session;
  const gameBill = sessionMetrics?.runningCharge ?? 0;
  const extrasBill = currentSession ? calculateExtrasTotal(currentSession.extras, extraPriceMap) : 0;
  const totalBill = gameBill + extrasBill;
  const sessionPaused = (currentSession?.pausedAt ?? null) !== null;
  const splitMode = currentSession?.splitMode ?? null;
  const gameUnitLabel = getGameUnitLabel(tableName);
  const gamesSectionLabel = getGamesSectionLabel(gameUnitLabel);

  useEffect(() => {
    if (!notesOpen || !notesTextareaRef.current) {
      return;
    }

    resizeNotesTextarea(notesTextareaRef.current);
  }, [notesOpen, currentSession?.notes]);

  const handleEndSession = () => {
    const frozenSnapshot = freezeSession(tableName);

    if (!frozenSnapshot) {
      return;
    }

    setCompletionSession(frozenSnapshot);
    setDiscountInput("");
    setPaymentStatus("Paid");
    setShowConfirm(false);
    setShowAddItemSheet(false);
    setShowSplitModeConfirm(false);
    setShowExitSplitModeConfirm(false);
    setShowLapConfirm(false);
    setPlayerCheckoutId(null);
    setPlayerDiscountInput("");
    setPlayerPaymentStatus("Paid");
    setShowCompletionSheet(true);
  };

  const handleDone = () => {
    if (completionSession) {
      const completedBilling = getCompletedBilling(completionSession, discountInput);
      const finalizedSplitMode = completionSession.splitMode
        ? finalizeRemainingSplitPlayers(
            completionSession.splitMode,
            extraPriceMap,
            paymentStatus,
            completionSession.endedAt,
          )
        : null;
      const splitSnapshot = finalizedSplitMode
        ? buildCompletedSplitSnapshot({
            completedSession: completionSession,
            splitMode: finalizedSplitMode,
            extraMenuItems,
            extraPriceMap,
            subtotal: completedBilling.subtotal,
            discount: completedBilling.discount,
            payableTotal: completedBilling.payableTotal,
            paymentStatus,
          })
        : undefined;

      finalizeSession(tableName, {
        ...completionSession,
        splitMode: finalizedSplitMode,
        ...(finalizedSplitMode
          ? {
              isSplitMode: true,
              splitSnapshot,
            }
          : {}),
        ...completedBilling,
        grandTotal: completedBilling.payableTotal,
        paymentStatus,
      });
    }

    setShowConfirm(false);
    setShowCompletionSheet(false);
    setShowAddItemSheet(false);
    setShowSplitModeConfirm(false);
    setShowExitSplitModeConfirm(false);
    setShowLapConfirm(false);
    setPlayerCheckoutId(null);
    setPlayerDiscountInput("");
    setPlayerPaymentStatus("Paid");
    setDiscountInput("");
    setPaymentStatus("Paid");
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
  const splitExtraEntries = splitMode
    ? splitMode.extraLineItems
        .map((lineItem) => {
          const item = extraMenuItems.find((menuItem) => menuItem.id === lineItem.itemId);

          if (!item || lineItem.quantity <= 0) {
            return null;
          }

          return {
            lineItem,
            item,
          };
        })
        .filter((entry): entry is { lineItem: SplitExtraLineItem; item: ExtraMenuItem } => entry !== null)
    : [];
  const splitGameEntries: SplitModeGameEntry[] = splitMode?.gameEntries ?? [];
  const activeSplitPlayers = splitMode
    ? splitMode.players.filter((player) => !player.closedBill)
    : [];
  const playerTotals = splitMode
    ? splitMode.players.map((player) => {
        const bill = getSplitPlayerBill(
          player,
          splitMode.extraLineItems,
          splitGameEntries,
          extraPriceMap,
        );

        return {
          player,
          gameBalance: bill.gameAmount,
          extrasTotal: bill.extrasAmount,
          total: bill.payableTotal,
          subtotal: bill.subtotal,
          discount: bill.discount,
          paymentStatus: bill.paymentStatus,
          closedAt: bill.closedAt,
        };
      })
    : [];
  const playerCheckoutTotal = playerCheckoutId
    ? playerTotals.find(({ player }) => player.id === playerCheckoutId && !player.closedBill) ?? null
    : null;
  const playerCheckoutDiscount = playerCheckoutTotal
    ? getValidatedDiscount(playerDiscountInput, playerCheckoutTotal.subtotal)
    : 0;
  const playerCheckoutPayableTotal = playerCheckoutTotal
    ? playerCheckoutTotal.subtotal - playerCheckoutDiscount
    : 0;

  if (showCompletionSheet) {
    if (!completionSession) {
      return null;
    }

    const completedBilling = getCompletedBilling(completionSession, discountInput);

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
              <BillRow label="Subtotal" value={formatCurrency(completedBilling.subtotal)} />
              <div className="flex min-w-0 items-center justify-between gap-3 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                <span className="min-w-0 flex-1 text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">
                  Discount
                </span>
                <label className="flex h-10 w-32 max-w-[58%] min-w-0 shrink-0 items-center justify-end rounded-2xl border border-white/10 bg-black/18 px-3 text-lg font-semibold tracking-tight text-[#e8d9a6] focus-within:border-[#d4af37]/60 sm:text-2xl">
                  <span aria-hidden="true">₹</span>
                  <input
                    className="min-w-0 flex-1 bg-transparent text-right text-inherit outline-none placeholder:text-[#6d736a]"
                    inputMode="decimal"
                    placeholder="0"
                    value={discountInput}
                    onBlur={() => {
                      if (discountInput === "") {
                        return;
                      }

                      setDiscountInput(String(completedBilling.discount));
                    }}
                    onChange={(event) => {
                      const nextDiscount = event.target.value;

                      if (nextDiscount === "") {
                        setDiscountInput("");
                        return;
                      }

                      if (!/^\d*\.?\d*$/.test(nextDiscount)) {
                        return;
                      }

                      const parsedDiscount = Number(nextDiscount);

                      if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0) {
                        return;
                      }

                      setDiscountInput(parsedDiscount > completedBilling.subtotal ? String(completedBilling.subtotal) : nextDiscount);
                    }}
                    aria-label="Discount amount"
                  />
                </label>
              </div>
              <BillRow
                label="Payable Total"
                value={formatCurrency(completedBilling.payableTotal)}
                prominent
              />
              <div className="rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                <p className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">
                  Payment Status
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-white/8 bg-black/18 p-1">
                  {(["Paid", "Pending"] as PaymentStatus[]).map((status) => {
                    const selected = paymentStatus === status;

                    return (
                      <button
                        key={status}
                        type="button"
                        className={`h-10 rounded-[0.95rem] px-3 text-sm font-semibold transition-all duration-200 active:scale-[0.985] ${
                          selected
                            ? "bg-[#d4af37] text-[#10110d]"
                            : "text-[#e8d9a6] hover:bg-white/[0.04]"
                        }`}
                        onClick={() => setPaymentStatus(status)}
                        aria-pressed={selected}
                      >
                        {status}
                      </button>
                    );
                  })}
                </div>
              </div>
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

  const extrasSectionHasItems = splitMode ? splitExtraEntries.length > 0 : extrasEntries.length > 0;
  const splitModeEnabled = splitMode !== null;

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

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (splitModeEnabled) {
                  setShowExitSplitModeConfirm(true);
                  return;
                }

                setShowSplitModeConfirm(true);
              }}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-200 active:scale-[0.98] [&>span:last-child]:hidden ${
                splitModeEnabled
                  ? "border-[#d4af37]/55 bg-[#d4af37]/14 text-[#d4af37] shadow-[0_10px_24px_rgba(212,175,55,0.12)]"
                  : "border-white/10 bg-white/[0.04] text-[#f5f1e8]"
              }`}
              aria-label={splitModeEnabled ? "Exit Split Mode" : "Enter Split Mode"}
              aria-pressed={splitModeEnabled}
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
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span className="hidden">Split Mode</span>
              <span
                className={`hidden ${
                  splitModeEnabled
                    ? "border-[#d4af37]/50 bg-[#d4af37]/35"
                    : "border-white/10 bg-black/18"
                }`}
                aria-hidden="true"
              >
                <span
                  className={`absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-transform duration-200 ${
                    splitModeEnabled
                      ? "translate-x-[1.05rem] bg-[#d4af37]"
                      : "translate-x-1 bg-[#8f9688]"
                  }`}
                />
              </span>
              <span aria-hidden="true">👥</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-[#f5f1e8] transition-all duration-200 active:scale-[0.98]"
              aria-label="Close session details"
            >
              <span className="text-2xl leading-none">×</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {sessionPaused ? (
            <div className="mb-4 inline-flex rounded-full border border-[#d4af37]/20 bg-[#d4af37]/10 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-[#e8d9a6] uppercase">
              Paused
            </div>
          ) : null}

          <div className="grid gap-2.5 sm:gap-3">
            {splitMode ? (
              <div className="rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                <div className="flex min-w-0 items-center justify-between gap-3">
                  <span className="min-w-0 flex-1 text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">
                    Timer
                  </span>
                  <div className="text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">
                    {formatDuration(sessionMetrics.elapsedSeconds)}
                  </div>
                </div>
                <div className="mt-2 flex justify-center">
                  <button
                    type="button"
                    className="inline-flex h-7 shrink-0 items-center justify-center rounded-full border border-[#d4af37]/40 bg-[#d4af37]/8 px-2.5 text-[10px] font-semibold tracking-wide text-[#e8d9a6] transition-all duration-200 active:scale-[0.985] disabled:border-white/10 disabled:text-[#6d736a]"
                    onClick={() => setShowLapConfirm(true)}
                    disabled={activeSplitPlayers.length < 2}
                  >
                    End {gameUnitLabel}
                  </button>
                </div>
              </div>
            ) : (
              <BillRow label="Timer" value={formatDuration(sessionMetrics.elapsedSeconds)} />
            )}
            <BillRow label="Game Bill" value={formatCurrency(gameBill)} />
            <BillRow label="Total Bill" value={formatCurrency(totalBill)} prominent />
          </div>

          {splitMode ? (
            <div className="mt-4 overflow-hidden rounded-[1.5rem] border border-white/8 bg-white/[0.04] sm:mt-5">
              <button
                type="button"
                className="flex min-h-12 w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors duration-200 hover:bg-white/[0.02] sm:min-h-[3.25rem] sm:px-5"
                onClick={() => setPlayersOpen((current) => !current)}
                aria-expanded={playersOpen}
              >
                <span className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">
                  Players {playersOpen ? "▲" : "▼"}
                </span>
                <span className="text-xs font-semibold tracking-[0.16em] text-[#e8d9a6] uppercase">
                  {splitMode.players.length}
                </span>
              </button>

              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  playersOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div
                  className={`min-h-0 overflow-hidden px-4 sm:px-5 ${
                    playersOpen ? "pb-3 sm:pb-4" : "h-0 pb-0"
                  }`}
                >
                  <div className="space-y-2">
                    {playerTotals.map(({ player, gameBalance, extrasTotal, total, paymentStatus, closedAt }) => (
                      <div
                        key={player.id}
                        className="rounded-2xl border border-white/8 bg-black/18 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex min-w-0 items-center justify-between gap-2.5">
                            <label className="min-w-0 flex-1">
                              <span className="sr-only">Player name</span>
                              <input
                                className="h-8 w-full bg-transparent text-sm font-semibold text-[#f5f1e8] outline-none placeholder:text-[#6d736a] focus:text-[#e8d9a6]"
                                value={player.name}
                                onChange={(event) =>
                                  updateSplitPlayerName(tableName, player.id, event.target.value)
                                }
                                placeholder="Player name"
                              />
                            </label>
                            {!closedAt ? (
                              <button
                                type="button"
                                className="inline-flex h-7 shrink-0 items-center justify-center rounded-full border border-[#d4af37]/40 bg-[#d4af37]/8 px-2.5 text-[9px] font-semibold tracking-wide text-[#e8d9a6] transition-all duration-200 active:scale-[0.985]"
                                onClick={() => {
                                  setPlayerCheckoutId(player.id);
                                  setPlayerDiscountInput("");
                                  setPlayerPaymentStatus("Paid");
                                }}
                              >
                                End Player
                              </button>
                            ) : null}
                          </div>

                          {closedAt ? (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#aeb4a5] uppercase">
                                Closed
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] uppercase ${
                                  paymentStatus === "Paid"
                                    ? "border-[#d4af37]/30 bg-[#d4af37]/10 text-[#e8d9a6]"
                                    : "border-[#d84b43]/35 bg-[#d84b43]/10 text-[#f4b4ae]"
                                }`}
                              >
                                {paymentStatus}
                              </span>
                            </div>
                          ) : null}
                        </div>

                        <div className="mt-2 space-y-1.5 border-t border-white/8 pt-2">
                          <div className="flex items-center justify-between gap-4 text-xs">
                            <span className="font-medium tracking-[0.12em] text-[#8f9688] uppercase">
                              Game
                            </span>
                            <span className="font-semibold text-[#f5f1e8]">
                              {formatCurrency(gameBalance)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-4 text-xs">
                            <span className="font-medium tracking-[0.12em] text-[#8f9688] uppercase">
                              Extras
                            </span>
                            <span className="font-semibold text-[#f5f1e8]">
                              {formatCurrency(extrasTotal)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-4 text-[13px]">
                            <span className="font-semibold tracking-[0.12em] text-[#8f9688] uppercase">
                              Total
                            </span>
                            <span className="font-semibold tracking-tight text-[#e8d9a6]">
                              {formatCurrency(total)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[#d4af37]/70 bg-transparent px-5 text-sm font-semibold tracking-wide text-[#e8d9a6] transition-all duration-200 active:scale-[0.985] sm:h-12"
                      onClick={() => addSplitPlayer(tableName)}
                    >
                      + Add Player
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {splitMode ? (
            <div className="mt-4 overflow-hidden rounded-[1.5rem] border border-white/8 bg-white/[0.04] sm:mt-5">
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
                  {splitGameEntries.length}
                </span>
              </button>

              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  gamesOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div
                  className={`min-h-0 overflow-hidden px-4 sm:px-5 ${
                    gamesOpen ? "pb-3 sm:pb-4" : "h-0 pb-0"
                  }`}
                >
                  <div className="space-y-2">
                    {splitGameEntries.map((gameEntry) => {
                      const winnerPlayer = splitMode.players.find(
                        (player) => player.id === gameEntry.winnerPlayerId,
                      );
                      const payerPlayer = gameEntry.payerPlayerId
                        ? splitMode.players.find((player) => player.id === gameEntry.payerPlayerId)
                        : null;
                      const winnerOptions = winnerPlayer && !activeSplitPlayers.some((player) => player.id === winnerPlayer.id)
                        ? [...activeSplitPlayers, winnerPlayer]
                        : activeSplitPlayers;
                      const payerBaseOptions = activeSplitPlayers.filter(
                        (player) => player.id !== gameEntry.winnerPlayerId,
                      );
                      const payerOptions = payerPlayer && !payerBaseOptions.some((player) => player.id === payerPlayer.id)
                        ? [...payerBaseOptions, payerPlayer]
                        : payerBaseOptions;

                      return (
                        <div
                          key={gameEntry.id}
                          className="rounded-2xl border border-white/8 bg-black/18 px-3.5 py-2.5"
                        >
                          <div className="flex items-center justify-between gap-4">
                            <p className="text-sm font-semibold text-[#f5f1e8]">
                              {gameUnitLabel} {gameEntry.number}
                            </p>
                            <span className="text-sm font-semibold tracking-tight text-[#e8d9a6]">
                              {formatDuration(gameEntry.durationSeconds ?? 0)}
                            </span>
                          </div>

                          <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            <label className="block">
                              <span className="text-[10px] font-medium tracking-[0.14em] text-[#8f9688] uppercase">
                                Winner
                              </span>
                              <select
                                className="mt-1 h-9 w-full rounded-2xl border border-white/10 bg-[#08110d] px-3 text-xs font-semibold text-[#e8d9a6] outline-none transition-colors focus:border-[#d4af37]/60"
                                value={gameEntry.winnerPlayerId}
                                onChange={(event) =>
                                  updateSplitGameEntry(tableName, gameEntry.id, {
                                    winnerPlayerId: event.target.value,
                                  })
                                }
                              >
                                {winnerOptions.map((player) => (
                                  <option key={player.id} value={player.id}>
                                    {player.name || "Unnamed Player"}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <label className="block">
                              <span className="text-[10px] font-medium tracking-[0.14em] text-[#8f9688] uppercase">
                                Pays
                              </span>
                              <select
                                className="mt-1 h-9 w-full rounded-2xl border border-white/10 bg-[#08110d] px-3 text-xs font-semibold text-[#e8d9a6] outline-none transition-colors focus:border-[#d4af37]/60 disabled:text-[#8f9688]"
                                value={gameEntry.payerPlayerId ?? ""}
                                disabled={activeSplitPlayers.length <= 2}
                                onChange={(event) =>
                                  updateSplitGameEntry(tableName, gameEntry.id, {
                                    payerPlayerId: event.target.value || null,
                                  })
                                }
                              >
                                <option value="">Select payer</option>
                                {payerOptions.map((player) => (
                                  <option key={player.id} value={player.id}>
                                    {player.name || "Unnamed Player"}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-4 border-t border-white/8 pt-2">
                            <span className="text-[10px] font-medium tracking-[0.14em] text-[#8f9688] uppercase">
                              Cost
                            </span>
                            <span className="text-sm font-semibold tracking-tight text-[#e8d9a6]">
                              {formatCurrency(gameEntry.cost ?? 0)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className="mt-4 rounded-[1.5rem] border border-white/8 bg-white/[0.04] px-4 py-3 sm:mt-5 sm:px-5 sm:py-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold tracking-[0.2em] text-[#d4af37] uppercase">
                Extras
              </span>
              <span className="text-right text-lg font-semibold tracking-tight text-[#e8d9a6] sm:text-2xl">
                {formatCurrency(extrasBill)}
              </span>
            </div>

            {extrasSectionHasItems ? (
              <div className="mt-3 space-y-2.5 sm:mt-4 sm:space-y-3">
                {(splitMode ? splitExtraEntries : extrasEntries).map((entry) => {
                  if (splitMode) {
                    const { lineItem, item } = entry as { lineItem: SplitExtraLineItem; item: ExtraMenuItem };
                    const assignedTo = lineItem.assignedToPlayerId;
                    const assignedPlayer = splitMode.players.find((player) => player.id === assignedTo);
                    const assignedPlayerClosed = Boolean(assignedPlayer?.closedBill);

                    return (
                      <div
                        key={lineItem.id}
                        className="rounded-2xl border border-white/8 bg-black/18 px-4 py-3"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#f5f1e8]">{item.name}</p>
                            <label className="mt-2 block">
                              <span className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase">
                                Assigned to
                              </span>
                              <select
                                className="mt-1 h-10 w-full rounded-2xl border border-white/10 bg-[#08110d] px-3 text-sm font-semibold text-[#e8d9a6] outline-none transition-colors focus:border-[#d4af37]/60 disabled:text-[#8f9688]"
                                value={assignedTo}
                                disabled={assignedPlayerClosed}
                                onChange={(event) =>
                                  updateSplitExtraAssignment(tableName, lineItem.id, event.target.value)
                                }
                              >
                                {(assignedPlayerClosed && assignedPlayer ? [assignedPlayer] : activeSplitPlayers).map((player) => (
                                  <option key={player.id} value={player.id}>
                                    {player.name || "Unnamed Player"}
                                  </option>
                                ))}
                              </select>
                            </label>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-lg font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.96] sm:h-11 sm:w-11 sm:text-xl"
                              onClick={() => decrementSplitExtraItem(tableName, lineItem.id)}
                              aria-label={`Decrease ${item.name}`}
                              disabled={assignedPlayerClosed}
                            >
                              -
                            </button>

                            <span className="min-w-7 text-center text-sm font-semibold text-[#e8d9a6] sm:min-w-8 sm:text-base">
                              {lineItem.quantity}
                            </span>

                            <button
                              type="button"
                              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#d4af37]/65 bg-[#d4af37]/10 text-lg font-semibold text-[#e8d9a6] transition-all duration-200 active:scale-[0.96] sm:h-11 sm:w-11 sm:text-xl"
                              onClick={() => addSplitExtraItem(tableName, item.id, lineItem.assignedToPlayerId)}
                              aria-label={`Increase ${item.name}`}
                              disabled={assignedPlayerClosed}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const { item, quantity } = entry as { item: ExtraMenuItem; quantity: number };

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
                  className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[#d4af37]/70 bg-transparent px-5 text-sm font-semibold tracking-wide text-[#e8d9a6] transition-all duration-200 active:scale-[0.985] disabled:border-white/10 disabled:text-[#6d736a] sm:h-12"
                  onClick={() => setShowAddItemSheet(true)}
                  disabled={splitModeEnabled && activeSplitPlayers.length === 0}
                >
                  Add Item
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-full border border-[#d4af37]/70 bg-transparent px-5 text-sm font-semibold tracking-wide text-[#e8d9a6] transition-all duration-200 active:scale-[0.985] disabled:border-white/10 disabled:text-[#6d736a] sm:mt-4 sm:h-12"
                onClick={() => setShowAddItemSheet(true)}
                disabled={splitModeEnabled && activeSplitPlayers.length === 0}
              >
                Add Item
              </button>
            )}
          </div>

          <div className="mt-4 overflow-hidden rounded-[1.5rem] border border-white/8 bg-white/[0.04] sm:mt-5">
            <button
              type="button"
              className="flex min-h-12 w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors duration-200 hover:bg-white/[0.02] sm:min-h-[3.25rem] sm:px-5"
              onClick={() => setNotesOpen((current) => !current)}
              aria-expanded={notesOpen}
            >
              <span className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">
                Notes {notesOpen ? "▲" : "▼"}
              </span>
            </button>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                notesOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div
                className={`min-h-0 overflow-hidden px-4 sm:px-5 ${
                  notesOpen ? "pb-3 sm:pb-4" : "h-0 pb-0"
                }`}
              >
                <textarea
                  ref={notesTextareaRef}
                  rows={1}
                  className="h-11 max-h-40 w-full resize-none rounded-2xl border border-white/10 bg-black/18 px-4 py-2.5 text-sm leading-6 text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60 sm:text-base"
                  value={currentSession.notes}
                  onChange={(event) => {
                    resizeNotesTextarea(event.currentTarget);
                    updateSessionNotes(tableName, event.target.value);
                  }}
                  placeholder="Customer name, remarks, agreements..."
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full border border-[#d4af37]/70 bg-transparent px-5 text-sm font-semibold tracking-wide text-[#e8d9a6] transition-all duration-200 active:scale-[0.985] sm:mt-5 sm:h-12"
            onClick={() => {
              if (sessionPaused) {
                resumeSession(tableName);
                return;
              }

              pauseSession(tableName);
            }}
          >
            {sessionPaused ? "Resume" : "Pause"}
          </button>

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

        {showSplitModeConfirm ? (
          <div className="absolute inset-0 flex items-end justify-center rounded-[1.75rem] bg-black/72 px-4 pb-4 pt-4 sm:items-center sm:pb-6 sm:pt-6">
            <div className="w-full rounded-[1.5rem] border border-white/10 bg-[#09120f] px-5 py-4 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-w-md sm:py-5">
              <h3 className="text-lg font-semibold text-[#f5f1e8]">Enter Split Mode?</h3>
              <p className="mt-2 text-sm leading-6 text-[#aeb4a5]">
                Existing game bill and current extras will be assigned to Player 1.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                  onClick={() => setShowSplitModeConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[#d4af37] px-4 text-sm font-semibold text-[#10110d] transition-all duration-200 active:scale-[0.985]"
                  onClick={() => {
                    enableSplitMode(tableName, gameBill);
                    setPlayersOpen(true);
                    setShowSplitModeConfirm(false);
                  }}
                >
                  Continue
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {showExitSplitModeConfirm ? (
          <div className="absolute inset-0 flex items-end justify-center rounded-[1.75rem] bg-black/72 px-4 pb-4 pt-4 sm:items-center sm:pb-6 sm:pt-6">
            <div className="w-full rounded-[1.5rem] border border-white/10 bg-[#09120f] px-5 py-4 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-w-md sm:py-5">
              <h3 className="text-lg font-semibold text-[#f5f1e8]">Exit Split Mode?</h3>
              <p className="mt-2 text-sm leading-6 text-[#aeb4a5]">
                This will remove split mode players and return the session to normal billing.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                  onClick={() => setShowExitSplitModeConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[#d84b43] px-4 text-sm font-semibold text-white transition-all duration-200 active:scale-[0.985]"
                  onClick={() => {
                    disableSplitMode(tableName);
                    setPlayersOpen(false);
                    setShowExitSplitModeConfirm(false);
                  }}
                >
                  Exit Split Mode
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {showLapConfirm ? (
          <div className="absolute inset-0 flex items-end justify-center rounded-[1.75rem] bg-black/72 px-4 pb-4 pt-4 sm:items-center sm:pb-6 sm:pt-6">
            <div className="w-full rounded-[1.5rem] border border-white/10 bg-[#09120f] px-5 py-4 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:max-w-md sm:py-5">
              <h3 className="text-lg font-semibold text-[#f5f1e8]">End {gameUnitLabel}?</h3>
              <p className="mt-2 text-sm leading-6 text-[#aeb4a5]">
                This will record the current {gameUnitLabel.toLowerCase()} duration and start the next {gameUnitLabel.toLowerCase()}.
              </p>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                  onClick={() => setShowLapConfirm(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-[#d4af37] px-4 text-sm font-semibold text-[#10110d] transition-all duration-200 active:scale-[0.985]"
                  onClick={() => {
                    addSplitGameEntry(tableName);
                    setGamesOpen(true);
                    setShowLapConfirm(false);
                  }}
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {playerCheckoutTotal ? (
          <div className="absolute inset-0 flex items-end justify-center rounded-[1.75rem] bg-black/72 px-4 pb-4 pt-4 sm:items-center sm:pb-6 sm:pt-6">
            <div className="flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-[1.5rem] border border-white/10 bg-[#09120f] shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
              <div className="border-b border-white/8 px-5 py-4">
                <p className="text-xs font-medium tracking-[0.22em] text-[#d4af37] uppercase">
                  Player Bill
                </p>
                <h3 className="mt-2 truncate text-lg font-semibold text-[#f5f1e8]">
                  {playerCheckoutTotal.player.name || "Unnamed Player"}
                </h3>
              </div>

              <div className="overflow-y-auto px-5 py-4">
                <div className="space-y-2.5">
                  <BillRow label="Game" value={formatCurrency(playerCheckoutTotal.gameBalance)} />
                  <BillRow label="Extras" value={formatCurrency(playerCheckoutTotal.extrasTotal)} />
                  <BillRow label="Subtotal" value={formatCurrency(playerCheckoutTotal.subtotal)} />
                  <div className="flex min-w-0 items-center justify-between gap-3 rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                    <span className="min-w-0 flex-1 text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">
                      Discount
                    </span>
                    <label className="flex h-10 w-32 max-w-[58%] min-w-0 shrink-0 items-center justify-end rounded-2xl border border-white/10 bg-black/18 px-3 text-lg font-semibold tracking-tight text-[#e8d9a6] focus-within:border-[#d4af37]/60 sm:text-2xl">
                      <span aria-hidden="true">&#8377;</span>
                      <input
                        className="min-w-0 flex-1 bg-transparent text-right text-inherit outline-none placeholder:text-[#6d736a]"
                        inputMode="decimal"
                        placeholder="0"
                        value={playerDiscountInput}
                        onBlur={() => {
                          if (playerDiscountInput === "") {
                            return;
                          }

                          setPlayerDiscountInput(String(playerCheckoutDiscount));
                        }}
                        onChange={(event) => {
                          const nextDiscount = event.target.value;

                          if (nextDiscount === "") {
                            setPlayerDiscountInput("");
                            return;
                          }

                          if (!/^\d*\.?\d*$/.test(nextDiscount)) {
                            return;
                          }

                          const parsedDiscount = Number(nextDiscount);

                          if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0) {
                            return;
                          }

                          setPlayerDiscountInput(
                            parsedDiscount > playerCheckoutTotal.subtotal
                              ? String(playerCheckoutTotal.subtotal)
                              : nextDiscount,
                          );
                        }}
                        aria-label="Player discount amount"
                      />
                    </label>
                  </div>
                  <BillRow
                    label="Payable Total"
                    value={formatCurrency(playerCheckoutPayableTotal)}
                    prominent
                  />
                  <div className="rounded-[1.25rem] border border-white/8 bg-white/[0.04] px-4 py-3">
                    <p className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-xs sm:tracking-[0.18em]">
                      Payment Status
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border border-white/8 bg-black/18 p-1">
                      {(["Paid", "Pending"] as PaymentStatus[]).map((status) => {
                        const selected = playerPaymentStatus === status;

                        return (
                          <button
                            key={status}
                            type="button"
                            className={`h-10 rounded-[0.95rem] px-3 text-sm font-semibold transition-all duration-200 active:scale-[0.985] ${
                              selected
                                ? "bg-[#d4af37] text-[#10110d]"
                                : "text-[#e8d9a6] hover:bg-white/[0.04]"
                            }`}
                            onClick={() => setPlayerPaymentStatus(status)}
                            aria-pressed={selected}
                          >
                            {status}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
                    onClick={() => {
                      setPlayerCheckoutId(null);
                      setPlayerDiscountInput("");
                      setPlayerPaymentStatus("Paid");
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-12 items-center justify-center rounded-full bg-[#d4af37] px-4 text-sm font-semibold text-[#10110d] transition-all duration-200 active:scale-[0.985]"
                    onClick={() => {
                      closeSplitPlayer(tableName, playerCheckoutTotal.player.id, {
                        gameAmount: playerCheckoutTotal.gameBalance,
                        extrasAmount: playerCheckoutTotal.extrasTotal,
                        subtotal: playerCheckoutTotal.subtotal,
                        discount: playerCheckoutDiscount,
                        payableTotal: playerCheckoutPayableTotal,
                        paymentStatus: playerPaymentStatus,
                      });
                      setPlayerCheckoutId(null);
                      setPlayerDiscountInput("");
                      setPlayerPaymentStatus("Paid");
                    }}
                  >
                    End Player
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {showAddItemSheet && splitMode ? (
          <SplitExtraPickerSheet
            menuItems={activeExtraMenuItems}
            players={activeSplitPlayers}
            onPick={(itemName, playerId) => {
              addSplitExtraItem(tableName, itemName, playerId);
              setShowAddItemSheet(false);
            }}
            onClose={() => setShowAddItemSheet(false)}
          />
        ) : null}

        {showAddItemSheet && !splitMode ? (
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
