import type { TableName } from "../types/home";
import type { TableExtras } from "../types/session";
import { extraItemPrices } from "../data/extras";
import type { ExtraItemName } from "../types/extras";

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

export function calculateRunningCharge(startedAt: number, ratePerMinute: number, now: number) {
  const elapsedMinutes = (now - startedAt) / 60000;
  return elapsedMinutes * ratePerMinute;
}

export function calculateElapsedSeconds(startedAt: number, now: number) {
  return Math.max(0, Math.floor((now - startedAt) / 1000));
}

export function calculateTableCharge(startedAt: number, ratePerMinute: number, now: number) {
  return calculateRunningCharge(startedAt, ratePerMinute, now);
}

export function getExtraItemPrice(itemName: ExtraItemName) {
  return extraItemPrices[itemName];
}

export function calculateExtrasTotal(extras: TableExtras) {
  return Object.entries(extras).reduce((total, [itemName, quantity]) => {
    if (!quantity) {
      return total;
    }

    return total + getExtraItemPrice(itemName as ExtraItemName) * quantity;
  }, 0);
}
