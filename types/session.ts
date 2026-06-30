import type { TableName } from "./home";
import type { ExtraItemName } from "./extras";

export type SessionStatus = "available" | "occupied";

export type TableExtras = Partial<Record<ExtraItemName, number>>;

export type TableSession = {
  tableName: TableName;
  startedAt: number;
  ratePerMinute: number;
  endedAt: number | null;
  extras: TableExtras;
};

export type CompletedSession = TableSession & {
  endedAt: number;
  totalSeconds: number;
  tableCharges: number;
  extrasTotal: number;
  foodTotal: number;
  grandTotal: number;
};

export type TableSessionMap = Record<TableName, TableSession | null>;

export type SessionHistoryEntry = CompletedSession;
