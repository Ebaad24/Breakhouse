import type { LogDateGroup } from "../types/logs";

export const sampleLogGroups: LogDateGroup[] = [
  {
    dateLabel: "30 June 2026",
    entries: [
      {
        id: "pool-1-30-jun-1",
        tableName: "Pool 1",
        startedAtLabel: "3:15 PM",
        endedAtLabel: "4:08 PM",
        gameBill: "₹161",
        extrasBill: "₹40",
        totalBill: "₹201",
      },
      {
        id: "pool-2-30-jun-1",
        tableName: "Pool 2",
        startedAtLabel: "2:05 PM",
        endedAtLabel: "2:58 PM",
        gameBill: "₹149",
        extrasBill: "₹20",
        totalBill: "₹169",
      },
    ],
  },
  {
    dateLabel: "29 June 2026",
    entries: [
      {
        id: "pool-3-29-jun-1",
        tableName: "Pool 3",
        startedAtLabel: "6:10 PM",
        endedAtLabel: "7:01 PM",
        gameBill: "₹153",
        extrasBill: "₹60",
        totalBill: "₹213",
      },
    ],
  },
];