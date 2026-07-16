"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { tables } from "../data/tables";
import {
  calculateElapsedSeconds,
  calculateExtrasTotal,
  calculatePauseDurationSeconds,
  calculateRunningCharge,
  buildExtraPriceMap,
} from "../lib/session";
import type { TableName } from "../types/home";
import type {
  PauseHistoryEntry,
  SessionHistoryEntry,
  SplitPlayerClosedBill,
  TableExtras,
  TableSessionMap,
} from "../types/session";
import type { ExtraMenuItem } from "../types/extras";
import { defaultExtraMenuItems } from "../data/extras";

const defaultTableRates: Record<TableName, number> = {
  "Pool 1": 3.5,
  "Pool 2": 3.5,
  "Snooker 1": 5,
  "Snooker 2": 6,
};

const defaultDashboardPin = "2580";

type SessionsContextValue = {
  sessions: TableSessionMap;
  sessionHistory: SessionHistoryEntry[];
  tableRates: Record<TableName, number>;
  extraMenuItems: ExtraMenuItem[];
  dashboardPin: string;
  now: number;
  startSession: (tableName: TableName) => void;
  addExtraItem: (tableName: TableName, itemId: string) => void;
  decrementExtraItem: (tableName: TableName, itemId: string) => void;
  updateSessionNotes: (tableName: TableName, notes: string) => void;
  pauseSession: (tableName: TableName) => void;
  resumeSession: (tableName: TableName) => void;
  enableSplitMode: (tableName: TableName, openingGameBalance: number) => void;
  disableSplitMode: (tableName: TableName) => void;
  updateSplitPlayerName: (tableName: TableName, playerId: string, name: string) => void;
  closeSplitPlayer: (
    tableName: TableName,
    playerId: string,
    bill: Omit<SplitPlayerClosedBill, "closedAt">,
  ) => void;
  addSplitPlayer: (tableName: TableName) => void;
  addSplitGameEntry: (tableName: TableName) => void;
  updateSplitGameEntry: (
    tableName: TableName,
    gameEntryId: string,
    updates: { winnerPlayerId?: string; payerPlayerId?: string | null },
  ) => void;
  addSplitExtraItem: (tableName: TableName, itemId: string, playerId: string) => void;
  decrementSplitExtraItem: (tableName: TableName, lineItemId: string) => void;
  updateSplitExtraAssignment: (tableName: TableName, lineItemId: string, playerId: string) => void;
  freezeSession: (tableName: TableName) => SessionHistoryEntry | null;
  finalizeSession: (tableName: TableName, completedSession: SessionHistoryEntry) => void;
  updateCompletedSession: (completedSession: SessionHistoryEntry) => void;
  deleteCompletedSession: (sessionId: string) => void;
  updateTableRate: (tableName: TableName, ratePerMinute: number) => void;
  addExtraMenuItem: (name: string, price: number) => void;
  updateExtraMenuItem: (itemId: string, updates: { name: string; price: number }) => void;
  deleteExtraMenuItem: (itemId: string) => void;
  updateDashboardPin: (currentPin: string, newPin: string) => boolean;
};

const SessionsContext = createContext<SessionsContextValue | null>(null);

function createInitialSessions() {
  return tables.reduce((accumulator, tableName) => {
    accumulator[tableName] = null;
    return accumulator;
  }, {} as TableSessionMap);
}

function calculatePauseOverlapSeconds(
  segmentStartedAt: number,
  segmentEndedAt: number,
  pauseHistory: PauseHistoryEntry[],
  activePausedAt: number | null,
) {
  const pauseWindows = activePausedAt === null
    ? pauseHistory
    : [
        ...pauseHistory,
        {
          pausedAt: activePausedAt,
          resumedAt: segmentEndedAt,
          durationSeconds: 0,
        },
      ];

  return pauseWindows.reduce((total, pause) => {
    const overlapStartedAt = Math.max(segmentStartedAt, pause.pausedAt);
    const overlapEndedAt = Math.min(segmentEndedAt, pause.resumedAt);
    const overlapSeconds = Math.max(0, Math.floor((overlapEndedAt - overlapStartedAt) / 1000));

    return total + overlapSeconds;
  }, 0);
}

function calculateSegmentDurationSeconds(
  segmentStartedAt: number,
  segmentEndedAt: number,
  pauseHistory: PauseHistoryEntry[],
  activePausedAt: number | null,
) {
  const rawSeconds = Math.max(0, Math.floor((segmentEndedAt - segmentStartedAt) / 1000));

  return Math.max(
    0,
    rawSeconds - calculatePauseOverlapSeconds(
      segmentStartedAt,
      segmentEndedAt,
      pauseHistory,
      activePausedAt,
    ),
  );
}

export function SessionsProvider({ children }: { children: ReactNode }) {
  const [sessions, setSessions] = useState<TableSessionMap>(createInitialSessions);
  const [sessionHistory, setSessionHistory] = useState<SessionHistoryEntry[]>([]);
  const [tableRates, setTableRates] = useState<Record<TableName, number>>(defaultTableRates);
  const [extraMenuItems, setExtraMenuItems] = useState<ExtraMenuItem[]>(defaultExtraMenuItems);
  const [dashboardPin, setDashboardPin] = useState(defaultDashboardPin);
  const [now, setNow] = useState(() => Date.now());
  const completedSessionIdsRef = useRef(new Set<string>());
  const extraPriceMap = useMemo(() => buildExtraPriceMap(extraMenuItems), [extraMenuItems]);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timerId);
  }, []);

  const startSession = useCallback((tableName: TableName) => {
    setSessions((currentSessions) => {
      if (currentSessions[tableName]) {
        return currentSessions;
      }

      return {
        ...currentSessions,
        [tableName]: {
          sessionId: crypto.randomUUID(),
          tableName,
          startedAt: Date.now(),
          ratePerMinute: tableRates[tableName],
          endedAt: null,
          extras: {},
          notes: "",
          pausedAt: null,
          pauseHistory: [],
          splitMode: null,
        },
      };
    });
  }, [tableRates]);

  const updateTableRate = useCallback((tableName: TableName, ratePerMinute: number) => {
    setTableRates((currentRates) => ({
      ...currentRates,
      [tableName]: ratePerMinute,
    }));
  }, []);

  const addExtraMenuItem = useCallback((name: string, price: number) => {
    setExtraMenuItems((currentItems) => [
      ...currentItems,
      {
        id: crypto.randomUUID(),
        name,
        price,
      },
    ]);
  }, []);

  const updateExtraMenuItem = useCallback((itemId: string, updates: { name: string; price: number }) => {
    setExtraMenuItems((currentItems) =>
      currentItems.map((item) =>
        item.id === itemId
          ? {
              ...item,
              name: updates.name,
              price: updates.price,
            }
          : item,
      ),
    );
  }, []);

  const deleteExtraMenuItem = useCallback((itemId: string) => {
    setExtraMenuItems((currentItems) =>
      currentItems.map((item) =>
        item.id === itemId
          ? {
              ...item,
              isDeleted: true,
            }
          : item,
      ),
    );
  }, []);

  const updateDashboardPin = useCallback((currentPin: string, newPin: string) => {
    if (currentPin !== dashboardPin) {
      return false;
    }

    setDashboardPin(newPin);
    return true;
  }, [dashboardPin]);

  const addExtraItem = useCallback((tableName: TableName, itemId: string) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null) {
        return currentSessions;
      }

      const currentQuantity = currentSession.extras[itemId] ?? 0;

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          extras: {
            ...currentSession.extras,
            [itemId]: currentQuantity + 1,
          },
        },
      };
    });
  }, []);

  const decrementExtraItem = useCallback((tableName: TableName, itemId: string) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null) {
        return currentSessions;
      }

      const currentQuantity = currentSession.extras[itemId] ?? 0;

      if (currentQuantity <= 1) {
        const nextExtras = { ...currentSession.extras };
        delete nextExtras[itemId];

        return {
          ...currentSessions,
          [tableName]: {
            ...currentSession,
            extras: nextExtras,
          },
        };
      }

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          extras: {
            ...currentSession.extras,
            [itemId]: currentQuantity - 1,
          },
        },
      };
    });
  }, []);

  const updateSessionNotes = useCallback((tableName: TableName, notes: string) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null) {
        return currentSessions;
      }

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          notes,
        },
      };
    });
  }, []);

  const pauseSession = useCallback((tableName: TableName) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];
      const pausedAt = currentSession?.pausedAt ?? null;

      if (!currentSession || currentSession.endedAt !== null || pausedAt !== null) {
        return currentSessions;
      }

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          pausedAt: Date.now(),
        },
      };
    });
  }, []);

  const resumeSession = useCallback((tableName: TableName) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];
      const pausedAt = currentSession?.pausedAt ?? null;
      const pauseHistory = currentSession?.pauseHistory ?? [];

      if (!currentSession || currentSession.endedAt !== null || pausedAt === null) {
        return currentSessions;
      }

      const resumedAt = Date.now();
      const pauseEntry = {
        pausedAt,
        resumedAt,
        durationSeconds: calculatePauseDurationSeconds(pausedAt, resumedAt),
      };

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          pausedAt: null,
          pauseHistory: [...pauseHistory, pauseEntry],
        },
      };
    });
  }, []);

  const enableSplitMode = useCallback((tableName: TableName, openingGameBalance: number) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || currentSession.splitMode) {
        return currentSessions;
      }

      const openingExtras: TableExtras = { ...currentSession.extras };
      const player1Id = crypto.randomUUID();
      const player2Id = crypto.randomUUID();
      const extraLineItems = Object.entries(currentSession.extras)
        .filter((entry): entry is [string, number] => typeof entry[1] === "number" && entry[1] > 0)
        .map(([itemId, quantity]) => ({
          id: crypto.randomUUID(),
          itemId,
          assignedToPlayerId: player1Id,
          quantity,
        }));

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          splitMode: {
            enabledAt: Date.now(),
            players: [
              {
                id: player1Id,
                name: "Player 1",
                joinedAt: Date.now(),
                openingGameBalance,
                openingExtras,
              },
              {
                id: player2Id,
                name: "Player 2",
                joinedAt: Date.now(),
                openingGameBalance: 0,
                openingExtras: {},
              },
            ],
            extraLineItems,
            gameEntries: [],
          },
        },
      };
    });
  }, []);

  const disableSplitMode = useCallback((tableName: TableName) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || !currentSession.splitMode) {
        return currentSessions;
      }

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          splitMode: null,
        },
      };
    });
  }, []);

  const updateSplitPlayerName = useCallback((tableName: TableName, playerId: string, name: string) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || !currentSession.splitMode) {
        return currentSessions;
      }

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          splitMode: {
            ...currentSession.splitMode,
            players: currentSession.splitMode.players.map((player) =>
              player.id === playerId ? { ...player, name } : player,
            ),
          },
        },
      };
    });
  }, []);

  const closeSplitPlayer = useCallback((
    tableName: TableName,
    playerId: string,
    bill: Omit<SplitPlayerClosedBill, "closedAt">,
  ) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || !currentSession.splitMode) {
        return currentSessions;
      }

      const player = currentSession.splitMode.players.find((item) => item.id === playerId);

      if (!player || player.closedBill) {
        return currentSessions;
      }

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          splitMode: {
            ...currentSession.splitMode,
            players: currentSession.splitMode.players.map((item) =>
              item.id === playerId
                ? {
                    ...item,
                    closedBill: {
                      ...bill,
                      closedAt: Date.now(),
                    },
                  }
                : item,
            ),
          },
        },
      };
    });
  }, []);

  const addSplitPlayer = useCallback((tableName: TableName) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || !currentSession.splitMode) {
        return currentSessions;
      }

      const nextPlayerNumber = currentSession.splitMode.players.length + 1;

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          splitMode: {
            ...currentSession.splitMode,
            players: [
              ...currentSession.splitMode.players,
              {
                id: crypto.randomUUID(),
                name: `Player ${nextPlayerNumber}`,
                joinedAt: Date.now(),
                openingGameBalance: 0,
                openingExtras: {},
              },
            ],
          },
        },
      };
    });
  }, []);

  const addSplitGameEntry = useCallback((tableName: TableName) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || !currentSession.splitMode) {
        return currentSessions;
      }

      const activePlayers = currentSession.splitMode.players.filter((player) => !player.closedBill);

      if (activePlayers.length < 2) {
        return currentSessions;
      }

      const currentGameEntries = currentSession.splitMode.gameEntries ?? [];
      const previousGameEntry = currentGameEntries.at(-1);
      const segmentStartedAt =
        previousGameEntry?.endedAt ?? previousGameEntry?.startedAt ?? currentSession.splitMode.enabledAt;
      const segmentEndedAt = Date.now();
      const durationSeconds = calculateSegmentDurationSeconds(
        segmentStartedAt,
        segmentEndedAt,
        currentSession.pauseHistory ?? [],
        currentSession.pausedAt ?? null,
      );
      const cost = Math.floor(durationSeconds / 60) * currentSession.ratePerMinute;
      const winnerPlayerId = activePlayers[0].id;
      const payerPlayerId =
        activePlayers.length === 2
          ? activePlayers.find((player) => player.id !== winnerPlayerId)?.id ?? null
          : activePlayers.find((player) => player.id !== winnerPlayerId)?.id ?? null;

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          splitMode: {
            ...currentSession.splitMode,
            gameEntries: [
              ...currentGameEntries,
              {
                id: crypto.randomUUID(),
                number: currentGameEntries.length + 1,
                winnerPlayerId,
                payerPlayerId,
                startedAt: segmentStartedAt,
                endedAt: segmentEndedAt,
                durationSeconds,
                cost,
              },
            ],
          },
        },
      };
    });
  }, []);

  const updateSplitGameEntry = useCallback((
    tableName: TableName,
    gameEntryId: string,
    updates: { winnerPlayerId?: string; payerPlayerId?: string | null },
  ) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || !currentSession.splitMode) {
        return currentSessions;
      }

      const activePlayers = currentSession.splitMode.players.filter((player) => !player.closedBill);
      const activePlayerIds = new Set(activePlayers.map((player) => player.id));
      const currentGameEntries = currentSession.splitMode.gameEntries ?? [];
      const gameEntry = currentGameEntries.find((entry) => entry.id === gameEntryId);

      if (!gameEntry) {
        return currentSessions;
      }

      const nextWinnerPlayerId = updates.winnerPlayerId ?? gameEntry.winnerPlayerId;

      if (!activePlayerIds.has(nextWinnerPlayerId)) {
        return currentSessions;
      }

      let nextPayerPlayerId =
        activePlayers.length === 2
          ? activePlayers.find((player) => player.id !== nextWinnerPlayerId)?.id ?? null
          : updates.payerPlayerId === undefined
            ? gameEntry.payerPlayerId
            : updates.payerPlayerId;

      if (nextPayerPlayerId === nextWinnerPlayerId) {
        nextPayerPlayerId = activePlayers.find((player) => player.id !== nextWinnerPlayerId)?.id ?? null;
      }

      if (nextPayerPlayerId !== null && !activePlayerIds.has(nextPayerPlayerId)) {
        return currentSessions;
      }

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          splitMode: {
            ...currentSession.splitMode,
            gameEntries: currentGameEntries.map((entry) =>
              entry.id === gameEntryId
                ? {
                    ...entry,
                    winnerPlayerId: nextWinnerPlayerId,
                    payerPlayerId: nextPayerPlayerId,
                  }
                : entry,
            ),
          },
        },
      };
    });
  }, []);

  const addSplitExtraItem = useCallback((tableName: TableName, itemId: string, playerId: string) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || !currentSession.splitMode) {
        return currentSessions;
      }

      const player = currentSession.splitMode.players.find((item) => item.id === playerId);

      if (!player || player.closedBill) {
        return currentSessions;
      }

      const currentQuantity = currentSession.extras[itemId] ?? 0;
      const existingLineItem = currentSession.splitMode.extraLineItems.find(
        (lineItem) => lineItem.itemId === itemId && lineItem.assignedToPlayerId === playerId,
      );
      const nextLineItems = existingLineItem
        ? currentSession.splitMode.extraLineItems.map((lineItem) =>
            lineItem.id === existingLineItem.id
              ? { ...lineItem, quantity: lineItem.quantity + 1 }
              : lineItem,
          )
        : [
            ...currentSession.splitMode.extraLineItems,
            {
              id: crypto.randomUUID(),
              itemId,
              assignedToPlayerId: playerId,
              quantity: 1,
            },
          ];

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          extras: {
            ...currentSession.extras,
            [itemId]: currentQuantity + 1,
          },
          splitMode: {
            ...currentSession.splitMode,
            extraLineItems: nextLineItems,
          },
        },
      };
    });
  }, []);

  const decrementSplitExtraItem = useCallback((tableName: TableName, lineItemId: string) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || !currentSession.splitMode) {
        return currentSessions;
      }

      const lineItem = currentSession.splitMode.extraLineItems.find((item) => item.id === lineItemId);

      if (!lineItem) {
        return currentSessions;
      }

      const assignedPlayer = currentSession.splitMode.players.find(
        (player) => player.id === lineItem.assignedToPlayerId,
      );

      if (!assignedPlayer || assignedPlayer.closedBill) {
        return currentSessions;
      }

      const currentQuantity = currentSession.extras[lineItem.itemId] ?? 0;
      const nextExtras = { ...currentSession.extras };

      if (currentQuantity <= 1) {
        delete nextExtras[lineItem.itemId];
      } else {
        nextExtras[lineItem.itemId] = currentQuantity - 1;
      }

      const nextLineItems =
        lineItem.quantity <= 1
          ? currentSession.splitMode.extraLineItems.filter((item) => item.id !== lineItemId)
          : currentSession.splitMode.extraLineItems.map((item) =>
              item.id === lineItemId ? { ...item, quantity: item.quantity - 1 } : item,
            );

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          extras: nextExtras,
          splitMode: {
            ...currentSession.splitMode,
            extraLineItems: nextLineItems,
          },
        },
      };
    });
  }, []);

  const updateSplitExtraAssignment = useCallback((tableName: TableName, lineItemId: string, playerId: string) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null || !currentSession.splitMode) {
        return currentSessions;
      }

      const targetPlayer = currentSession.splitMode.players.find((player) => player.id === playerId);

      if (!targetPlayer || targetPlayer.closedBill) {
        return currentSessions;
      }

      const lineItem = currentSession.splitMode.extraLineItems.find((item) => item.id === lineItemId);

      if (!lineItem || lineItem.assignedToPlayerId === playerId) {
        return currentSessions;
      }

      const currentAssignedPlayer = currentSession.splitMode.players.find(
        (player) => player.id === lineItem.assignedToPlayerId,
      );

      if (!currentAssignedPlayer || currentAssignedPlayer.closedBill) {
        return currentSessions;
      }

      const mergeTarget = currentSession.splitMode.extraLineItems.find(
        (item) =>
          item.id !== lineItemId &&
          item.itemId === lineItem.itemId &&
          item.assignedToPlayerId === playerId,
      );
      const nextLineItems = mergeTarget
        ? currentSession.splitMode.extraLineItems
            .filter((item) => item.id !== lineItemId)
            .map((item) =>
              item.id === mergeTarget.id
                ? { ...item, quantity: item.quantity + lineItem.quantity }
                : item,
            )
        : currentSession.splitMode.extraLineItems.map((item) =>
            item.id === lineItemId ? { ...item, assignedToPlayerId: playerId } : item,
          );

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          splitMode: {
            ...currentSession.splitMode,
            extraLineItems: nextLineItems,
          },
        },
      };
    });
  }, []);

  const freezeSession = useCallback((tableName: TableName) => {
    const currentSession = sessions[tableName];

    if (!currentSession) {
      return null;
    }

    const endedAt = currentSession.endedAt ?? Date.now();
    const currentPauseHistory = currentSession.pauseHistory ?? [];
    const currentPausedAt = currentSession.pausedAt ?? null;
    const pauseHistory =
      currentPausedAt === null
        ? currentPauseHistory
        : [
            ...currentPauseHistory,
            {
              pausedAt: currentPausedAt,
              resumedAt: endedAt,
              durationSeconds: calculatePauseDurationSeconds(currentPausedAt, endedAt),
            },
          ];
    const tableCharges = calculateRunningCharge(
      currentSession.startedAt,
      currentSession.ratePerMinute,
      endedAt,
      pauseHistory,
    );
    const extrasTotal = calculateExtrasTotal(currentSession.extras, extraPriceMap);
    const subtotal = tableCharges + extrasTotal;
    const extrasPurchased = Object.entries(currentSession.extras)
      .filter((entry): entry is [string, number] => typeof entry[1] === "number" && entry[1] > 0)
      .map(([itemId, quantity]) => {
        const extraMenuItem = extraMenuItems.find((item) => item.id === itemId);
        const extraName = extraMenuItem?.name ?? itemId;
        const price = extraMenuItem?.price ?? extraPriceMap[itemId] ?? 0;

        return {
          name: extraName,
          quantity,
          price,
          total: price * quantity,
        };
      });

    const frozenSnapshot: SessionHistoryEntry = {
      sessionId: currentSession.sessionId,
      tableName: currentSession.tableName,
      startedAt: currentSession.startedAt,
      ratePerMinute: currentSession.ratePerMinute,
      endedAt,
      date: endedAt,
      status: "Closed",
      durationSeconds: calculateElapsedSeconds(currentSession.startedAt, endedAt, pauseHistory),
      extras: currentSession.extras,
      notes: currentSession.notes,
      pausedAt: null,
      pauseHistory,
      splitMode: currentSession.splitMode,
      totalSeconds: calculateElapsedSeconds(currentSession.startedAt, endedAt, pauseHistory),
      gameBill: tableCharges,
      tableCharges,
      extrasPurchased,
      extrasTotal,
      foodTotal: 0,
      subtotal,
      discount: 0,
      payableTotal: subtotal,
      grandTotal: subtotal,
      paymentStatus: "Paid",
    };

    setSessions((currentSessions) => {
      const sessionToFreeze = currentSessions[tableName];

      if (!sessionToFreeze) {
        return currentSessions;
      }

      return {
        ...currentSessions,
        [tableName]: {
          ...sessionToFreeze,
          endedAt: sessionToFreeze.endedAt ?? endedAt,
        },
      };
    });

    return frozenSnapshot;
  }, [extraMenuItems, extraPriceMap, sessions]);

  const finalizeSession = useCallback((tableName: TableName, completedSession: SessionHistoryEntry) => {
    if (completedSessionIdsRef.current.has(completedSession.sessionId)) {
      return;
    }

    completedSessionIdsRef.current.add(completedSession.sessionId);

    setSessionHistory((currentHistory) => {
      if (currentHistory.some((session) => session.sessionId === completedSession.sessionId)) {
        return currentHistory;
      }

      return [completedSession, ...currentHistory];
    });

    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.sessionId !== completedSession.sessionId) {
        return currentSessions;
      }

      return {
        ...currentSessions,
        [tableName]: null,
      };
    });
  }, []);

  const updateCompletedSession = useCallback((completedSession: SessionHistoryEntry) => {
    setSessionHistory((currentHistory) =>
      currentHistory.map((session) =>
        session.sessionId === completedSession.sessionId ? completedSession : session,
      ),
    );
  }, []);

  const deleteCompletedSession = useCallback((sessionId: string) => {
    completedSessionIdsRef.current.delete(sessionId);
    setSessionHistory((currentHistory) => currentHistory.filter((session) => session.sessionId !== sessionId));
  }, []);

  const value = useMemo(
    () => ({
      sessions,
      sessionHistory,
      tableRates,
      extraMenuItems,
      dashboardPin,
      now,
      startSession,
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
      freezeSession,
      finalizeSession,
      updateCompletedSession,
      deleteCompletedSession,
      updateTableRate,
      addExtraMenuItem,
      updateExtraMenuItem,
      deleteExtraMenuItem,
      updateDashboardPin,
    }),
    [
      addExtraItem,
      addExtraMenuItem,
      addSplitPlayer,
      addSplitGameEntry,
      addSplitExtraItem,
      closeSplitPlayer,
      decrementExtraItem,
      decrementSplitExtraItem,
      disableSplitMode,
      enableSplitMode,
      extraMenuItems,
      finalizeSession,
      freezeSession,
      dashboardPin,
      now,
      pauseSession,
      resumeSession,
      sessionHistory,
      sessions,
      startSession,
      tableRates,
      deleteExtraMenuItem,
      deleteCompletedSession,
      updateExtraMenuItem,
      updateSplitExtraAssignment,
      updateSplitGameEntry,
      updateCompletedSession,
      updateDashboardPin,
      updateSessionNotes,
      updateSplitPlayerName,
      updateTableRate,
    ],
  );

  return <SessionsContext.Provider value={value}>{children}</SessionsContext.Provider>;
}

export function useSessions() {
  const context = useContext(SessionsContext);

  if (!context) {
    throw new Error("useSessions must be used within a SessionsProvider.");
  }

  return context;
}

export function useSessionMetrics(tableName: TableName) {
  const { sessions, now } = useSessions();
  const session = sessions[tableName];

  if (!session) {
    return null;
  }

  const referenceNow = session.endedAt ?? now;
  const pauseHistory = session.pauseHistory ?? [];
  const pausedAt = session.pausedAt ?? null;
  const elapsedSeconds = calculateElapsedSeconds(
    session.startedAt,
    referenceNow,
    pauseHistory,
    pausedAt,
  );

  return {
    elapsedSeconds,
    runningCharge: calculateRunningCharge(
      session.startedAt,
      session.ratePerMinute,
      referenceNow,
      pauseHistory,
      pausedAt,
    ),
    session,
  };
}
