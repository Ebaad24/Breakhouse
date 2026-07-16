import type { SessionHistoryEntry } from "../types/session";

type LogCardProps = {
  entry: SessionHistoryEntry;
  onSelect?: (entry: SessionHistoryEntry) => void;
};

export function LogCard({ entry, onSelect }: LogCardProps) {
  const isInteractive = Boolean(onSelect);
  const payableTotal = entry.payableTotal ?? entry.grandTotal;
  const paymentStatus = entry.paymentStatus ?? "Paid";
  const splitSnapshot = entry.splitSnapshot;
  const timeFormatter = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  const formatLogAmount = (amount: number) => `₹${Math.round(amount)}`;

  if (splitSnapshot) {
    return (
      <article
        className={`rounded-[1.5rem] border border-white/8 bg-[radial-gradient(circle_at_top,_rgba(212,175,55,0.07),_transparent_34%),linear-gradient(180deg,_#08110d_0%,_#050807_100%)] px-4 py-4 shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm transition-all duration-200 sm:px-5 sm:py-5 ${
          isInteractive ? "cursor-pointer active:scale-[0.985] active:opacity-95" : ""
        }`}
        onClick={onSelect ? () => onSelect(entry) : undefined}
        role={isInteractive ? "button" : undefined}
        tabIndex={isInteractive ? 0 : undefined}
        onKeyDown={
          onSelect
            ? (event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect(entry);
                }
              }
            : undefined
        }
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold tracking-tight text-[#f5f1e8] sm:text-xl">
                {entry.tableName}
              </h3>
              <span className="rounded-full border border-[#d4af37]/25 bg-[#d4af37]/10 px-2 py-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#e8d9a6] uppercase">
                Split
              </span>
            </div>
            <p className="mt-1 text-sm text-[#aeb4a5] sm:text-[0.95rem]">
              {timeFormatter.format(new Date(entry.startedAt))} â†’ {timeFormatter.format(new Date(entry.endedAt))}
            </p>
            <p className="mt-1 text-xs font-medium tracking-[0.14em] text-[#8f9688] uppercase">
              {splitSnapshot.players.length} {splitSnapshot.players.length === 1 ? "Player" : "Players"}
            </p>
          </div>

          <div className="rounded-full border border-[#d4af37]/20 bg-[#d4af37]/10 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-[#e8d9a6] uppercase">
            {paymentStatus}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border border-[#d4af37]/25 bg-[#d4af37]/8 px-3 py-2.5 sm:px-4">
          <span className="text-sm font-semibold text-[#e8d9a6] sm:text-[0.95rem]">Payable Total</span>
          <span className="text-sm font-semibold text-[#e8d9a6] sm:text-[0.95rem]">
            {formatLogAmount(payableTotal)}
          </span>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`rounded-[1.5rem] border border-white/8 bg-[radial-gradient(circle_at_top,_rgba(212,175,55,0.07),_transparent_34%),linear-gradient(180deg,_#08110d_0%,_#050807_100%)] px-4 py-4 shadow-[0_18px_50px_rgba(0,0,0,0.28)] backdrop-blur-sm transition-all duration-200 sm:px-5 sm:py-5 ${
        isInteractive ? "cursor-pointer active:scale-[0.985] active:opacity-95" : ""
      }`}
      onClick={onSelect ? () => onSelect(entry) : undefined}
      role={isInteractive ? "button" : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onKeyDown={
        onSelect
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(entry);
              }
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-[#f5f1e8] sm:text-xl">
            {entry.tableName}
          </h3>
          <p className="mt-1 text-sm text-[#aeb4a5] sm:text-[0.95rem]">
            {timeFormatter.format(new Date(entry.startedAt))} → {timeFormatter.format(new Date(entry.endedAt))}
          </p>
        </div>

        <div className="rounded-full border border-[#d4af37]/20 bg-[#d4af37]/10 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-[#e8d9a6] uppercase">
          {paymentStatus}
        </div>
      </div>

      <div className="mt-4 space-y-1.5 sm:mt-4.5">
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 bg-black/18 px-3 py-2.5 sm:px-4">
          <span className="text-sm font-medium text-[#aeb4a5] sm:text-[0.95rem]">Game Bill</span>
          <span className="text-sm font-semibold text-[#f5f1e8] sm:text-[0.95rem]">
            {formatLogAmount(entry.gameBill)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/8 bg-black/18 px-3 py-2.5 sm:px-4">
          <span className="text-sm font-medium text-[#aeb4a5] sm:text-[0.95rem]">Extras</span>
          <span className="text-sm font-semibold text-[#f5f1e8] sm:text-[0.95rem]">
            {formatLogAmount(entry.extrasTotal)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#d4af37]/25 bg-[#d4af37]/8 px-3 py-2.5 sm:px-4">
          <span className="text-sm font-semibold text-[#e8d9a6] sm:text-[0.95rem]">Total</span>
          <span className="text-sm font-semibold text-[#e8d9a6] sm:text-[0.95rem]">
            {formatLogAmount(payableTotal)}
          </span>
        </div>
      </div>
    </article>
  );
}
