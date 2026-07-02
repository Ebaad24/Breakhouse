import type { TableName } from "./home";
import type { ExtraItemName } from "./extras";

export type SessionStatus = "available" | "occupied";
export type PaymentStatus = "Paid" | "Pending";

export type TableExtras = Partial<Record<ExtraItemName, number>>;

export type CompletedExtraItem = {
  name: ExtraItemName;
  quantity: number;
  price: number;
  total: number;
};

export type PauseHistoryEntry = {
  pausedAt: number;
  resumedAt: number;
  durationSeconds: number;
};

export type TableSession = {
  sessionId: string;
  tableName: TableName;
  startedAt: number;
  ratePerMinute: number;
  endedAt: number | null;
  extras: TableExtras;
  notes: string;
  pausedAt: number | null;
  pauseHistory: PauseHistoryEntry[];
};

export type CompletedSession = TableSession & {
  endedAt: number;
  date: number;
  status: "Closed";
  durationSeconds: number;
  totalSeconds: number;
  gameBill: number;
  tableCharges: number;
  extrasPurchased: CompletedExtraItem[];
  extrasTotal: number;
  foodTotal: number;
  subtotal: number;
  discount: number;
  payableTotal: number;
  grandTotal: number;
  paymentStatus: PaymentStatus;
};

export type TableSessionMap = Record<TableName, TableSession | null>;

export type SessionHistoryEntry = CompletedSession;
