"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "./ThemeProvider";
import { NAV_ITEMS, isNavActive } from "./nav-items";
import AddTransactionModal from "@/components/transactions/AddTransactionModal";
import { cn } from "@/lib/utils";

const COLLAPSE_KEY = "stockwise:sidebar-collapsed";

export default function Sidebar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Restore collapsed preference after mount (avoids hydration mismatch)
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
      } catch {
        /* ignore */
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  return (
    <>
    <aside
      className={cn(
        "hidden md:flex flex-col h-screen sticky top-0 bg-sidebar-bg border-r border-border transition-all duration-300 z-40",
        collapsed ? "w-[72px]" : "w-[240px]"
      )}
    >
      {/* Logo */}
      <Link
        href="/"
        className={cn(
          "flex items-center gap-3 h-16 border-b border-border flex-shrink-0",
          collapsed ? "justify-center px-0" : "px-5"
        )}
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
            <polyline points="16 7 22 7 22 13" />
          </svg>
        </div>
        {!collapsed && (
          <span className="text-lg font-bold text-sidebar-active tracking-tight">StockWise</span>
        )}
      </Link>

      {/* Primary action */}
      <div className="px-3 pt-4">
        <button
          id="sidebar-add-transaction-btn"
          onClick={() => setIsAddOpen(true)}
          title="Add Transaction · เพิ่มรายการซื้อขาย"
          className={cn(
            "w-full flex items-center gap-2.5 rounded-xl bg-accent hover:bg-accent/90 text-white font-semibold text-sm shadow-md shadow-accent/20 transition-all active:scale-[0.98] cursor-pointer",
            collapsed ? "justify-center h-11" : "px-3.5 py-2.5"
          )}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          {!collapsed && (
            <span className="flex flex-col items-start leading-tight">
              <span>Add Transaction</span>
              <span className="text-[11px] font-normal text-white/75">เพิ่มรายการซื้อขาย</span>
            </span>
          )}
        </button>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 flex flex-col gap-1 p-3 mt-1 overflow-y-auto custom-scrollbar" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const isActive = isNavActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? `${item.label} · ${item.labelTh}` : undefined}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative flex items-center gap-3 rounded-xl transition-colors duration-200 group",
                collapsed ? "justify-center h-11" : "px-3 py-2",
                isActive
                  ? "bg-sidebar-active-bg text-sidebar-active"
                  : "text-sidebar-text hover:text-sidebar-active hover:bg-sidebar-active-bg/50"
              )}
            >
              {isActive && (
                <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-sidebar-accent" />
              )}
              <span
                className={cn(
                  "flex-shrink-0 transition-colors",
                  isActive ? "text-sidebar-accent" : "text-sidebar-text group-hover:text-sidebar-accent"
                )}
              >
                {item.icon}
              </span>
              {!collapsed && (
                <span className="flex flex-col leading-tight min-w-0">
                  <span className={cn("text-sm", isActive ? "font-semibold" : "font-medium")}>
                    {item.label}
                  </span>
                  <span className="text-xs text-muted truncate">{item.labelTh}</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Controls */}
      <div className="p-3 border-t border-border flex flex-col gap-1 bg-sidebar-bg">
        <button
          onClick={toggleTheme}
          title={theme === "dark" ? "Light Mode · โหมดสว่าง" : "Dark Mode · โหมดมืด"}
          className={cn(
            "flex items-center gap-3 rounded-xl text-sm font-medium text-sidebar-text hover:text-sidebar-active hover:bg-sidebar-active-bg/50 transition-colors w-full cursor-pointer",
            collapsed ? "justify-center h-10" : "px-3 py-2"
          )}
        >
          <span className="flex-shrink-0">
            {theme === "dark" ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </span>
          {!collapsed && <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>}
        </button>

        <button
          onClick={toggleCollapsed}
          title={collapsed ? "Expand sidebar · ขยายเมนู" : "Collapse sidebar · ย่อเมนู"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "flex items-center gap-3 rounded-xl text-sm font-medium text-sidebar-text hover:text-sidebar-active hover:bg-sidebar-active-bg/50 transition-colors w-full cursor-pointer",
            collapsed ? "justify-center h-10" : "px-3 py-2"
          )}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={cn("transition-transform duration-300 flex-shrink-0", collapsed && "rotate-180")}
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>

    {/* Rendered outside <aside> so it isn't trapped in the sidebar's stacking context */}
    <AddTransactionModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} initialType="BUY" />
    </>
  );
}
