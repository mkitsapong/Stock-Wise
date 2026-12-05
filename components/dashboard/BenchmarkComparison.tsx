"use client";

import { useEffect, useMemo, useState } from "react";
import { useTransactions, type Transaction } from "@/context/TransactionContext";
import { useCurrency } from "@/context/CurrencyContext";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from "recharts";
import { cn } from "@/lib/utils";

interface DataPoint {
  isoDate: string;
  date: string;
  portfolio?: number;
  sp500?: number;
  nasdaq?: number;
}

interface PeriodOption {
  label: string;
  range: string;
  interval: string;
}

const PERIODS: PeriodOption[] = [
  { label: "1M", range: "1mo", interval: "1d" },
  { label: "3M", range: "3mo", interval: "1d" },
  { label: "6M", range: "6mo", interval: "1d" },
  { label: "1Y", range: "1y", interval: "1d" },
  { label: "MAX", range: "5y", interval: "1d" },
];

interface TooltipPayloadItem {
  dataKey?: string;
  name?: string;
  value?: number;
  color?: string;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-card px-3 py-2 text-xs border border-border/60 shadow-xl rounded-xl">
      <p className="text-muted font-medium mb-1">{label}</p>
      {payload.map((p) => {
        const val = typeof p.value === "number" ? p.value : 100;
        const pct = val - 100;
        return (
          <p key={p.dataKey} style={{ color: p.color }} className="font-semibold font-mono tabular-nums">
            {p.name}: {pct >= 0 ? "+" : ""}
            {pct.toFixed(2)}% ({val.toFixed(1)})
          </p>
        );
      })}
    </div>
  );
}

interface DatedSeries {
  dates: string[]; // sorted "YYYY-MM-DD"
  prices: number[];
}

function extractDatedSeries(sparkItem: unknown): DatedSeries {
  const item = sparkItem as {
    response?: Array<{
      timestamp?: number[];
      indicators?: { quote?: Array<{ close?: Array<number | null> }> };
    }>;
  };
  const resp = item?.response?.[0];
  const timestamps = resp?.timestamp ?? [];
  const closes = resp?.indicators?.quote?.[0]?.close ?? [];
  const byDate = new Map<string, number>();

  for (let i = 0; i < timestamps.length; i++) {
    const ts = timestamps[i];
    const close = closes[i];
    if (typeof ts === "number" && typeof close === "number" && Number.isFinite(close) && close > 0) {
      const iso = new Date(ts * 1000).toISOString().split("T")[0];
      byDate.set(iso, close);
    }
  }

  const dates = Array.from(byDate.keys()).sort();
  const prices = dates.map((d) => byDate.get(d)!);
  return { dates, prices };
}

/** Find latest close on or before `isoDate` (or earliest available close if before series start). */
function getPriceOnOrBefore(series: DatedSeries | undefined, isoDate: string): number | undefined {
  if (!series || series.dates.length === 0) return undefined;
  const { dates, prices } = series;
  if (isoDate <= dates[0]) return prices[0];
  let lo = 0;
  let hi = dates.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (dates[mid] === isoDate) return prices[mid];
    if (dates[mid] < isoDate) lo = mid + 1;
    else hi = mid - 1;
  }
  return hi >= 0 ? prices[hi] : prices[0];
}

function getTxUnitPriceUSD(tx: Transaction, exchangeRate: number): number {
  if (typeof tx.priceUSD === "number" && tx.priceUSD > 0) return tx.priceUSD;
  const isThai = tx.currency === "THB" || tx.symbol.toUpperCase().endsWith(".BK");
  return isThai ? tx.price / (exchangeRate || 34.5) : tx.price;
}

export default function BenchmarkComparison({ className }: { className?: string }) {
  const { transactions } = useTransactions();
  const { exchangeRate } = useCurrency();

  const [period, setPeriod] = useState<PeriodOption>(PERIODS[0]);
  const [chartData, setChartData] = useState<DataPoint[]>([]);
  const [returns, setReturns] = useState({ portfolio: 0, sp500: 0, nasdaq: 0 });
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const sortedTxs = useMemo(() => {
    return [...transactions]
      .filter((t) => t.date && t.shares > 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [transactions]);

  const txSymbols = useMemo(() => {
    const set = new Set<string>();
    for (const tx of sortedTxs) {
      if (tx.symbol) set.add(tx.symbol.trim().toUpperCase());
    }
    return Array.from(set).sort();
  }, [sortedTxs]);

  const earliestTxDate = sortedTxs.length > 0 ? sortedTxs[0].date : null;

  const requestKey = useMemo(() => {
    if (sortedTxs.length === 0) return "empty";
    const txSig = sortedTxs
      .map((t) => `${t.id}:${t.type}:${t.symbol}:${t.shares}:${t.price}:${t.date}`)
      .join("|");
    return `${period.label}:${txSig}`;
  }, [sortedTxs, period.label]);

  const isLoading = sortedTxs.length > 0 && loadedKey !== requestKey;

  useEffect(() => {
    if (sortedTxs.length === 0) return;

    let active = true;
    const allSymbols = ["^GSPC", "^IXIC", ...txSymbols];

    // If MAX is selected and earliest transaction is >5 years ago, switch to weekly max history
    let queryRange = period.range;
    let queryInterval = period.interval;
    if (period.label === "MAX" && earliestTxDate) {
      const yearsAgo =
        (Date.now() - new Date(earliestTxDate).getTime()) / (1000 * 60 * 60 * 24 * 365.25);
      if (yearsAgo > 5) {
        queryRange = "max";
        queryInterval = "1wk";
      }
    }

    fetch(
      `/api/quotes?symbols=${encodeURIComponent(allSymbols.join(","))}&range=${queryRange}&interval=${queryInterval}`
    )
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        const spark: Array<{ symbol?: string }> = data?.spark?.result ?? [];
        const seriesMap: Record<string, DatedSeries> = {};
        for (const item of spark) {
          if (item?.symbol) {
            seriesMap[item.symbol.toUpperCase()] = extractDatedSeries(item);
          }
        }

        const spSeries = seriesMap["^GSPC"];
        const nasdaqSeries = seriesMap["^IXIC"];

        if (!spSeries || spSeries.dates.length === 0) {
          setChartData([]);
          setReturns({ portfolio: 0, sp500: 0, nasdaq: 0 });
          return;
        }

        // For MAX, clip timeline to start at the user's earliest transaction date
        let timelineDates = spSeries.dates;
        if (period.label === "MAX" && earliestTxDate) {
          const clipped = spSeries.dates.filter((d) => d >= earliestTxDate);
          if (clipped.length >= 2) timelineDates = clipped;
        }

        const firstDate = timelineDates[0];
        const firstSP = getPriceOnOrBefore(spSeries, firstDate) ?? 1;
        const firstNasdaq = getPriceOnOrBefore(nasdaqSeries, firstDate) ?? 1;

        // Time-Weighted Return (TWR) chain-linking across timelineDates
        const sharesHeld: Record<string, number> = {};
        const fallbackPriceUSD: Record<string, number> = {};
        let txIdx = 0;

        const applyTx = (tx: Transaction) => {
          const sym = tx.symbol.trim().toUpperCase();
          const unitUSD = getTxUnitPriceUSD(tx, exchangeRate);
          if (unitUSD > 0) fallbackPriceUSD[sym] = unitUSD;

          if (tx.type === "BUY") {
            sharesHeld[sym] = (sharesHeld[sym] || 0) + tx.shares;
          } else if (tx.type === "SELL") {
            sharesHeld[sym] = Math.max(0, (sharesHeld[sym] || 0) - tx.shares);
          }
        };

        const valueHoldingsAt = (isoDate: string): number => {
          let totalUSD = 0;
          for (const [sym, shares] of Object.entries(sharesHeld)) {
            if (shares <= 0) continue;
            const rawClose = getPriceOnOrBefore(seriesMap[sym], isoDate);
            let priceUSD: number | undefined;
            if (rawClose !== undefined && rawClose > 0) {
              priceUSD = sym.endsWith(".BK") ? rawClose / (exchangeRate || 34.5) : rawClose;
            } else {
              priceUSD = fallbackPriceUSD[sym];
            }
            if (priceUSD && priceUSD > 0) {
              totalUSD += shares * priceUSD;
            }
          }
          return totalUSD;
        };

        // Apply all transactions up to and including the first chart date
        while (txIdx < sortedTxs.length && sortedTxs[txIdx].date <= firstDate) {
          applyTx(sortedTxs[txIdx]);
          txIdx++;
        }

        let portfolioIndex = 100;
        const points: DataPoint[] = [];

        for (let i = 0; i < timelineDates.length; i++) {
          const iso = timelineDates[i];

          if (i > 0) {
            const prevIso = timelineDates[i - 1];
            // 1. Measure pure market movement of existing holdings over (prevIso -> iso)
            const prevVal = valueHoldingsAt(prevIso);
            const currValBeforeFlows = valueHoldingsAt(iso);
            if (prevVal > 0 && currValBeforeFlows > 0) {
              portfolioIndex = portfolioIndex * (currValBeforeFlows / prevVal);
            }

            // 2. Apply any BUY/SELL cashflows that occurred in (prevIso, iso]
            while (txIdx < sortedTxs.length && sortedTxs[txIdx].date <= iso) {
              applyTx(sortedTxs[txIdx]);
              txIdx++;
            }
          }

          const spPrice = getPriceOnOrBefore(spSeries, iso);
          const nasdaqPrice = getPriceOnOrBefore(nasdaqSeries, iso);

          const displayLabel = new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            ...(period.label === "MAX" ? { year: "2-digit" } : {}),
          });

          points.push({
            isoDate: iso,
            date: displayLabel,
            portfolio: Number(portfolioIndex.toFixed(2)),
            sp500: spPrice && firstSP > 0 ? Number(((spPrice / firstSP) * 100).toFixed(2)) : undefined,
            nasdaq:
              nasdaqPrice && firstNasdaq > 0
                ? Number(((nasdaqPrice / firstNasdaq) * 100).toFixed(2))
                : undefined,
          });
        }

        const lastPt = points[points.length - 1];
        setChartData(points);
        setReturns({
          portfolio: (lastPt?.portfolio ?? 100) - 100,
          sp500: (lastPt?.sp500 ?? 100) - 100,
          nasdaq: (lastPt?.nasdaq ?? 100) - 100,
        });
      })
      .catch((err) => {
        console.error("[Benchmark]", err);
      })
      .finally(() => {
        if (active) setLoadedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [requestKey, sortedTxs, txSymbols, period, earliestTxDate, exchangeRate]);

  return (
    <div className={cn("glass-card p-6 flex flex-col h-full animate-fade-in-up opacity-0 stagger-3", className)}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
              <polyline points="16 7 22 7 22 13" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">Benchmark Comparison</h2>
            <p className="text-xs text-muted">
              Time-weighted return vs S&P 500 & NASDAQ · เทียบผลตอบแทนกับดัชนี ({period.label})
            </p>
          </div>
        </div>

        {/* Period Selector */}
        <div className="flex gap-1 p-1 bg-muted-bg rounded-xl self-start sm:self-auto">
          {PERIODS.map((p) => (
            <button
              key={p.label}
              onClick={() => setPeriod(p)}
              className={cn(
                "px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                period.label === p.label
                  ? "bg-accent text-white shadow-sm"
                  : "text-muted hover:text-foreground"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Return Summary Cards */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: "My Portfolio", value: returns.portfolio },
          { label: "S&P 500", value: returns.sp500 },
          { label: "NASDAQ", value: returns.nasdaq },
        ].map((item) => {
          const val = sortedTxs.length === 0 ? 0 : item.value;
          return (
            <div key={item.label} className="bg-muted-bg/50 rounded-xl p-3 border border-border/40 text-center">
              <span className="text-xs text-muted font-semibold block mb-1">{item.label}</span>
              <span
                className={cn(
                  "text-lg font-bold font-mono tabular-nums",
                  val > 0 ? "text-profit" : val < 0 ? "text-loss" : "text-muted"
                )}
              >
                {val >= 0 ? "+" : ""}
                {val.toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>

      {/* Chart */}
      {isLoading ? (
        <div className="h-48 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        </div>
      ) : sortedTxs.length === 0 || chartData.length === 0 ? (
        <div className="h-48 flex items-center justify-center text-muted text-sm">
          Add stocks to your portfolio to compare against S&P 500 & NASDAQ · เพิ่มหุ้นในพอร์ตเพื่อดูกราฟเปรียบเทียบ
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: "var(--muted)" }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={["auto", "auto"]}
              tick={{ fontSize: 11, fill: "var(--muted)" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => `${v.toFixed(0)}`}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={100} stroke="var(--border)" strokeDasharray="4 4" />
            <Line
              type="monotone"
              dataKey="portfolio"
              stroke="#10b981"
              strokeWidth={2}
              dot={false}
              name="My Portfolio"
              connectNulls
            />
            <Line
              type="monotone"
              dataKey="sp500"
              stroke="#f59e0b"
              strokeWidth={1.5}
              dot={false}
              name="S&P 500"
              connectNulls
              strokeDasharray="4 2"
            />
            <Line
              type="monotone"
              dataKey="nasdaq"
              stroke="#3b82f6"
              strokeWidth={1.5}
              dot={false}
              name="NASDAQ"
              connectNulls
              strokeDasharray="4 2"
            />
            <Legend
              iconType="line"
              wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              formatter={(value) => <span style={{ color: "var(--muted)" }}>{value}</span>}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
