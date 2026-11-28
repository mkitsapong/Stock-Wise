"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV_ITEMS, isNavActive } from "./nav-items";
import AddTransactionModal from "@/components/transactions/AddTransactionModal";
import { cn } from "@/lib/utils";

/** Mobile shows the first 4 items directly; the rest live under "More". */
const PRIMARY_COUNT = 4;

export default function BottomNav() {
  const pathname = usePathname();
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // The "More" sheet auto-closes on navigation because it is tied to the pathname it was opened on
  const moreOpen = openedAt !== null && openedAt === pathname;
  const setMoreOpen = (open: boolean | ((v: boolean) => boolean)) => {
    const next = typeof open === "function" ? open(moreOpen) : open;
    setOpenedAt(next ? pathname : null);
  };

  const primary = NAV_ITEMS.slice(0, PRIMARY_COUNT);
  const secondary = NAV_ITEMS.slice(PRIMARY_COUNT);
  const isMoreActive = secondary.some((item) => isNavActive(pathname, item.href));
  const hideFab = isNavActive(pathname, "/transactions");

  const itemClass = (active: boolean) =>
    cn(
      "flex flex-col items-center justify-center gap-1 py-1 rounded-xl transition-colors flex-1 min-w-0 active:scale-95",
      active ? "text-sidebar-accent" : "text-sidebar-text/80 hover:text-sidebar-text"
    );

  return (
    <>
      {/* Mobile floating "+ Trade" button (bottom-left so it doesn't collide with AI chat on bottom-right) */}
      {!hideFab && (
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          aria-label="Add Transaction · เพิ่มรายการซื้อขาย"
          title="Add Transaction · เพิ่มรายการซื้อขาย"
          className="md:hidden fixed bottom-20 left-4 z-40 flex items-center gap-1.5 px-3.5 h-12 rounded-2xl bg-accent hover:bg-accent/90 text-white text-xs font-semibold shadow-xl shadow-accent/25 active:scale-95 transition-all cursor-pointer"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>Trade · ซื้อขาย</span>
        </button>
      )}

      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/40" onClick={() => setMoreOpen(false)} />
      )}

      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-sidebar-bg/95 backdrop-blur-xl border-t border-border shadow-2xl"
        aria-label="Main navigation"
      >
        {moreOpen && (
          <div className="absolute bottom-full right-2 mb-2 w-52 rounded-2xl border border-border bg-card-bg p-1.5 shadow-2xl">
            {secondary.map((item) => {
              const active = isNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl",
                    active
                      ? "bg-sidebar-active-bg text-sidebar-accent"
                      : "text-foreground hover:bg-muted-bg"
                  )}
                >
                  {item.icon}
                  <span className="flex flex-col leading-tight">
                    <span className="text-sm font-medium">{item.label}</span>
                    <span className="text-xs text-muted">{item.labelTh}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-around h-16 px-1 max-w-lg mx-auto">
          {primary.map((item) => {
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={itemClass(active)}
                aria-current={active ? "page" : undefined}
              >
                {item.icon}
                <span className={cn("text-xs truncate max-w-full leading-tight", active && "font-semibold")}>
                  {item.label}
                </span>
              </Link>
            );
          })}
          <button
            onClick={() => setMoreOpen((v) => !v)}
            className={cn(itemClass(isMoreActive || moreOpen), "cursor-pointer")}
            aria-expanded={moreOpen}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="5" cy="12" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="19" cy="12" r="1.5" />
            </svg>
            <span className={cn("text-xs leading-tight", isMoreActive && "font-semibold")}>More</span>
          </button>
        </div>
        {/* Safe area for notch devices */}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>

      <AddTransactionModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        initialType="BUY"
      />
    </>
  );
}
