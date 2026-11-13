"use client";

import { useState, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import HoldingsTable from "@/components/portfolio/HoldingsTable";
import DividendSection from "@/components/portfolio/DividendSection";
import DiversificationSection from "@/components/portfolio/DiversificationSection";
import LifetimePortfolioValueChart from "@/components/portfolio/LifetimePortfolioValueChart";
import HoldingsPerformanceHeatmap from "@/components/portfolio/HoldingsPerformanceHeatmap";
import PortfolioDoctorSection from "@/components/portfolio/PortfolioDoctorSection";
import PortfolioSwitcher from "@/components/portfolio/PortfolioSwitcher";
import SharePortfolioModal from "@/components/portfolio/SharePortfolioModal";
import { usePortfolioQuotes } from "@/hooks/usePortfolioQuotes";
import { useCurrency } from "@/context/CurrencyContext";
import { calculateDiversificationHealth } from "@/lib/diversification";
import { formatPercent, cn } from "@/lib/utils";

type PortfolioTab = "overview" | "holdings" | "dividends" | "insights";

const TAB_IDS: PortfolioTab[] = ["overview", "holdings", "dividends", "insights"];

/** Map legacy / alias tab names to the current tabs */
function parseTab(value: string | null): PortfolioTab {
  const v = (value || "").toLowerCase();
  if ((TAB_IDS as string[]).includes(v)) return v as PortfolioTab;
  if (v === "doctor" || v === "diversification" || v === "ai") return "insights";
  return "overview";
}

export default function PortfolioPage() {
  // useSearchParams must sit under a Suspense boundary (Next.js 16 prerendering)
  return (
    <Suspense fallback={null}>
      <PortfolioPageContent />
    </Suspense>
  );
}

function PortfolioPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = parseTab(searchParams.get("tab"));
  const setActiveTab = (tab: PortfolioTab) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "overview") params.delete("tab");
    else params.set("tab", tab);
    const qs = params.toString();
    router.replace(qs ? `/portfolio?${qs}` : "/portfolio", { scroll: false });
  };
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const { holdings, portfolioStats } = usePortfolioQuotes();
  const { formatCurrency, formatSignedCurrency } = useCurrency();

  const dividendCount = useMemo(
    () => holdings.filter((h) => h.hasDividend || h.symbol === "QQQI").length,
    [holdings]
  );

  const health = useMemo(
    () => calculateDiversificationHealth(holdings),
    [holdings]
  );

  const totalValue = portfolioStats.totalValue;
  const unrealizedPL = portfolioStats.unrealizedPL;
  const totalCost = portfolioStats.totalCost;
  const returnPercent = totalCost > 0 ? (unrealizedPL / totalCost) * 100 : 0;
  const isPositive = unrealizedPL >= 0;

  const tabs: {
    id: PortfolioTab;
    label: string;
    labelTh: string;
    badge?: string | number;
    icon: React.ReactNode;
  }[] = [
    {
      id: "overview",
      label: "Overview",
      labelTh: "ภาพรวม",
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
          <polyline points="16 7 22 7 22 13" />
        </svg>
      ),
    },
    {
      id: "holdings",
      label: "Holdings",
      labelTh: "หุ้นที่ถือ",
      badge: holdings.length,
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18" />
          <path d="M9 21V9" />
        </svg>
      ),
    },
    {
      id: "dividends",
      label: "Dividends",
      labelTh: "ปันผล",
      badge: dividendCount > 0 ? dividendCount : undefined,
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
        </svg>
      ),
    },
    {
      id: "insights",
      label: "Insights",
      labelTh: "วิเคราะห์พอร์ต",
      badge: health.score > 0 ? health.score : undefined,
      icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
          <path d="M22 12A10 10 0 0 0 12 2v10z" />
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* 🌟 1. Standardized Page Header */}
      <div className="animate-fade-in-up opacity-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight gradient-text inline-block">
              Portfolio
            </h1>
            <span className="px-2.5 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent text-xs font-semibold inline-flex items-center shrink-0 whitespace-nowrap">
              {holdings.length} {holdings.length === 1 ? "Asset" : "Assets"}
            </span>
          </div>
          <p className="text-sm text-muted mt-1 font-medium">
            Returns, holdings & dividends · ผลตอบแทน หุ้นที่ถือ และเงินปันผล
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            id="share-portfolio-btn"
            onClick={() => setIsShareModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card-bg hover:border-accent/40 hover:bg-accent/5 text-foreground font-semibold text-sm transition-colors cursor-pointer"
            title="Create a summary card to share · สร้างภาพการ์ดสรุปพอร์ตเพื่อแชร์"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
            <span>Share</span>
            <span className="text-muted font-normal">· แชร์พอร์ต</span>
          </button>
        </div>
      </div>

      {/* 🌟 2. Strategy Portfolio Switcher Bar (Dedicated Row) */}
      <div className="animate-fade-in-up opacity-0 w-full">
        <PortfolioSwitcher variant="tabs" />
      </div>

      {/* 🌟 2. Hero KPI Cards Grid (Matching Dashboard Style) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Total Value */}
        <div className="p-5 rounded-2xl animate-fade-in-up opacity-0 relative overflow-hidden transition-all duration-300 group bg-gradient-to-br from-accent/15 via-card-bg to-purple-500/10 border border-accent/30 shadow-[0_4px_24px_rgba(99,102,241,0.12)] hover:border-accent/50 stagger-1">
          <div className="absolute -top-12 -right-12 w-28 h-28 rounded-full blur-[40px] pointer-events-none bg-accent/25 opacity-50 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-center justify-between mb-3 relative z-10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-foreground">
              Total Portfolio Value
            </span>
            <span className="p-2 rounded-xl border bg-accent/10 text-accent border-accent/20 group-hover:scale-105 transition-transform">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </span>
          </div>
          <div className="relative z-10">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight tabular-nums text-foreground">
              {formatCurrency(totalValue)}
            </div>
          </div>
          <div className="relative z-10 mt-1.5">
            <span className="text-xs text-muted font-medium">
              Cost Basis: {formatCurrency(totalCost)}
            </span>
          </div>
        </div>

        {/* Card 2: Unrealized P/L */}
        <div className="glass-card p-5 rounded-2xl animate-fade-in-up opacity-0 relative overflow-hidden transition-all duration-300 group hover:border-border/80 stagger-2">
          <div className={cn(
            "absolute -top-12 -right-12 w-28 h-28 rounded-full blur-[40px] pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity",
            isPositive ? "bg-profit/20" : "bg-loss/20"
          )} />
          <div className="flex items-center justify-between mb-3 relative z-10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Unrealized Return
            </span>
            <span className={cn(
              "p-2 rounded-xl border group-hover:scale-105 transition-transform",
              isPositive
                ? "bg-profit/10 text-profit border-profit/20"
                : "bg-loss/10 text-loss border-loss/20"
            )}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
            </span>
          </div>
          <div className="relative z-10">
            <div className={cn(
              "text-2xl sm:text-3xl font-extrabold font-mono tracking-tight tabular-nums",
              isPositive ? "text-profit" : "text-loss"
            )}>
              {formatSignedCurrency(unrealizedPL)}
            </div>
          </div>
          <div className="relative z-10 mt-1.5 flex items-center gap-1.5">
            <span className={cn(
              "text-xs font-mono font-bold px-1.5 py-0.5 rounded-md",
              isPositive ? "bg-profit/10 text-profit" : "bg-loss/10 text-loss"
            )}>
              {formatPercent(returnPercent)}
            </span>
            <span className="text-xs text-muted">all time</span>
          </div>
        </div>

        {/* Card 3: Health Score — click to open Insights */}
        <button
          type="button"
          onClick={() => setActiveTab("insights")}
          title="See full analysis · ดูผลวิเคราะห์พอร์ต"
          className="glass-card p-5 rounded-2xl animate-fade-in-up opacity-0 relative overflow-hidden transition-all duration-300 group hover:border-accent/40 stagger-3 text-left w-full cursor-pointer"
        >
          <div className="absolute -top-12 -right-12 w-28 h-28 rounded-full blur-[40px] pointer-events-none bg-accent/20 opacity-50 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-center justify-between mb-3 relative z-10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
              Health & Diversification
            </span>
            <span className="p-2 rounded-xl border bg-accent/10 text-accent border-accent/20 group-hover:scale-105 transition-transform">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
                <path d="M22 12A10 10 0 0 0 12 2v10z" />
              </svg>
            </span>
          </div>
          <div className="relative z-10">
            <div className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight tabular-nums text-foreground flex items-baseline gap-2">
              <span>{health.score > 0 ? health.score : "—"}</span>
              {health.score > 0 && (
                <span className="text-sm font-sans font-semibold text-muted">/ 100</span>
              )}
            </div>
          </div>
          <div className="relative z-10 mt-1.5 flex items-center gap-2">
            {health.score > 0 ? (
              <span className={cn(
                "text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border font-mono",
                health.score >= 80 ? "bg-profit/10 text-profit border-profit/20" :
                health.score >= 60 ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                "bg-loss/10 text-loss border-loss/20"
              )}>
                Grade: {health.grade}
              </span>
            ) : (
              <span className="text-xs text-muted">No holdings</span>
            )}
            <span className="text-xs text-muted">
              · {dividendCount} dividend {dividendCount === 1 ? 'payer' : 'payers'}
            </span>
            <span className="ml-auto text-xs font-semibold text-accent opacity-0 group-hover:opacity-100 transition-opacity">
              Details →
            </span>
          </div>
        </button>
      </div>

      {/* Section tabs */}
      <div
        role="tablist"
        aria-label="Portfolio sections"
        className="w-full bg-card-bg p-1.5 rounded-2xl border border-border/80 shadow-sm overflow-x-auto scrollbar-none"
      >
        <div className="flex items-center gap-1.5 min-w-max sm:min-w-0 sm:w-full">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl transition-colors duration-200 whitespace-nowrap cursor-pointer flex-1",
                  isActive
                    ? "bg-accent text-white shadow-md shadow-accent/20"
                    : "text-muted hover:text-foreground hover:bg-muted-bg"
                )}
              >
                {tab.icon}
                <span className="flex flex-col items-start leading-tight">
                  <span className="text-sm font-semibold">{tab.label}</span>
                  <span className={cn("text-xs", isActive ? "text-white/75" : "text-muted")}>
                    {tab.labelTh}
                  </span>
                </span>
                {tab.badge !== undefined && (
                  <span
                    className={cn(
                      "px-1.5 py-0.5 text-xs font-mono font-bold rounded-md",
                      isActive ? "bg-white/20 text-white" : "bg-muted-bg text-muted"
                    )}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Contents */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Lifetime Portfolio Value vs S&P 500 */}
          <LifetimePortfolioValueChart />
          {/* Holdings Returns Heatmap */}
          <HoldingsPerformanceHeatmap />
        </div>
      )}

      {activeTab === "holdings" && (
        <div className="space-y-6">
          <HoldingsTable />
        </div>
      )}

      {activeTab === "dividends" && (
        <div className="space-y-6">
          <DividendSection />
        </div>
      )}

      {activeTab === "insights" && (
        <div className="space-y-6">
          <DiversificationSection />
          <PortfolioDoctorSection />
        </div>
      )}

      {/* Share Portfolio Modal */}
      <SharePortfolioModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
      />
    </div>
  );
}
