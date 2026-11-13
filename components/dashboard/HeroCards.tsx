"use client";

import { useState } from "react";
import Link from "next/link";
import { usePortfolioQuotes } from "@/hooks/usePortfolioQuotes";
import { useCurrency } from "@/context/CurrencyContext";
import AddTransactionModal from "@/components/transactions/AddTransactionModal";
import { formatPercent, cn } from "@/lib/utils";

export default function HeroCards() {
  const { holdings, portfolioStats: stats, isLoading } = usePortfolioQuotes();
  const { formatCurrency, formatSignedCurrency } = useCurrency();
  const [isAddOpen, setIsAddOpen] = useState(false);

  const cards = [
    {
      label: "Total Portfolio Value",
      labelTh: "มูลค่าพอร์ตรวม",
      value: formatCurrency(stats.totalValue),
      sub: `Cost Basis: ${formatCurrency(stats.totalCost)}`,
      href: "/portfolio?tab=holdings",
      accent: false,
      isPositive: true,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      ),
    },
    {
      label: "Unrealized P/L",
      labelTh: "กำไร/ขาดทุนรวม",
      value: formatSignedCurrency(stats.unrealizedPL),
      sub: formatPercent(stats.totalCost > 0 ? (stats.unrealizedPL / stats.totalCost) * 100 : 0),
      href: "/portfolio?tab=holdings",
      accent: true,
      isPositive: stats.unrealizedPL >= 0,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        </svg>
      ),
    },
    {
      label: "Day Change",
      labelTh: "เปลี่ยนแปลงวันนี้",
      value: formatSignedCurrency(stats.dayChange),
      sub: formatPercent(stats.dayChangePercent),
      href: "/portfolio",
      accent: true,
      isPositive: stats.dayChange >= 0,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Onboarding callout when portfolio is empty */}
      {!isLoading && holdings.length === 0 && (
        <div className="glass-card p-5 rounded-2xl border border-accent/30 bg-accent/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent shrink-0">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                Start tracking your portfolio · เริ่มต้นบันทึกพอร์ตของคุณ
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Add your first buy transaction to see live value, P/L, dividend estimates, and benchmark comparison.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent/90 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Add First Stock · เพิ่มหุ้นตัวแรก</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map((card, i) => (
          <Link
            key={card.label}
            href={card.href}
            className={cn(
              "p-5 rounded-2xl animate-fade-in-up opacity-0 relative overflow-hidden transition-colors duration-200 group block",
              i === 0
                ? "bg-gradient-to-br from-accent/12 via-card-bg to-purple-500/8 border border-accent/30 hover:border-accent/50"
                : "glass-card",
              i === 0 && "stagger-1",
              i === 1 && "stagger-2",
              i === 2 && "stagger-3"
            )}
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-3 relative z-10">
              <div>
                <span
                  className={cn(
                    "text-xs font-bold uppercase tracking-wider block",
                    i === 0 ? "text-foreground" : "text-muted"
                  )}
                >
                  {card.label}
                </span>
                <span className="text-xs text-muted">{card.labelTh}</span>
              </div>
              <span
                className={cn(
                  "p-2 rounded-xl border",
                  card.accent
                    ? card.isPositive
                      ? "bg-profit/10 text-profit border-profit/20"
                      : "bg-loss/10 text-loss border-loss/20"
                    : "bg-accent/10 text-accent border-accent/20"
                )}
              >
                {card.icon}
              </span>
            </div>

            {/* Value */}
            <div className="relative z-10">
              {isLoading ? (
                <div className="w-32 h-7 skeleton-shimmer rounded-lg mb-2" />
              ) : (
                <div
                  className={cn(
                    "text-2xl sm:text-3xl font-extrabold font-mono tracking-tight tabular-nums",
                    card.accent
                      ? card.isPositive
                        ? "text-profit"
                        : "text-loss"
                      : "text-foreground"
                  )}
                >
                  {card.value}
                </div>
              )}
            </div>

            {/* Subtitle */}
            <div className="relative z-10 mt-1.5 flex items-center justify-between">
              {isLoading ? (
                <div className="w-20 h-4 skeleton-shimmer rounded" />
              ) : (
                <div
                  className={cn(
                    "text-xs font-mono font-medium tabular-nums flex items-center gap-1",
                    card.accent
                      ? card.isPositive
                        ? "text-profit/90"
                        : "text-loss/90"
                      : "text-muted"
                  )}
                >
                  {card.accent && <span>{card.isPositive ? "▲" : "▼"}</span>}
                  <span>{card.sub}</span>
                </div>
              )}
              <span className="text-xs font-semibold text-accent opacity-0 group-hover:opacity-100 transition-opacity">
                View →
              </span>
            </div>
          </Link>
        ))}
      </div>

      <AddTransactionModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} initialType="BUY" />
    </div>
  );
}
