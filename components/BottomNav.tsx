"use client";

import type { NavigationItem } from "../types/home";
import { navigationItems } from "../data/navigation";

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`h-5 w-5 ${active ? "text-[#d4af37]" : "text-current"}`}
    >
      <path
        d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5a1 1 0 0 1-1-1v-4.5h-5V20a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LogsIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-current">
      <path
        d="M6 5.5h12M6 12h12M6 18.5h12"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M4.5 5.5h1M4.5 12h1M4.5 18.5h1"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DashboardIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-current">
      <path
        d="M4.5 5.5A1 1 0 0 1 5.5 4.5h4A1 1 0 0 1 10.5 5.5v4A1 1 0 0 1 9.5 10.5h-4A1 1 0 0 1 4.5 9.5v-4ZM13.5 5.5A1 1 0 0 1 14.5 4.5h4A1 1 0 0 1 19.5 5.5v8A1 1 0 0 1 18.5 14.5h-4A1 1 0 0 1 13.5 13.5v-8ZM4.5 14.5A1 1 0 0 1 5.5 13.5h4A1 1 0 0 1 10.5 14.5v4A1 1 0 0 1 9.5 19.5h-4A1 1 0 0 1 4.5 18.5v-4ZM13.5 17.5A1 1 0 0 1 14.5 16.5h4A1 1 0 0 1 19.5 17.5v1A1 1 0 0 1 18.5 19.5h-4A1 1 0 0 1 13.5 18.5v-1Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function NavIcon({ item, active }: { item: NavigationItem; active: boolean }) {
  if (item === "Home") {
    return <HomeIcon active={active} />;
  }

  if (item === "Logs") {
    return <LogsIcon />;
  }

  return <DashboardIcon />;
}

type BottomNavProps = {
  activeItem: NavigationItem;
  onSelectItem: (item: NavigationItem) => void;
};

export function BottomNav({ activeItem, onSelectItem }: BottomNavProps) {
  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-white/8 bg-[#07100d]/90 backdrop-blur-xl"
    >
      <div className="mx-auto grid w-full max-w-5xl grid-cols-3 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
        {navigationItems.map((item) => {
          const selected = item === activeItem;

          return (
            <button
              key={item}
              type="button"
              onClick={() => onSelectItem(item)}
              className={`flex flex-col items-center justify-center gap-2 rounded-2xl px-3 py-2 text-sm font-medium transition-all duration-200 ${
                selected ? "text-[#e8d9a6]" : "text-[#8d9588]"
              }`}
              aria-current={selected ? "page" : undefined}
            >
              <NavIcon item={item} active={selected} />
              {item}
            </button>
          );
        })}
      </div>
    </nav>
  );
}