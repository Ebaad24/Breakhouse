import type { LogCardEntry } from "../types/logs";

type LogCardProps = {
  entry: LogCardEntry;
};

export function LogCard({ entry }: LogCardProps) {
  return (
    <article className="rounded-[1.5rem] border border-white/8 bg-white/[0.05] px-4 py-4 shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm sm:px-5 sm:py-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-[#f5f1e8] sm:text-xl">
            {entry.tableName}
          </h3>
          <p className="mt-1 text-sm text-[#aeb4a5] sm:text-[0.95rem]">
            {entry.startedAtLabel} → {entry.endedAtLabel}
          </p>
        </div>

        <div className="rounded-full border border-[#d4af37]/20 bg-[#d4af37]/10 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-[#e8d9a6] uppercase">
          Closed
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:mt-5 sm:grid-cols-3 sm:gap-3">
        <div className="rounded-2xl border border-white/8 bg-black/18 px-3 py-3">
          <p className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-[0.7rem]">
            Game Bill
          </p>
          <p className="mt-1 text-base font-semibold text-[#f5f1e8] sm:text-lg">{entry.gameBill}</p>
        </div>

        <div className="rounded-2xl border border-white/8 bg-black/18 px-3 py-3">
          <p className="text-[10px] font-medium tracking-[0.16em] text-[#8f9688] uppercase sm:text-[0.7rem]">
            Extras
          </p>
          <p className="mt-1 text-base font-semibold text-[#f5f1e8] sm:text-lg">{entry.extrasBill}</p>
        </div>

        <div className="rounded-2xl border border-[#d4af37]/25 bg-[#d4af37]/8 px-3 py-3 sm:text-right">
          <p className="text-[10px] font-medium tracking-[0.16em] text-[#d4af37] uppercase sm:text-[0.7rem]">
            Total
          </p>
          <p className="mt-1 text-base font-semibold text-[#e8d9a6] sm:text-lg">{entry.totalBill}</p>
        </div>
      </div>
    </article>
  );
}