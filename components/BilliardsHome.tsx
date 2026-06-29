"use client";

import { BottomNav } from "./BottomNav";
import { Header } from "./Header";
import { SessionDetails } from "./SessionDetails";
import { TableCard } from "./TableCard";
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
  return (
    <section className="mt-4 rounded-[1.5rem] border border-white/8 bg-white/[0.05] px-5 py-8 shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm sm:px-6">
      <p className="text-sm uppercase tracking-[0.22em] text-[#d4af37]">Logs</p>
      <h2 className="mt-3 text-2xl font-semibold text-[#f5f1e8]">Session history coming soon</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#aeb4a5]">
        Active sessions continue running here. Historical logging will be added later without changing this layout.
      </p>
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

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(212,175,55,0.14),_transparent_28%),linear-gradient(180deg,_#08110d_0%,_#050807_100%)] text-[#f5f1e8]">
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 pb-28 pt-3 sm:px-6 sm:pt-4 lg:px-8">
        <Header />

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