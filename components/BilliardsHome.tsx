"use client";

import { BottomNav } from "./BottomNav";
import { DashboardView } from "./DashboardView";
import { Header } from "./Header";
import { LogCard } from "./LogCard";
import { SessionDetails } from "./SessionDetails";
import { TableCard } from "./TableCard";
import { tables } from "../data/tables";
import { useSessions } from "../hooks/useSessions";
import type { NavigationItem, TableName } from "../types/home";
import type { SessionHistoryEntry } from "../types/session";
import { useMemo, useState } from "react";

function HomeView({ onSelectTable }: { onSelectTable: (table: TableName) => void }) {
  const { startSession } = useSessions();

  return (
    <section className="mt-4 grid gap-6 sm:mt-5 sm:grid-cols-2 sm:gap-6 lg:gap-6">
      {tables.map((table) => (
        <TableCard
          key={table}
          name={table}
          onStartSession={startSession}
          onOpenDetails={onSelectTable}
        />
      ))}
    </section>
  );
}

function formatLogDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function LogsDateSection({
  dateLabel,
  sessionCount,
  isOpen,
  onToggle,
  children,
}: {
  dateLabel: string;
  sessionCount: number;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[1.5rem] border border-white/8 bg-white/[0.05] shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm">
      <button
        type="button"
        className="flex h-[72px] w-full items-center gap-3 px-5 text-left transition-colors duration-200 hover:bg-white/[0.02] sm:h-[76px] sm:px-6"
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/8 bg-black/18 text-[0.7rem] leading-none text-[#e8d9a6] transition-transform duration-300 ${
            isOpen ? "rotate-90" : "rotate-0"
          }`}
          aria-hidden="true"
        >
          ▶
        </span>

        <h3 className="flex flex-1 items-center self-center text-base font-semibold leading-none tracking-tight text-[#f8f4ea] sm:text-[1.05rem]">
          {dateLabel}
        </h3>

        <span className="flex shrink-0 items-center self-center text-xs font-medium leading-none tracking-[0.18em] text-[#d4af37] uppercase sm:text-[0.78rem]">
          {sessionCount} {sessionCount === 1 ? "Session" : "Sessions"}
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden px-5 pb-5 sm:px-6 sm:pb-6">
          <div className="space-y-3 sm:space-y-4">{children}</div>
        </div>
      </div>
    </section>
  );
}

function DashboardPinModal({
  open,
  enteredPin,
  errorMessage,
  onClose,
  onEnteredPinChange,
  onContinue,
}: {
  open: boolean;
  enteredPin: string;
  errorMessage: string;
  onClose: () => void;
  onEnteredPinChange: (value: string) => void;
  onContinue: () => void;
}) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/72 px-4 pb-4 pt-4 backdrop-blur-sm sm:items-center sm:pb-6 sm:pt-6">
      <div className="w-full max-w-md rounded-[1.75rem] border border-white/10 bg-[#08110d] shadow-[0_24px_80px_rgba(0,0,0,0.45)]">
        <div className="border-b border-white/8 px-5 py-4 sm:px-6 sm:py-5">
          <p className="text-xs font-medium tracking-[0.24em] text-[#d4af37] uppercase">Enter Dashboard PIN</p>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-6 sm:py-6">
          <label className="block space-y-2">
            <span className="text-xs font-medium tracking-[0.18em] text-[#8f9688] uppercase">
              4-digit PIN
            </span>
            <input
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-base tracking-[0.3em] text-[#f5f1e8] outline-none transition-colors placeholder:text-[#6d736a] focus:border-[#d4af37]/60"
              inputMode="numeric"
              maxLength={4}
              value={enteredPin}
              onChange={(event) => onEnteredPinChange(event.target.value)}
              placeholder="••••"
            />
          </label>

          {errorMessage ? (
            <p className="text-sm font-medium text-[#d84b43]">{errorMessage}</p>
          ) : null}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              className="inline-flex h-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-[#f5f1e8] transition-all duration-200 active:scale-[0.985]"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="button"
              className="inline-flex h-12 items-center justify-center rounded-full bg-[#d4af37] px-4 text-sm font-semibold text-[#10110d] transition-all duration-200 active:scale-[0.985]"
              onClick={onContinue}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LogsView() {
  const { sessionHistory } = useSessions();
  const todayLogLabel = formatLogDate(new Date());

  const logGroups = useMemo(() => {
    const sectionMap = new Map<string, SessionHistoryEntry[]>();
    const groupedSections: Array<{ dateLabel: string; entries: SessionHistoryEntry[] }> = [];

    sessionHistory.forEach((session) => {
      const dateLabel = formatLogDate(new Date(session.date));
      let dateEntries = sectionMap.get(dateLabel);

      if (!dateEntries) {
        dateEntries = [];
        sectionMap.set(dateLabel, dateEntries);
        groupedSections.push({ dateLabel, entries: dateEntries });
      }

      dateEntries.push(session);
    });

    return groupedSections;
  }, [sessionHistory]);

  const [openDateLabels, setOpenDateLabels] = useState<Set<string>>(() => {
    const initialOpenLabel = logGroups.find((group) => group.dateLabel === todayLogLabel)?.dateLabel ?? null;

    return initialOpenLabel ? new Set([initialOpenLabel]) : new Set();
  });
  const [lastSeenHistoryLength, setLastSeenHistoryLength] = useState(sessionHistory.length);

  const hasTodayGroup = logGroups.some((group) => group.dateLabel === todayLogLabel);
  const shouldForceOpenToday = hasTodayGroup && sessionHistory.length > lastSeenHistoryLength;

  const toggleDateSection = (dateLabel: string) => {
    setOpenDateLabels((currentOpenLabels) => {
      const nextOpenLabels = new Set(currentOpenLabels);

      if (nextOpenLabels.has(dateLabel)) {
        nextOpenLabels.delete(dateLabel);

        if (dateLabel === todayLogLabel) {
          setLastSeenHistoryLength(sessionHistory.length);
        }
      } else {
        nextOpenLabels.add(dateLabel);
      }

      return nextOpenLabels;
    });
  };

  if (logGroups.length === 0) {
    return (
      <section className="mt-4 flex min-h-[calc(100vh-10rem)] items-center justify-center px-2 sm:mt-5">
        <div className="w-full max-w-xl rounded-[1.75rem] border border-white/8 bg-white/[0.05] px-6 py-12 text-center shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm sm:px-8 sm:py-14">
          <div className="text-4xl sm:text-5xl">📋</div>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight text-[#f5f1e8] sm:text-3xl">
            No completed sessions yet
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-[#aeb4a5] sm:text-base">
            Completed game sessions will appear here after ending a session.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-3 sm:space-y-4">
      <header className="rounded-[1.6rem] border border-white/8 bg-white/[0.04] px-5 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.2)] backdrop-blur-sm sm:px-6 sm:py-2.5">
        <h1 className="text-[1.7rem] font-semibold tracking-tight text-[#f8f4ea] sm:text-[1.75rem]">
          Logs
        </h1>
      </header>

      <div className="space-y-3 sm:space-y-4">
        {logGroups.map((group) => (
          <LogsDateSection
            key={group.dateLabel}
            dateLabel={group.dateLabel}
            sessionCount={group.entries.length}
            isOpen={openDateLabels.has(group.dateLabel) || (group.dateLabel === todayLogLabel && shouldForceOpenToday)}
            onToggle={() => toggleDateSection(group.dateLabel)}
          >
            {group.entries.map((entry) => (
              <LogCard key={entry.sessionId} entry={entry} />
            ))}
          </LogsDateSection>
        ))}
      </div>
    </section>
  );
}

export default function BilliardsHome() {
  const { dashboardPin } = useSessions();
  const [activeView, setActiveView] = useState<NavigationItem>("Home");
  const [selectedTable, setSelectedTable] = useState<TableName | null>(null);
  const [showDashboardPinModal, setShowDashboardPinModal] = useState(false);
  const [dashboardPinEntry, setDashboardPinEntry] = useState("");
  const [dashboardPinError, setDashboardPinError] = useState("");
  const isLogsView = activeView === "Logs";

  const requestDashboard = () => {
    if (activeView === "Dashboard") {
      return;
    }

    setDashboardPinEntry("");
    setDashboardPinError("");
    setShowDashboardPinModal(true);
  };

  const closeDashboardPinModal = () => {
    setShowDashboardPinModal(false);
    setDashboardPinEntry("");
    setDashboardPinError("");
  };

  const handleDashboardPinContinue = () => {
    if (dashboardPinEntry !== dashboardPin) {
      setDashboardPinError("Incorrect PIN");
      return;
    }

    closeDashboardPinModal();
    setActiveView("Dashboard");
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(212,175,55,0.14),_transparent_28%),linear-gradient(180deg,_#08110d_0%,_#050807_100%)] text-[#f5f1e8]">
      <main className={`mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-28 lg:px-8 ${isLogsView ? "pt-3 sm:px-6 sm:pt-3" : "pt-3 sm:px-6 sm:pt-4"}`}>
        {isLogsView ? null : <Header />}

        {activeView === "Home" ? (
          <HomeView onSelectTable={setSelectedTable} />
        ) : activeView === "Logs" ? (
          <LogsView />
        ) : (
          <DashboardView />
        )}
      </main>

      <BottomNav
        activeItem={activeView}
        onSelectItem={(item) => {
          if (item === "Dashboard") {
            requestDashboard();
            return;
          }

          setActiveView(item);
        }}
      />

      <DashboardPinModal
        open={showDashboardPinModal}
        enteredPin={dashboardPinEntry}
        errorMessage={dashboardPinError}
        onClose={closeDashboardPinModal}
        onEnteredPinChange={setDashboardPinEntry}
        onContinue={handleDashboardPinContinue}
      />

      {selectedTable ? (
        <SessionDetails
          tableName={selectedTable}
          onClose={() => setSelectedTable(null)}
          onDone={() => {
            setSelectedTable(null);
            setActiveView("Home");
          }}
        />
      ) : null}
    </div>
  );
}