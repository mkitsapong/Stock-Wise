export type MarketCategory =
  | "ALL"
  | "THAI"
  | "TECH"
  | "FINANCE"
  | "HEALTHCARE"
  | "CONSUMER"
  | "ENERGY";

export interface RankedCompanyMeta {
  symbol: string;
  name: string;
  country: string;
  countryCode: string;
  flag: string;
  sector: "Tech" | "Finance" | "Healthcare" | "Consumer" | "Energy" | "Industrial" | "Telecom";
  /** Fallback Market Cap in USD (used if live quote omits marketCap) */
  fallbackMarketCapUSD: number;
  fallbackPriceUSD?: number;
}

export const CURATED_COMPANIES: RankedCompanyMeta[] = [
  // Global Mega Caps
  { symbol: "AAPL", name: "Apple", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 3450e9, fallbackPriceUSD: 228 },
  { symbol: "NVDA", name: "NVIDIA", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 3380e9, fallbackPriceUSD: 138 },
  { symbol: "MSFT", name: "Microsoft", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 3120e9, fallbackPriceUSD: 420 },
  { symbol: "AMZN", name: "Amazon", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Consumer", fallbackMarketCapUSD: 2210e9, fallbackPriceUSD: 210 },
  { symbol: "GOOGL", name: "Alphabet (Google)", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 2180e9, fallbackPriceUSD: 178 },
  { symbol: "META", name: "Meta Platforms", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 1490e9, fallbackPriceUSD: 590 },
  { symbol: "TSLA", name: "Tesla", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Consumer", fallbackMarketCapUSD: 1020e9, fallbackPriceUSD: 320 },
  { symbol: "BRK-B", name: "Berkshire Hathaway", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Finance", fallbackMarketCapUSD: 1010e9, fallbackPriceUSD: 468 },
  { symbol: "TSM", name: "TSMC", country: "Taiwan", countryCode: "TW", flag: "🇹🇼", sector: "Tech", fallbackMarketCapUSD: 990e9, fallbackPriceUSD: 191 },
  { symbol: "AVGO", name: "Broadcom", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 810e9, fallbackPriceUSD: 173 },
  { symbol: "LLY", name: "Eli Lilly", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Healthcare", fallbackMarketCapUSD: 740e9, fallbackPriceUSD: 780 },
  { symbol: "WMT", name: "Walmart", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Consumer", fallbackMarketCapUSD: 680e9, fallbackPriceUSD: 84 },
  { symbol: "JPM", name: "JPMorgan Chase", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Finance", fallbackMarketCapUSD: 675e9, fallbackPriceUSD: 240 },
  { symbol: "V", name: "Visa", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Finance", fallbackMarketCapUSD: 610e9, fallbackPriceUSD: 310 },
  { symbol: "XOM", name: "ExxonMobil", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Energy", fallbackMarketCapUSD: 525e9, fallbackPriceUSD: 120 },
  { symbol: "UNH", name: "UnitedHealth", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Healthcare", fallbackMarketCapUSD: 540e9, fallbackPriceUSD: 590 },
  { symbol: "ORCL", name: "Oracle", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 515e9, fallbackPriceUSD: 186 },
  { symbol: "MA", name: "Mastercard", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Finance", fallbackMarketCapUSD: 485e9, fallbackPriceUSD: 525 },
  { symbol: "NVO", name: "Novo Nordisk", country: "Denmark", countryCode: "DK", flag: "🇩🇰", sector: "Healthcare", fallbackMarketCapUSD: 460e9, fallbackPriceUSD: 103 },
  { symbol: "COST", name: "Costco", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Consumer", fallbackMarketCapUSD: 415e9, fallbackPriceUSD: 935 },
  { symbol: "HD", name: "Home Depot", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Consumer", fallbackMarketCapUSD: 405e9, fallbackPriceUSD: 408 },
  { symbol: "PG", name: "Procter & Gamble", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Consumer", fallbackMarketCapUSD: 395e9, fallbackPriceUSD: 168 },
  { symbol: "NFLX", name: "Netflix", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 360e9, fallbackPriceUSD: 840 },
  { symbol: "JNJ", name: "Johnson & Johnson", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Healthcare", fallbackMarketCapUSD: 370e9, fallbackPriceUSD: 154 },
  { symbol: "BAC", name: "Bank of America", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Finance", fallbackMarketCapUSD: 355e9, fallbackPriceUSD: 46 },
  { symbol: "ABBV", name: "AbbVie", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Healthcare", fallbackMarketCapUSD: 305e9, fallbackPriceUSD: 172 },
  { symbol: "CRM", name: "Salesforce", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 320e9, fallbackPriceUSD: 330 },
  { symbol: "ASML", name: "ASML", country: "Netherlands", countryCode: "NL", flag: "🇳🇱", sector: "Tech", fallbackMarketCapUSD: 275e9, fallbackPriceUSD: 690 },
  { symbol: "SAP", name: "SAP", country: "Germany", countryCode: "DE", flag: "🇩🇪", sector: "Tech", fallbackMarketCapUSD: 280e9, fallbackPriceUSD: 240 },
  { symbol: "CVX", name: "Chevron", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Energy", fallbackMarketCapUSD: 285e9, fallbackPriceUSD: 158 },
  { symbol: "KO", name: "Coca-Cola", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Consumer", fallbackMarketCapUSD: 270e9, fallbackPriceUSD: 63 },
  { symbol: "MRK", name: "Merck", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Healthcare", fallbackMarketCapUSD: 250e9, fallbackPriceUSD: 99 },
  { symbol: "TM", name: "Toyota Motor", country: "Japan", countryCode: "JP", flag: "🇯🇵", sector: "Consumer", fallbackMarketCapUSD: 235e9, fallbackPriceUSD: 175 },
  { symbol: "AMD", name: "AMD", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 225e9, fallbackPriceUSD: 138 },
  { symbol: "PEP", name: "PepsiCo", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Consumer", fallbackMarketCapUSD: 220e9, fallbackPriceUSD: 160 },
  { symbol: "BABA", name: "Alibaba", country: "China", countryCode: "CN", flag: "🇨🇳", sector: "Tech", fallbackMarketCapUSD: 215e9, fallbackPriceUSD: 90 },
  { symbol: "ADBE", name: "Adobe", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Tech", fallbackMarketCapUSD: 230e9, fallbackPriceUSD: 520 },
  { symbol: "MCD", name: "McDonald's", country: "USA", countryCode: "US", flag: "🇺🇸", sector: "Consumer", fallbackMarketCapUSD: 210e9, fallbackPriceUSD: 295 },

  // Thai SET Leaders (.BK) — fallbackMarketCapUSD is approximate USD equivalent
  { symbol: "DELTA.BK", name: "Delta Electronics (Thailand)", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Tech", fallbackMarketCapUSD: 48e9, fallbackPriceUSD: 135 },
  { symbol: "PTT.BK", name: "PTT Public Company", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Energy", fallbackMarketCapUSD: 28e9, fallbackPriceUSD: 34 },
  { symbol: "ADVANC.BK", name: "Advanced Info Service (AIS)", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Telecom", fallbackMarketCapUSD: 24.5e9, fallbackPriceUSD: 285 },
  { symbol: "AOT.BK", name: "Airports of Thailand", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Industrial", fallbackMarketCapUSD: 24e9, fallbackPriceUSD: 58 },
  { symbol: "GULF.BK", name: "Gulf Energy Development", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Energy", fallbackMarketCapUSD: 21e9, fallbackPriceUSD: 62 },
  { symbol: "PTTEP.BK", name: "PTT Exploration & Production", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Energy", fallbackMarketCapUSD: 14.5e9, fallbackPriceUSD: 126 },
  { symbol: "CPALL.BK", name: "CP ALL (7-Eleven)", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Consumer", fallbackMarketCapUSD: 16e9, fallbackPriceUSD: 62 },
  { symbol: "TRUE.BK", name: "True Corporation", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Telecom", fallbackMarketCapUSD: 12e9, fallbackPriceUSD: 12 },
  { symbol: "BDMS.BK", name: "Bangkok Dusit Medical (BDMS)", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Healthcare", fallbackMarketCapUSD: 11.8e9, fallbackPriceUSD: 26 },
  { symbol: "KBANK.BK", name: "Kasikornbank", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Finance", fallbackMarketCapUSD: 10.6e9, fallbackPriceUSD: 155 },
  { symbol: "SCB.BK", name: "SCB X", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Finance", fallbackMarketCapUSD: 11.2e9, fallbackPriceUSD: 115 },
  { symbol: "KTB.BK", name: "Krungthai Bank", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Finance", fallbackMarketCapUSD: 8.5e9, fallbackPriceUSD: 21 },
  { symbol: "BBL.BK", name: "Bangkok Bank", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Finance", fallbackMarketCapUSD: 8.3e9, fallbackPriceUSD: 150 },
  { symbol: "CPN.BK", name: "Central Pattana", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Consumer", fallbackMarketCapUSD: 7.8e9, fallbackPriceUSD: 60 },
  { symbol: "SCC.BK", name: "Siam Cement Group (SCG)", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Industrial", fallbackMarketCapUSD: 6.9e9, fallbackPriceUSD: 198 },
  { symbol: "OR.BK", name: "PTT Oil and Retail (OR)", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Energy", fallbackMarketCapUSD: 5.2e9, fallbackPriceUSD: 15 },
  { symbol: "BH.BK", name: "Bumrungrad Hospital", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Healthcare", fallbackMarketCapUSD: 5.6e9, fallbackPriceUSD: 245 },
  { symbol: "CRC.BK", name: "Central Retail", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Consumer", fallbackMarketCapUSD: 5.5e9, fallbackPriceUSD: 32 },
  { symbol: "MINT.BK", name: "Minor International", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Consumer", fallbackMarketCapUSD: 4.5e9, fallbackPriceUSD: 27 },
  { symbol: "TTB.BK", name: "TMBThanachart Bank", country: "Thailand", countryCode: "TH", flag: "🇹🇭", sector: "Finance", fallbackMarketCapUSD: 5.1e9, fallbackPriceUSD: 1.82 },
];

