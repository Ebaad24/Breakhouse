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

export type SplitPlayerClosedBill = {
  closedAt: number;
  gameAmount: number;
  extrasAmount: number;
  subtotal: number;
  discount: number;
  payableTotal: number;
  paymentStatus: PaymentStatus;
};

export type SplitModePlayer = {
  id: string;
  name: string;
  joinedAt?: number;
  openingGameBalance: number;
  openingExtras: TableExtras;
  closedBill?: SplitPlayerClosedBill;
};

export type SplitExtraLineItem = {
  id: string;
  itemId: ExtraItemName;
  assignedToPlayerId: string;
  quantity: number;
};

export type SplitModeGameEntry = {
  id: string;
  number: number;
  winnerPlayerId: string;
  payerPlayerId: string | null;
  startedAt: number;
  endedAt: number | null;
  durationSeconds?: number;
  cost: number | null;
};

export type SplitModeState = {
  enabledAt: number;
  players: SplitModePlayer[];
  extraLineItems: SplitExtraLineItem[];
  gameEntries?: SplitModeGameEntry[];
};

export type CompletedSplitPlayerExtra = {
  itemId: ExtraItemName;
  name: string;
  unitPrice: number;
  quantity: number;
  total: number;
  assignedPlayerId: string;
};

export type CompletedSplitPlayerSnapshot = {
  id: string;
  name: string;
  status: "Completed" | "Checked Out";
  joinedAt: number;
  checkoutAt: number | null;
  openingBalance: number;
  gameCharges: number;
  extras: CompletedSplitPlayerExtra[];
  extrasTotal: number;
  subtotal: number;
  discount: number;
  payableTotal: number;
  paymentStatus: PaymentStatus;
};

export type CompletedSplitGameSnapshot = {
  id: string;
  number: number;
  startedAt: number;
  endedAt: number | null;
  durationSeconds: number;
  cost: number;
  winnerPlayerId: string;
  winnerName: string;
  payerPlayerId: string | null;
  payerName: string | null;
};

export type CompletedSplitModeSnapshot = {
  splitMode: true;
  enabledAt: number;
  tableName: TableName;
  startedAt: number;
  endedAt: number;
  totalSeconds: number;
  pauseHistory: PauseHistoryEntry[];
  notes: string;
  gameBill: number;
  extrasTotal: number;
  subtotal: number;
  discount: number;
  payableTotal: number;
  paymentStatus: PaymentStatus;
  players: CompletedSplitPlayerSnapshot[];
  games: CompletedSplitGameSnapshot[];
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
  splitMode: SplitModeState | null;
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
  isSplitMode?: boolean;
  splitSnapshot?: CompletedSplitModeSnapshot;
};

export type TableSessionMap = Record<TableName, TableSession | null>;

export type SessionHistoryEntry = CompletedSession;
