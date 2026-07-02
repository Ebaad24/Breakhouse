import type { TableName } from "../types/home";
import type { PauseHistoryEntry, TableExtras } from "../types/session";
import type { ExtraMenuItem } from "../types/extras";

const tableRates: Record<TableName, number> = {
  "Pool 1": 3.5,
  "Pool 2": 3.5,
  "Snooker 1": 5,
  "Snooker 2": 6,
};

export function getTableRate(tableName: TableName) {
  return tableRates[tableName];
}

export function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export function formatCurrency(amount: number) {
  return `₹${amount.toFixed(2)}`;
}

export function calculatePauseDurationSeconds(pausedAt: number, resumedAt: number) {
  return Math.max(0, Math.floor((resumedAt - pausedAt) / 1000));
}

export function calculatePausedSeconds(
  pauseHistory: PauseHistoryEntry[] = [],
  activePausedAt: number | null = null,
  now: number = Date.now(),
) {
  const completedPausedSeconds = pauseHistory.reduce(
    (total, pause) => total + pause.durationSeconds,
    0,
  );
  const activePausedSeconds = activePausedAt === null ? 0 : calculatePauseDurationSeconds(activePausedAt, now);

  return completedPausedSeconds + activePausedSeconds;
}

export function calculateRunningCharge(
  startedAt: number,
  ratePerMinute: number,
  now: number,
  pauseHistory: PauseHistoryEntry[] = [],
  activePausedAt: number | null = null,
) {
  const billedMinutes = Math.floor(calculateElapsedSeconds(startedAt, now, pauseHistory, activePausedAt) / 60);
  return billedMinutes * ratePerMinute;
}

export function calculateElapsedSeconds(
  startedAt: number,
  now: number,
  pauseHistory: PauseHistoryEntry[] = [],
  activePausedAt: number | null = null,
) {
  const rawElapsedSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return Math.max(0, rawElapsedSeconds - calculatePausedSeconds(pauseHistory, activePausedAt, now));
}

export function calculateTableCharge(startedAt: number, ratePerMinute: number, now: number) {
  return calculateRunningCharge(startedAt, ratePerMinute, now);
}

export function buildExtraPriceMap(extraMenuItems: ExtraMenuItem[]) {
  return extraMenuItems.reduce<Record<string, number>>((priceMap, item) => {
    priceMap[item.id] = item.price;
    return priceMap;
  }, {});
}

export function getExtraItemPrice(itemId: string, extraPrices: Record<string, number>) {
  return extraPrices[itemId] ?? 0;
}

export function calculateExtrasTotal(extras: TableExtras, extraPrices: Record<string, number>) {
  return Object.entries(extras).reduce((total, [itemName, quantity]) => {
    if (!quantity) {
      return total;
    }

    return total + getExtraItemPrice(itemName, extraPrices) * quantity;
  }, 0);
}
