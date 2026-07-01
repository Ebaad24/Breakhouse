"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { tables } from "../data/tables";
import {
  calculateElapsedSeconds,
  calculateExtrasTotal,
  calculateRunningCharge,
  getExtraItemPrice,
  getTableRate,
} from "../lib/session";
import type { TableName } from "../types/home";
import type { SessionHistoryEntry, TableSessionMap } from "../types/session";
import type { ExtraItemName } from "../types/extras";

type SessionsContextValue = {
  sessions: TableSessionMap;
  sessionHistory: SessionHistoryEntry[];
  now: number;
  startSession: (tableName: TableName) => void;
  addExtraItem: (tableName: TableName, itemName: ExtraItemName) => void;
  decrementExtraItem: (tableName: TableName, itemName: ExtraItemName) => void;
  freezeSession: (tableName: TableName) => SessionHistoryEntry | null;
  finalizeSession: (tableName: TableName, completedSession: SessionHistoryEntry) => void;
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
  const [now, setNow] = useState(() => Date.now());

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
          ratePerMinute: getTableRate(tableName),
          endedAt: null,
          extras: {},
        },
      };
    });
  }, []);

  const addExtraItem = useCallback((tableName: TableName, itemName: ExtraItemName) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null) {
        return currentSessions;
      }

      const currentQuantity = currentSession.extras[itemName] ?? 0;

      return {
        ...currentSessions,
        [tableName]: {
          ...currentSession,
          extras: {
            ...currentSession.extras,
            [itemName]: currentQuantity + 1,
          },
        },
      };
    });
  }, []);

  const decrementExtraItem = useCallback((tableName: TableName, itemName: ExtraItemName) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession || currentSession.endedAt !== null) {
        return currentSessions;
      }

      const currentQuantity = currentSession.extras[itemName] ?? 0;

      if (currentQuantity <= 1) {
        const nextExtras = { ...currentSession.extras };
        delete nextExtras[itemName];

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
            [itemName]: currentQuantity - 1,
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
    const tableCharges = calculateRunningCharge(currentSession.startedAt, currentSession.ratePerMinute, endedAt);
    const extrasTotal = calculateExtrasTotal(currentSession.extras);
    const extrasPurchased = Object.entries(currentSession.extras)
      .filter(([, quantity]) => quantity > 0)
      .map(([itemName, quantity]) => {
        const extraName = itemName as ExtraItemName;
        const price = getExtraItemPrice(extraName);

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
      durationSeconds: calculateElapsedSeconds(currentSession.startedAt, endedAt),
      extras: currentSession.extras,
      totalSeconds: calculateElapsedSeconds(currentSession.startedAt, endedAt),
      gameBill: tableCharges,
      tableCharges,
      extrasPurchased,
      extrasTotal,
      foodTotal: 0,
      grandTotal: tableCharges + extrasTotal,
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
  }, [sessions]);

  const finalizeSession = useCallback((tableName: TableName, completedSession: SessionHistoryEntry) => {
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

  const value = useMemo(
    () => ({
      sessions,
      sessionHistory,
      now,
      startSession,
      addExtraItem,
      decrementExtraItem,
      freezeSession,
      finalizeSession,
    }),
    [addExtraItem, decrementExtraItem, finalizeSession, freezeSession, now, sessionHistory, sessions, startSession],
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
  const elapsedSeconds = calculateElapsedSeconds(session.startedAt, referenceNow);

  return {
    elapsedSeconds,
    runningCharge: calculateRunningCharge(session.startedAt, session.ratePerMinute, referenceNow),
    session,
  };
}
