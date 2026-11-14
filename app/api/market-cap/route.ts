import { NextResponse } from "next/server";
import { CURATED_COMPANIES, type MarketCategory } from "@/lib/market-cap-data";

export interface MarketCapRow {
  rank: number;
  symbol: string;
  name: string;
  logoUrl?: string;
  logoDarkUrl?: string;
  country: string;
  flag: string;
  marketCapUSD: number;
  priceUSD: number;
  dayChangePercent: number;
  /** SVG path string from CompaniesMarketCap 30d sparkline (155x44 viewBox) */
  sparkPath?: string;
  sparkUp?: boolean;
  /** Optional numeric array fallback */
  sparkline30d?: number[];
}

const CMC_URLS: Record<MarketCategory, string> = {
  ALL: "https://companiesmarketcap.com/",
  THAI: "https://companiesmarketcap.com/thailand/largest-companies-in-thailand-by-market-cap/",
  TECH: "https://companiesmarketcap.com/tech/largest-tech-companies-by-market-cap/",
  FINANCE: "https://companiesmarketcap.com/financial-services/largest-financial-service-companies-by-market-cap/",
  HEALTHCARE: "https://companiesmarketcap.com/healthcare/largest-healthcare-companies-by-market-cap/",
  CONSUMER: "https://companiesmarketcap.com/retail/largest-retail-companies-by-market-cap/",
  ENERGY: "https://companiesmarketcap.com/oil-gas/largest-oil-and-gas-companies-by-market-cap/",
};

const cacheByCategory = new Map<
  MarketCategory,
  { rows: MarketCapRow[]; updatedAt: string; timestamp: number }
>();
const CACHE_TTL_MS = 180_000; // 3 minutes

function parseCmcHtml(html: string): MarketCapRow[] {
  const tbody = html.split("<tbody>")[1]?.split("</tbody>")[0] || "";
  const trRegex = /<tr>([\s\S]*?)<\/tr>/g;
  const rows: MarketCapRow[] = [];
  const seenSymbols = new Set<string>();

  let m: RegExpExecArray | null;
  while ((m = trRegex.exec(tbody)) !== null) {
    const tr = m[1];
    const rankMatch = tr.match(/class="rank-td[^"]*"[^>]*data-sort="(\d+)"/);
    const nameMatch = tr.match(/class="company-name"[^>]*>([^<]+)</);
    const codeMatch = tr.match(/class="company-code"[^>]*>(?:<span[^>]*><\/span>)?([^<]+)</);
    const logoMatch = tr.match(/class="company-logo"[^>]*src="([^"]+)"/);
    const logoDarkMatch = tr.match(/data-img-dark-path="([^"]+)"/);
    const tdRight = [
      ...tr.matchAll(/class="td-right"[^>]*data-sort="([^"]+)"[^>]*>([\s\S]*?)<\/td>/g),
    ];
    const changeMatch = tr.match(
      /<td[^>]*data-sort="(-?\d+)"[^>]*class="[^"]*rh-sm[^"]*"[\s\S]*?class="percentage-(green|red)"/
    );
    const sparkMatch = tr.match(
      /class="[^"]*sparkline-td\s+(green|red)"[^>]*>\s*<svg[^>]*>\s*<path\s+d="([^"]+)"/
    );
    const countryCellMatch = tr.match(
      /<td>\s*([^\s<]+)\s*<span class="responsive-hidden">([^<]+)<\/span>\s*<\/td>/
    );

    if (!nameMatch || !codeMatch || tdRight.length < 2) continue;

    const rawSymbol = codeMatch[1].trim();
    // Normalize Thai NVDR tickers like PTT-R.BK -> PTT.BK so they match portfolio & Yahoo Finance
    const symbol = rawSymbol.replace(/-R\.BK$/i, ".BK");
    if (seenSymbols.has(symbol)) continue;
    seenSymbols.add(symbol);

    const name = nameMatch[1].trim().replace(/&#039;/g, "'").replace(/&amp;/g, "&");
    const marketCapUSD = Number(tdRight[0][1]) || 0;
    const priceUSD = (Number(tdRight[1][1]) || 0) / 100;
    const rawChange = changeMatch ? Number(changeMatch[1]) / 100 : 0;
    const isRed = changeMatch?.[2] === "red";
    const dayChangePercent = isRed && rawChange > 0 ? -rawChange : rawChange;

    rows.push({
      rank: rankMatch ? Number(rankMatch[1]) : rows.length + 1,
      symbol,
      name,
      logoUrl: logoMatch ? `https://companiesmarketcap.com${logoMatch[1]}` : undefined,
      logoDarkUrl: logoDarkMatch ? `https://companiesmarketcap.com${logoDarkMatch[1]}` : undefined,
      country: countryCellMatch ? countryCellMatch[2].trim() : "",
      flag: countryCellMatch ? countryCellMatch[1].trim() : "",
      marketCapUSD,
      priceUSD,
      dayChangePercent,
      sparkPath: sparkMatch ? sparkMatch[2].trim() : undefined,
      sparkUp: sparkMatch ? sparkMatch[1] === "green" : dayChangePercent >= 0,
    });
  }

  return rows;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawCat = (searchParams.get("category") || "ALL").toUpperCase();
  const category: MarketCategory = (rawCat in CMC_URLS ? rawCat : "ALL") as MarketCategory;

  const cached = cacheByCategory.get(category);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return NextResponse.json({
      rows: cached.rows,
      updatedAt: cached.updatedAt,
      category,
    });
  }

  const targetUrl = CMC_URLS[category];

  try {
    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      next: { revalidate: 180 },
    });

    if (res.ok) {
      const html = await res.text();
      const parsed = parseCmcHtml(html);
      if (parsed.length > 0) {
        const updatedAt = new Date().toISOString();
        cacheByCategory.set(category, { rows: parsed, updatedAt, timestamp: Date.now() });
        return NextResponse.json({ rows: parsed, updatedAt, category });
      }
    }
  } catch (err) {
    console.warn("CompaniesMarketCap fetch failed, using fallback list:", err);
  }

  // Fallback if remote source is temporarily unreachable
  const fallbackRows: MarketCapRow[] = CURATED_COMPANIES.filter((c) => {
    if (category === "THAI") return c.countryCode === "TH";
    if (category === "TECH") return c.sector === "Tech" || c.sector === "Telecom";
    if (category === "FINANCE") return c.sector === "Finance";
    if (category === "HEALTHCARE") return c.sector === "Healthcare";
    if (category === "CONSUMER") return c.sector === "Consumer";
    if (category === "ENERGY") return c.sector === "Energy" || c.sector === "Industrial";
    return true;
  })
    .sort((a, b) => b.fallbackMarketCapUSD - a.fallbackMarketCapUSD)
    .map((c, idx) => ({
      rank: idx + 1,
      symbol: c.symbol,
      name: c.name,
      country: c.country,
      flag: c.flag,
      marketCapUSD: c.fallbackMarketCapUSD,
      priceUSD: c.fallbackPriceUSD ?? 100,
      dayChangePercent: 0,
    }));

  return NextResponse.json({
    rows: fallbackRows,
    updatedAt: new Date().toISOString(),
    category,
  });
}
