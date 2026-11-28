import { NextResponse } from "next/server";
import YahooFinance from "yahoo-finance2";
import {
  COUNTRIES,
  CURATED_COMPANIES,
  matchesCategory,
  type MarketCategory,
  type Sector,
} from "@/lib/market-cap-data";

const yf = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

export interface MarketCapRow {
  rank: number;
  symbol: string;
  name: string;
  country: string;
  flag: string;
  sector: Sector;
  marketCapUSD: number;
  priceUSD: number;
  /** Price in the stock's own trading currency (e.g. THB for .BK) */
  nativePrice: number;
  nativeCurrency: string;
  dayChangePercent: number;
  /** ~30 days of daily closes (native currency, used for sparkline shape) */
  sparkline30d: number[];
}

const VALID_CATEGORIES: MarketCategory[] = [
  "ALL",
  "THAI",
  "TECH",
  "FINANCE",
  "HEALTHCARE",
  "CONSUMER",
  "ENERGY",
];

const MAX_ROWS = 100;
const CACHE_TTL_MS = 180_000; // 3 minutes — shared snapshot across categories
let universeCache: {
  rows: Omit<MarketCapRow, "rank">[];
  updatedAt: string;
  timestamp: number;
} | null = null;

const YAHOO_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  Accept: "application/json",
};

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

interface YahooQuoteLite {
  symbol?: string;
  currency?: string;
  marketCap?: number;
  regularMarketPrice?: number;
  regularMarketChangePercent?: number;
}

/** Batch quotes via Yahoo Finance; falls back to individual quotes if a batch fails. */
async function fetchQuotes(symbols: string[]): Promise<Record<string, YahooQuoteLite>> {
  const map: Record<string, YahooQuoteLite> = {};
  await Promise.all(
    chunk(symbols, 20).map(async (group) => {
      try {
        const res = (await yf.quote(group)) as unknown as YahooQuoteLite[];
        for (const q of res ?? []) {
          if (q?.symbol) map[q.symbol] = q;
        }
      } catch {
        await Promise.allSettled(
          group.map(async (sym) => {
            try {
              const q = (await yf.quote(sym)) as unknown as YahooQuoteLite;
              if (q?.symbol) map[q.symbol] = q;
            } catch {
              /* skip unavailable symbol */
            }
          })
        );
      }
    })
  );
  return map;
}

/** Units of each currency per 1 USD (e.g. { THB: 33.9, EUR: 0.91 }). */
async function fetchFxRates(currencies: string[]): Promise<Record<string, number>> {
  const rates: Record<string, number> = {
    USD: 1,
    // Safe fallback FX baselines if an FX pair quote fails transiently
    THB: 34.0,
    SAR: 3.75,
    KRW: 1350,
    HKD: 7.8,
    CNY: 7.1,
    TWD: 32.5,
    EUR: 0.92,
    CHF: 0.86,
    INR: 85.0,
    AUD: 1.52,
    GBP: 0.79,
    JPY: 150,
    CAD: 1.38,
    DKK: 6.85,
    BRL: 5.7,
  };
  const needed = currencies.filter((cur) => cur && cur !== "USD");
  if (needed.length === 0) return rates;
  try {
    const res = (await yf.quote(needed.map((cur) => `${cur}=X`))) as unknown as YahooQuoteLite[];
    for (const q of res ?? []) {
      const cur = String(q?.symbol || "").replace("=X", "");
      if (cur && q?.regularMarketPrice && q.regularMarketPrice > 0) rates[cur] = q.regularMarketPrice;
    }
  } catch {
    /* keep baseline FX rates on error */
  }
  return rates;
}

async function fetchSparklines(symbols: string[]): Promise<Record<string, number[]>> {
  const out: Record<string, number[]> = {};
  await Promise.all(
    chunk(symbols, 8).map(async (group) => {
      const url = `https://query2.finance.yahoo.com/v7/finance/spark?symbols=${encodeURIComponent(
        group.join(",")
      )}&range=1mo&interval=1d`;
      try {
        const res = await fetch(url, {
          headers: YAHOO_HEADERS,
          next: { revalidate: 180 },
        });
        if (!res.ok) return;
        const data = await res.json();
        for (const item of data?.spark?.result ?? []) {
          const closes: unknown[] =
            item?.response?.[0]?.indicators?.quote?.[0]?.close ?? [];
          const clean = closes.filter(
            (v): v is number => typeof v === "number" && Number.isFinite(v)
          );
          if (item?.symbol && clean.length > 1) out[item.symbol] = clean;
        }
      } catch {
        /* sparkline is optional */
      }
    })
  );
  return out;
}

async function buildUniverse(): Promise<Omit<MarketCapRow, "rank">[]> {
  const symbols = CURATED_COMPANIES.map((c) => c.symbol);

  const [quotes, sparks] = await Promise.all([
    fetchQuotes(symbols),
    fetchSparklines(symbols),
  ]);

  const currencies = [
    ...new Set(Object.values(quotes).map((q) => q?.currency as string)),
  ];
  const fx = await fetchFxRates(currencies);

  const rows: Omit<MarketCapRow, "rank">[] = [];
  for (const meta of CURATED_COMPANIES) {
    const q = quotes[meta.symbol];
    const currency = q?.currency ?? "";
    const rate = fx[currency];
    if (!q || !q.marketCap || q.marketCap <= 0 || !q.regularMarketPrice || q.regularMarketPrice <= 0 || !rate) continue;

    const country = COUNTRIES[meta.countryCode] ?? {
      name: meta.countryCode,
      flag: "",
    };
    rows.push({
      symbol: meta.symbol,
      name: meta.name,
      country: country.name,
      flag: country.flag,
      sector: meta.sector,
      marketCapUSD: q.marketCap / rate,
      priceUSD: q.regularMarketPrice / rate,
      nativePrice: q.regularMarketPrice,
      nativeCurrency: currency,
      dayChangePercent:
        typeof q.regularMarketChangePercent === "number"
          ? q.regularMarketChangePercent
          : 0,
      sparkline30d: sparks[meta.symbol] ?? [],
    });
  }

  rows.sort((a, b) => b.marketCapUSD - a.marketCapUSD);
  return rows;
}

function rankForCategory(
  rows: Omit<MarketCapRow, "rank">[],
  category: MarketCategory
): MarketCapRow[] {
  const metaBySymbol = new Map(CURATED_COMPANIES.map((c) => [c.symbol, c]));
  return rows
    .filter((r) => {
      const meta = metaBySymbol.get(r.symbol);
      return meta ? matchesCategory(meta, category) : false;
    })
    .slice(0, MAX_ROWS)
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawCat = (searchParams.get("category") || "ALL").toUpperCase() as MarketCategory;
  const category: MarketCategory = VALID_CATEGORIES.includes(rawCat)
    ? rawCat
    : "ALL";

  try {
    if (!universeCache || Date.now() - universeCache.timestamp > CACHE_TTL_MS) {
      const rows = await buildUniverse();
      if (rows.length === 0) {
        throw new Error("No quotes returned from Yahoo Finance");
      }
      universeCache = {
        rows,
        updatedAt: new Date().toISOString(),
        timestamp: Date.now(),
      };
    }

    const ranked = rankForCategory(universeCache.rows, category);

    return NextResponse.json({
      rows: ranked,
      updatedAt: universeCache.updatedAt,
      category,
      source: "Yahoo Finance",
    });
  } catch (error: unknown) {
    console.error("Market Cap API error:", error);
    if (universeCache) {
      const ranked = rankForCategory(universeCache.rows, category);
      return NextResponse.json({
        rows: ranked,
        updatedAt: universeCache.updatedAt,
        category,
        source: "Yahoo Finance",
        stale: true,
      });
    }
    return NextResponse.json(
      {
        rows: [],
        error: "Market data is temporarily unavailable. Please try again shortly.",
      },
      { status: 502 }
    );
  }
}
