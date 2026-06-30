"use client";

import { BottomNav } from "./BottomNav";
import { Header } from "./Header";
import { LogCard } from "./LogCard";
import { SessionDetails } from "./SessionDetails";
import { TableCard } from "./TableCard";
import { sampleLogGroups } from "../data/logs";
import { tables } from "../data/tables";
import { useSessions } from "../hooks/useSessions";
import type { NavigationItem, TableName } from "../types/home";
import { useState } from "react";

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

function LogsView() {
  const logGroups = sampleLogGroups;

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
    <section className="space-y-4 sm:space-y-5">
      <div className="pt-1 sm:pt-0">
        <p className="text-sm uppercase tracking-[0.22em] text-[#d4af37]">Logs</p>
      </div>

      <div className="space-y-4 sm:space-y-5">
        {logGroups.map((group) => (
          <div key={group.dateLabel} className="space-y-3 sm:space-y-4">
            <h3 className="px-1 text-sm font-semibold tracking-[0.18em] text-[#d4af37] uppercase sm:text-[0.85rem]">
              {group.dateLabel}
            </h3>

            <div className="space-y-3 sm:space-y-4">
              {group.entries.map((entry) => (
                <LogCard key={entry.id} entry={entry} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DashboardView() {
  return (
    <section className="mt-4 rounded-[1.5rem] border border-white/8 bg-white/[0.05] px-5 py-8 shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm sm:px-6">
      <p className="text-sm uppercase tracking-[0.22em] text-[#d4af37]">Dashboard</p>
      <h2 className="mt-3 text-2xl font-semibold text-[#f5f1e8]">Dashboard coming soon</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#aeb4a5]">
        The current session state stays live while you move through the app.
      </p>
    </section>
  );
}

export default function BilliardsHome() {
  const [activeView, setActiveView] = useState<NavigationItem>("Home");
  const [selectedTable, setSelectedTable] = useState<TableName | null>(null);
  const isLogsView = activeView === "Logs";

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

      <BottomNav activeItem={activeView} onSelectItem={setActiveView} />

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