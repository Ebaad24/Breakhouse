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
  calculateRunningCharge,
  getTableRate,
} from "../lib/session";
import type { TableName } from "../types/home";
import type { SessionHistoryEntry, TableSessionMap } from "../types/session";

type SessionsContextValue = {
  sessions: TableSessionMap;
  sessionHistory: SessionHistoryEntry[];
  now: number;
  startSession: (tableName: TableName) => void;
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
          tableName,
          startedAt: Date.now(),
          ratePerMinute: getTableRate(tableName),
        },
      };
    });
  }, []);

  const finalizeSession = useCallback((tableName: TableName, completedSession: SessionHistoryEntry) => {
    setSessions((currentSessions) => {
      const currentSession = currentSessions[tableName];

      if (!currentSession) {
        return currentSessions;
      }

      setSessionHistory((currentHistory) => [completedSession, ...currentHistory]);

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
      finalizeSession,
    }),
    [finalizeSession, now, sessionHistory, sessions, startSession],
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

  const elapsedSeconds = calculateElapsedSeconds(session.startedAt, now);

  return {
    elapsedSeconds,
    runningCharge: calculateRunningCharge(session.startedAt, session.ratePerMinute, now),
    session,
  };
}
