"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import CompanyLogo from "@/components/common/CompanyLogo";
import AddTransactionModal from "@/components/transactions/AddTransactionModal";
import { useCurrency } from "@/context/CurrencyContext";
import { useTransactions } from "@/context/TransactionContext";
import { useWatchlist } from "@/context/WatchlistContext";
import type { MarketCapRow } from "@/app/api/market-cap/route";
import type { MarketCategory } from "@/lib/market-cap-data";
import { cn, formatPercent } from "@/lib/utils";

type SortKey = "marketCap" | "price" | "change";
type SortDir = "desc" | "asc";

const CATEGORIES: { id: MarketCategory; label: string; labelTh: string }[] = [
  { id: "ALL", label: "Global Top 100", labelTh: "อันดับโลก" },
  { id: "THAI", label: "Thai SET", labelTh: "หุ้นไทยใหญ่สุด" },
  { id: "TECH", label: "Tech & AI", labelTh: "เทคโนโลยี" },
  { id: "FINANCE", label: "Financials", labelTh: "การเงิน & ธนาคาร" },
  { id: "HEALTHCARE", label: "Healthcare", labelTh: "สุขภาพ & ยา" },
  { id: "CONSUMER", label: "Retail & Consumer", labelTh: "ค้าปลีก & บริโภค" },
  { id: "ENERGY", label: "Energy", labelTh: "พลังงาน" },
];

function formatCompactMarketCap(
  usdValue: number,
  currency: "USD" | "THB",
  exchangeRate: number
): string {
  const val = currency === "THB" ? usdValue * exchangeRate : usdValue;
  const sym = currency === "THB" ? "฿" : "$";
  if (val >= 1e12) return `${sym}${(val / 1e12).toFixed(3)} T`;
  if (val >= 1e9) return `${sym}${(val / 1e9).toFixed(2)} B`;
  if (val >= 1e6) return `${sym}${(val / 1e6).toFixed(1)} M`;
  return `${sym}${val.toLocaleString()}`;
}

function Sparkline30d({ points }: { points?: number[] }) {
  if (!points || points.length < 2) {
    return <span className="text-xs text-muted font-mono">—</span>;
  }
  const width = 116;
  const height = 32;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const isUp = points[points.length - 1] >= points[0];
  const strokeColor = isUp ? "var(--profit)" : "var(--loss)";
  const coords = points
    .map((p, idx) => {
      const x = (idx / (points.length - 1)) * (width - 4) + 2;
      const y = height - 4 - ((p - min) / span) * (height - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}

export default function MarketCapPage() {
  const router = useRouter();
  const { currency, exchangeRate, formatCurrency } = useCurrency();
  const { allHoldings } = useTransactions();
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();

  const [rows, setRows] = useState<MarketCapRow[]>([]);
  const [loadedCategory, setLoadedCategory] = useState<MarketCategory | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [category, setCategory] = useState<MarketCategory>("ALL");
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("marketCap");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const isLoading = loadedCategory !== category;

  // Quick Trade Modal state
  const [tradeTarget, setTradeTarget] = useState<MarketCapRow | null>(null);

  const ownedSymbols = useMemo(
    () => new Set(allHoldings.map((h) => h.symbol.toUpperCase())),
    [allHoldings]
  );

  useEffect(() => {
    let active = true;
    fetch(`/api/market-cap?category=${encodeURIComponent(category)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setRows(Array.isArray(data.rows) ? data.rows : []);
        setUpdatedAt(data.updatedAt ?? null);
        setLoadError(data.error ?? null);
      })
      .catch(() => {
        if (!active) return;
        setRows([]);
        setLoadError("Could not load market data. Please try again.");
      })
      .finally(() => {
        if (active) setLoadedCategory(category);
      });
    return () => {
      active = false;
    };
  }, [category]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (!q) return true;
      return (
        r.symbol.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.country.toLowerCase().includes(q) ||
        r.sector.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      let diff = 0;
      if (sortKey === "marketCap") diff = a.marketCapUSD - b.marketCapUSD;
      else if (sortKey === "price") diff = a.priceUSD - b.priceUSD;
      else if (sortKey === "change") diff = a.dayChangePercent - b.dayChangePercent;
      return sortDir === "desc" ? -diff : diff;
    });

    return list;
  }, [rows, search, sortKey, sortDir]);

  const totalMarketCapUSD = useMemo(
    () => filteredAndSorted.reduce((sum, r) => sum + r.marketCapUSD, 0),
    [filteredAndSorted]
  );

  const maxMarketCapUSD = useMemo(
    () =>
      filteredAndSorted.length > 0
        ? Math.max(...filteredAndSorted.map((r) => r.marketCapUSD))
        : 1,
    [filteredAndSorted]
  );

  const topCompany = useMemo(() => {
    if (filteredAndSorted.length === 0) return null;
    return [...filteredAndSorted].sort((a, b) => b.marketCapUSD - a.marketCapUSD)[0];
  }, [filteredAndSorted]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div className="animate-fade-in-up opacity-0 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight gradient-text inline-block">
              Companies by Market Cap
            </h1>
            <span className="px-2.5 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent text-xs font-semibold shrink-0">
              {filteredAndSorted.length} Companies
            </span>
          </div>
          <p className="text-sm text-muted mt-1 font-medium">
            Largest companies ranked by market capitalization · จัดอันดับบริษัทตามมูลค่าตลาด
          </p>
          <p className="text-xs text-muted mt-0.5">
            Source: Yahoo Finance (normalized to USD via live FX)
            {updatedAt && ` · Updated ${new Date(updatedAt).toLocaleTimeString()}`}
          </p>
        </div>
      </div>

      {/* Summary KPI Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 rounded-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-muted block">
            Total Market Cap · มูลค่าตลาดรวม
          </span>
          <div className="text-2xl font-extrabold font-mono text-foreground mt-1 tabular-nums">
            {isLoading ? (
              <div className="w-28 h-7 skeleton-shimmer rounded-lg" />
            ) : (
              formatCompactMarketCap(totalMarketCapUSD, currency, exchangeRate)
            )}
          </div>
          <span className="text-xs text-muted mt-0.5 block">
            Across {filteredAndSorted.length} ranked companies
          </span>
        </div>

        <div className="glass-card p-4 rounded-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-muted block">
            #1 Largest Company · อันดับ 1 ในกลุ่มนี้
          </span>
          {isLoading || !topCompany ? (
            <div className="w-36 h-7 skeleton-shimmer rounded-lg mt-1" />
          ) : (
            <div className="flex items-center justify-between mt-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <CompanyLogo symbol={topCompany.symbol} name={topCompany.name} size="sm" />
                <div className="min-w-0">
                  <div className="text-base font-extrabold text-foreground truncate">
                    {topCompany.name}
                  </div>
                  <div className="text-xs font-mono text-muted">
                    {topCompany.symbol} ·{" "}
                    {formatCompactMarketCap(topCompany.marketCapUSD, currency, exchangeRate)}
                  </div>
                </div>
              </div>
              <span className="text-lg">{topCompany.flag}</span>
            </div>
          )}
        </div>

        <div className="glass-card p-4 rounded-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-muted block">
            In Your Portfolio · หุ้นที่คุณมีในพอร์ต
          </span>
          <div className="text-2xl font-extrabold font-mono text-accent mt-1 tabular-nums">
            {filteredAndSorted.filter((r) => ownedSymbols.has(r.symbol.toUpperCase())).length}
            <span className="text-sm font-sans font-semibold text-muted ml-1.5">
              / {filteredAndSorted.length} companies
            </span>
          </div>
          <span className="text-xs text-muted mt-0.5 block">
            Click any row to view its live chart & AI analysis
          </span>
        </div>
      </div>

      {/* Category Filter Tabs + Search Input */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none bg-card-bg p-1.5 rounded-2xl border border-border/80">
          {CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={cn(
                  "px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex items-center gap-1.5",
                  active
                    ? "bg-accent text-white shadow-xs"
                    : "text-muted hover:text-foreground hover:bg-muted-bg"
                )}
              >
                <span>{cat.label}</span>
                <span className={cn("text-[11px]", active ? "text-white/80" : "text-muted")}>
                  · {cat.labelTh}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter company, ticker, country..."
            className="w-full rounded-xl border border-border bg-card-bg py-2 pl-9 pr-8 text-xs text-foreground focus:border-accent focus:outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-foreground cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Main Ranking Table */}
      <div className="glass-card rounded-2xl overflow-hidden border border-border/80">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border/80 bg-muted-bg/40 text-xs font-bold text-muted uppercase tracking-wider">
                <th className="py-3.5 pl-4 pr-2 w-14 text-center">Rank</th>
                <th className="py-3.5 px-3 min-w-[230px]">
                  Name <span className="font-normal text-muted/80 normal-case">· บริษัท</span>
                </th>
                <th className="py-3.5 px-3 text-right">
                  <button
                    onClick={() => handleSort("marketCap")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer uppercase font-bold"
                  >
                    <span>Market Cap</span>
                    {sortKey === "marketCap" && <span>{sortDir === "desc" ? "↓" : "↑"}</span>}
                  </button>
                </th>
                <th className="py-3.5 px-3 text-right">
                  <button
                    onClick={() => handleSort("price")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer uppercase font-bold"
                  >
                    <span>Price</span>
                    {sortKey === "price" && <span>{sortDir === "desc" ? "↓" : "↑"}</span>}
                  </button>
                </th>
                <th className="py-3.5 px-3 text-right">
                  <button
                    onClick={() => handleSort("change")}
                    className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer uppercase font-bold"
                  >
                    <span>Today</span>
                    {sortKey === "change" && <span>{sortDir === "desc" ? "↓" : "↑"}</span>}
                  </button>
                </th>
                <th className="py-3.5 px-3 text-center hidden md:table-cell">
                  Price (30 days)
                </th>
                <th className="py-3.5 px-3 hidden sm:table-cell">
                  Country <span className="font-normal text-muted/80 normal-case">· ประเทศ</span>
                </th>
                <th className="py-3.5 pl-2 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50 text-sm">
              {isLoading ? (
                Array.from({ length: 15 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-4 pl-4 pr-2 text-center">
                      <div className="w-5 h-4 skeleton-shimmer rounded mx-auto" />
                    </td>
                    <td className="py-4 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl skeleton-shimmer shrink-0" />
                        <div className="space-y-1.5">
                          <div className="w-32 h-4 skeleton-shimmer rounded" />
                          <div className="w-16 h-3 skeleton-shimmer rounded" />
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-3 text-right">
                      <div className="w-20 h-4 skeleton-shimmer rounded ml-auto" />
                    </td>
                    <td className="py-4 px-3 text-right">
                      <div className="w-16 h-4 skeleton-shimmer rounded ml-auto" />
                    </td>
                    <td className="py-4 px-3 text-right">
                      <div className="w-14 h-5 skeleton-shimmer rounded ml-auto" />
                    </td>
                    <td className="py-4 px-3 hidden md:table-cell">
                      <div className="w-24 h-6 skeleton-shimmer rounded mx-auto" />
                    </td>
                    <td className="py-4 px-3 hidden sm:table-cell">
                      <div className="w-20 h-4 skeleton-shimmer rounded" />
                    </td>
                    <td className="py-4 pl-2 pr-4 text-right">
                      <div className="w-16 h-7 skeleton-shimmer rounded ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted text-sm">
                    {loadError
                      ? `${loadError} · ไม่สามารถโหลดข้อมูลได้ในขณะนี้`
                      : search.trim()
                      ? `No companies match “${search}”`
                      : "No companies in this category"}
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((row, index) => {
                  const isPositive = row.dayChangePercent >= 0;
                  const inPortfolio = ownedSymbols.has(row.symbol.toUpperCase());
                  const savedInWatchlist = isInWatchlist(row.symbol);
                  const barPct = Math.max(
                    3,
                    Math.min(100, (row.marketCapUSD / maxMarketCapUSD) * 100)
                  );
                  const displayRank =
                    sortKey === "marketCap" && sortDir === "desc" && !search.trim()
                      ? row.rank
                      : index + 1;

                  return (
                    <tr
                      key={`${row.symbol}-${row.rank}`}
                      onClick={() => router.push(`/?symbol=${encodeURIComponent(row.symbol)}`)}
                      className="table-row-hover cursor-pointer group"
                    >
                      {/* 1. Rank */}
                      <td className="py-3.5 pl-4 pr-2 text-center font-mono text-xs font-bold text-muted tabular-nums">
                        {displayRank}
                      </td>

                      {/* 2. Company Name + Logo + Ticker */}
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CompanyLogo symbol={row.symbol} name={row.name} size="md" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-foreground group-hover:text-accent transition-colors truncate">
                                {row.name}
                              </span>
                              {inPortfolio && (
                                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-accent/15 text-accent border border-accent/25 shrink-0">
                                  In Portfolio
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs font-mono font-semibold text-muted">
                                {row.symbol}
                              </span>
                              <span className="text-xs text-muted/70">· {row.sector}</span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 3. Market Cap */}
                      <td className="py-3.5 px-3 text-right">
                        <div className="font-mono font-bold text-foreground tabular-nums">
                          {formatCompactMarketCap(row.marketCapUSD, currency, exchangeRate)}
                        </div>
                        <div className="w-24 h-1 bg-border/60 rounded-full overflow-hidden ml-auto mt-1">
                          <div
                            className="h-full bg-accent/70 rounded-full"
                            style={{ width: `${barPct}%` }}
                          />
                        </div>
                      </td>

                      {/* 4. Price */}
                      <td className="py-3.5 px-3 text-right font-mono font-semibold text-foreground tabular-nums">
                        {formatCurrency(row.priceUSD)}
                      </td>

                      {/* 5. Today % */}
                      <td className="py-3.5 px-3 text-right">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 font-mono text-xs font-bold px-2 py-1 rounded-lg border tabular-nums",
                            isPositive
                              ? "bg-profit/10 text-profit border-profit/20"
                              : "bg-loss/10 text-loss border-loss/20"
                          )}
                        >
                          <span>{isPositive ? "▲" : "▼"}</span>
                          <span>{formatPercent(row.dayChangePercent)}</span>
                        </span>
                      </td>

                      {/* 6. Price (30 days) Sparkline */}
                      <td className="py-3.5 px-3 hidden md:table-cell">
                        <div className="flex items-center justify-center">
                          <Sparkline30d points={row.sparkline30d} />
                        </div>
                      </td>

                      {/* 7. Country */}
                      <td className="py-3.5 px-3 hidden sm:table-cell">
                        <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                          <span className="text-base leading-none">{row.flag}</span>
                          <span>{row.country}</span>
                        </div>
                      </td>

                      {/* 8. Quick Actions */}
                      <td
                        className="py-3.5 pl-2 pr-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (savedInWatchlist) removeFromWatchlist(row.symbol);
                              else addToWatchlist(row.symbol, row.name);
                            }}
                            title={
                              savedInWatchlist
                                ? "Remove from Watchlist · ลบจากรายการจับตา"
                                : "Add to Watchlist · เพิ่มในรายการจับตา"
                            }
                            className={cn(
                              "p-1.5 rounded-lg border transition-colors cursor-pointer",
                              savedInWatchlist
                                ? "bg-amber-500/15 text-amber-500 border-amber-500/30"
                                : "bg-muted-bg/60 text-muted border-border hover:text-foreground"
                            )}
                          >
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill={savedInWatchlist ? "currentColor" : "none"}
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            onClick={() => setTradeTarget(row)}
                            title={`Buy ${row.symbol} · บันทึกซื้อหุ้น`}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 hover:bg-emerald-500 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            + Buy
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddTransactionModal
        isOpen={!!tradeTarget}
        onClose={() => setTradeTarget(null)}
        initialSymbol={tradeTarget?.symbol || ""}
        initialName={tradeTarget?.name || ""}
        initialPrice={tradeTarget ? Number(tradeTarget.nativePrice.toFixed(2)) : undefined}
        initialType="BUY"
      />
    </div>
  );
}
