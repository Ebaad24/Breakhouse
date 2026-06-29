import type { SessionStatus } from "../types/session";

type StatusBadgeProps = {
  status: SessionStatus;
};

const statusStyles: Record<SessionStatus, { dot: string; text: string }> = {
  available: {
    dot: "bg-[#8fe08a] shadow-[0_0_12px_rgba(143,224,138,0.65)]",
    text: "Available",
  },
  occupied: {
    dot: "bg-[#d4af37] shadow-[0_0_12px_rgba(212,175,55,0.42)]",
    text: "Occupied",
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const currentStatus = statusStyles[status];

  return (
    <div className="flex items-center rounded-2xl border border-white/6 bg-black/18 px-4 py-3">
      <div className="flex items-center gap-3">
        <span className={`h-3.5 w-3.5 rounded-full ${currentStatus.dot}`} />
        <span className="text-sm font-medium text-[#edf0e7]">{currentStatus.text}</span>
      </div>
    </div>
  );
}