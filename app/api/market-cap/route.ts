import { NextResponse } from "next/server";
import YahooFinance from "yahoo-finance2";
import { CURATED_COMPANIES, type RankedCompanyMeta } from "@/lib/market-cap-data";

const yf = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

export interface MarketCapRow {
  symbol: string;
  name: string;
  country: string;
  countryCode: string;
  flag: string;
  sector: RankedCompanyMeta["sector"];
  marketCapUSD: number;
  priceUSD: number;
  nativePrice: number;
  nativeCurrency: "USD" | "THB";
  dayChangePercent: number;
  sparkline30d: number[];
}

let cachedResponse: { rows: MarketCapRow[]; updatedAt: string; timestamp: number } | null = null;
const CACHE_TTL_MS = 120_000; // 2 minutes

async function fetchSparkChunk(symbols: string[]): Promise<Record<string, number[]>> {
  const out: Record<string, number[]> = {};
  if (symbols.length === 0) return out;
  const url = `https://query2.finance.yahoo.com/v7/finance/spark?symbols=${encodeURIComponent(
    symbols.join(",")
  )}&range=1mo&interval=1d`;
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "application/json",
      },
      next: { revalidate: 120 },
    });
    if (!res.ok) return out;
    const data = await res.json();
    const results = data?.spark?.result || [];
    for (const item of results) {
      const sym = item?.symbol;
      const closes: unknown[] = item?.response?.[0]?.indicators?.quote?.[0]?.close || [];
      const clean = closes.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
      if (sym && clean.length > 1) {
        out[sym] = clean.slice(-20);
      }
    }
  } catch {
    // ignore spark errors — fallback sparkline will be used
  }
  return out;
}

export async function GET() {
  if (cachedResponse && Date.now() - cachedResponse.timestamp < CACHE_TTL_MS) {
    return NextResponse.json({
      rows: cachedResponse.rows,
      updatedAt: cachedResponse.updatedAt,
    });
  }

  const symbols = CURATED_COMPANIES.map((c) => c.symbol);
  const THB_PER_USD = 34.5;

  // 1. Fetch quotes in parallel batches via yahoo-finance2
  const quoteMap: Record<string, any> = {};
  const QUOTE_CHUNK = 15;
  const quoteChunks: string[][] = [];
  for (let i = 0; i < symbols.length; i += QUOTE_CHUNK) {
    quoteChunks.push(symbols.slice(i, i + QUOTE_CHUNK));
  }

  await Promise.allSettled(
    quoteChunks.map(async (chunk) => {
      try {
        const res = (await yf.quote(chunk)) as any[];
        if (Array.isArray(res)) {
          for (const q of res) {
            if (q?.symbol) quoteMap[q.symbol] = q;
          }
        }
      } catch {
        // Fallback: individual quote calls if a batch fails
        await Promise.allSettled(
          chunk.map(async (sym) => {
            try {
              const q = await yf.quote(sym);
              if (q) quoteMap[sym] = q;
            } catch {}
          })
        );
      }
    })
  );

  // 2. Fetch 30-day sparklines in chunks of 8
  const sparkMap: Record<string, number[]> = {};
  const SPARK_CHUNK = 8;
  const sparkChunks: string[][] = [];
  for (let i = 0; i < symbols.length; i += SPARK_CHUNK) {
    sparkChunks.push(symbols.slice(i, i + SPARK_CHUNK));
  }
  const sparkResults = await Promise.all(sparkChunks.map((c) => fetchSparkChunk(c)));
  for (const part of sparkResults) {
    Object.assign(sparkMap, part);
  }

  // 3. Build normalized rows
  const rows: MarketCapRow[] = CURATED_COMPANIES.map((meta) => {
    const q = quoteMap[meta.symbol];
    const isThai = meta.symbol.endsWith(".BK");
    const spark = sparkMap[meta.symbol] || [];

    const rawPrice: number =
      q?.regularMarketPrice ??
      (spark.length > 0 ? spark[spark.length - 1] : meta.fallbackPriceUSD ?? 100);

    let dayChangePercent: number = q?.regularMarketChangePercent ?? 0;
    if (!dayChangePercent && spark.length >= 2) {
      const prev = spark[spark.length - 2];
      const curr = spark[spark.length - 1];
      if (prev > 0) dayChangePercent = ((curr - prev) / prev) * 100;
    }

    const priceUSD = isThai ? rawPrice / THB_PER_USD : rawPrice;

    // Calculate Market Cap in USD safely (guarding against ADR local-currency marketCap anomalies)
    let marketCapUSD = meta.fallbackMarketCapUSD;
    const rawMC: number | undefined = q?.marketCap;
    if (typeof rawMC === "number" && rawMC > 0) {
      const convertedMC = isThai ? rawMC / THB_PER_USD : rawMC;
      // Sanity check: within 0.25x..4x of baseline (prevents TWD/JPY ADR marketCap spikes)
      if (
        convertedMC > meta.fallbackMarketCapUSD * 0.25 &&
        convertedMC < meta.fallbackMarketCapUSD * 4
      ) {
        marketCapUSD = convertedMC;
      } else if (meta.fallbackPriceUSD && meta.fallbackPriceUSD > 0 && rawPrice > 0) {
        marketCapUSD = meta.fallbackMarketCapUSD * (rawPrice / meta.fallbackPriceUSD);
      }
    } else if (meta.fallbackPriceUSD && meta.fallbackPriceUSD > 0 && rawPrice > 0) {
      marketCapUSD = meta.fallbackMarketCapUSD * (rawPrice / meta.fallbackPriceUSD);
    }

    return {
      symbol: meta.symbol,
      name: meta.name,
      country: meta.country,
      countryCode: meta.countryCode,
      flag: meta.flag,
      sector: meta.sector,
      marketCapUSD,
      priceUSD,
      nativePrice: rawPrice,
      nativeCurrency: isThai ? "THB" : "USD",
      dayChangePercent,
      sparkline30d: spark,
    };
  });

  rows.sort((a, b) => b.marketCapUSD - a.marketCapUSD);

  const updatedAt = new Date().toISOString();
  cachedResponse = { rows, updatedAt, timestamp: Date.now() };

  return NextResponse.json({ rows, updatedAt });
}

