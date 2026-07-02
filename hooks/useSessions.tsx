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
import type { SessionHistoryEntry, TableSessionMap } from "../types/session";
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
      decrementExtraItem,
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
      updateCompletedSession,
      updateDashboardPin,
      updateSessionNotes,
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
