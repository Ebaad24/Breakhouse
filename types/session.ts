import type { TableName } from "./home";

export type SessionStatus = "available" | "occupied";

export type TableSession = {
  tableName: TableName;
  startedAt: number;
  ratePerMinute: number;
};

export type CompletedSession = TableSession & {
  endedAt: number;
  totalSeconds: number;
  tableCharges: number;
  foodTotal: number;
  grandTotal: number;
};

export type TableSessionMap = Record<TableName, TableSession | null>;

export type SessionHistoryEntry = CompletedSession;
