export type LogCardEntry = {
  id: string;
  tableName: string;
  startedAtLabel: string;
  endedAtLabel: string;
  gameBill: string;
  extrasBill: string;
  totalBill: string;
};

export type LogDateGroup = {
  dateLabel: string;
  entries: LogCardEntry[];
};