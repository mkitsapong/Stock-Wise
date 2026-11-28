/**
 * Curated universe of large-cap global & Thai SET companies for the Market Cap ranking page.
 * Live market cap, price, daily change, and FX rates are fetched from Yahoo Finance and ranked server-side.
 */

export type MarketCategory =
  | "ALL"
  | "THAI"
  | "TECH"
  | "FINANCE"
  | "HEALTHCARE"
  | "CONSUMER"
  | "ENERGY";

export type Sector =
  | "Tech"
  | "Finance"
  | "Healthcare"
  | "Consumer"
  | "Energy"
  | "Industrial"
  | "Telecom";

export interface RankedCompanyMeta {
  symbol: string;
  name: string;
  countryCode: string;
  sector: Sector;
}

export const COUNTRIES: Record<string, { name: string; flag: string }> = {
  US: { name: "USA", flag: "🇺🇸" },
  TW: { name: "Taiwan", flag: "🇹🇼" },
  SA: { name: "S. Arabia", flag: "🇸🇦" },
  KR: { name: "S. Korea", flag: "🇰🇷" },
  CN: { name: "China", flag: "🇨🇳" },
  FR: { name: "France", flag: "🇫🇷" },
  CH: { name: "Switzerland", flag: "🇨🇭" },
  NL: { name: "Netherlands", flag: "🇳🇱" },
  DE: { name: "Germany", flag: "🇩🇪" },
  DK: { name: "Denmark", flag: "🇩🇰" },
  GB: { name: "UK", flag: "🇬🇧" },
  JP: { name: "Japan", flag: "🇯🇵" },
  IN: { name: "India", flag: "🇮🇳" },
  CA: { name: "Canada", flag: "🇨🇦" },
  AU: { name: "Australia", flag: "🇦🇺" },
  BR: { name: "Brazil", flag: "🇧🇷" },
  TH: { name: "Thailand", flag: "🇹🇭" },
};

const c = (
  symbol: string,
  name: string,
  countryCode: string,
  sector: Sector
): RankedCompanyMeta => ({
  symbol,
  name,
  countryCode,
  sector,
});

export const CURATED_COMPANIES: RankedCompanyMeta[] = [
  // ── United States ──────────────────────────────────────────────
  c("AAPL", "Apple", "US", "Tech"),
  c("NVDA", "NVIDIA", "US", "Tech"),
  c("MSFT", "Microsoft", "US", "Tech"),
  c("GOOGL", "Alphabet (Google)", "US", "Tech"),
  c("AMZN", "Amazon", "US", "Consumer"),
  c("META", "Meta Platforms", "US", "Tech"),
  c("AVGO", "Broadcom", "US", "Tech"),
  c("TSLA", "Tesla", "US", "Consumer"),
  c("SPCX", "SpaceX", "US", "Industrial"),
  c("BRK-B", "Berkshire Hathaway", "US", "Finance"),
  c("LLY", "Eli Lilly", "US", "Healthcare"),
  c("WMT", "Walmart", "US", "Consumer"),
  c("JPM", "JPMorgan Chase", "US", "Finance"),
  c("V", "Visa", "US", "Finance"),
  c("MA", "Mastercard", "US", "Finance"),
  c("XOM", "Exxon Mobil", "US", "Energy"),
  c("UNH", "UnitedHealth", "US", "Healthcare"),
  c("ORCL", "Oracle", "US", "Tech"),
  c("COST", "Costco", "US", "Consumer"),
  c("HD", "Home Depot", "US", "Consumer"),
  c("PG", "Procter & Gamble", "US", "Consumer"),
  c("NFLX", "Netflix", "US", "Tech"),
  c("JNJ", "Johnson & Johnson", "US", "Healthcare"),
  c("BAC", "Bank of America", "US", "Finance"),
  c("ABBV", "AbbVie", "US", "Healthcare"),
  c("CRM", "Salesforce", "US", "Tech"),
  c("AMD", "AMD", "US", "Tech"),
  c("MU", "Micron Technology", "US", "Tech"),
  c("KO", "Coca-Cola", "US", "Consumer"),
  c("CVX", "Chevron", "US", "Energy"),
  c("MRK", "Merck", "US", "Healthcare"),
  c("PEP", "PepsiCo", "US", "Consumer"),
  c("ADBE", "Adobe", "US", "Tech"),
  c("MCD", "McDonald's", "US", "Consumer"),
  c("CSCO", "Cisco", "US", "Tech"),
  c("TMO", "Thermo Fisher Scientific", "US", "Healthcare"),
  c("ABT", "Abbott Laboratories", "US", "Healthcare"),
  c("WFC", "Wells Fargo", "US", "Finance"),
  c("IBM", "IBM", "US", "Tech"),
  c("GE", "GE Aerospace", "US", "Industrial"),
  c("ACN", "Accenture", "US", "Tech"),
  c("LIN", "Linde", "US", "Industrial"),
  c("QCOM", "Qualcomm", "US", "Tech"),
  c("TXN", "Texas Instruments", "US", "Tech"),
  c("INTU", "Intuit", "US", "Tech"),
  c("NOW", "ServiceNow", "US", "Tech"),
  c("ISRG", "Intuitive Surgical", "US", "Healthcare"),
  c("CAT", "Caterpillar", "US", "Industrial"),
  c("DIS", "Walt Disney", "US", "Consumer"),
  c("AMGN", "Amgen", "US", "Healthcare"),
  c("VZ", "Verizon", "US", "Telecom"),
  c("T", "AT&T", "US", "Telecom"),
  c("PM", "Philip Morris", "US", "Consumer"),
  c("GS", "Goldman Sachs", "US", "Finance"),
  c("MS", "Morgan Stanley", "US", "Finance"),
  c("AXP", "American Express", "US", "Finance"),
  c("RTX", "RTX", "US", "Industrial"),
  c("SPGI", "S&P Global", "US", "Finance"),
  c("PFE", "Pfizer", "US", "Healthcare"),
  c("UBER", "Uber", "US", "Tech"),
  c("BKNG", "Booking Holdings", "US", "Consumer"),
  c("LOW", "Lowe's", "US", "Consumer"),
  c("HON", "Honeywell", "US", "Industrial"),
  c("UNP", "Union Pacific", "US", "Industrial"),
  c("BLK", "BlackRock", "US", "Finance"),
  c("PLTR", "Palantir", "US", "Tech"),
  c("ANET", "Arista Networks", "US", "Tech"),
  c("LRCX", "Lam Research", "US", "Tech"),
  c("AMAT", "Applied Materials", "US", "Tech"),
  c("KLAC", "KLA", "US", "Tech"),
  c("SCHW", "Charles Schwab", "US", "Finance"),
  c("C", "Citigroup", "US", "Finance"),
  c("NEE", "NextEra Energy", "US", "Energy"),
  c("INTC", "Intel", "US", "Tech"),
  c("PANW", "Palo Alto Networks", "US", "Tech"),
  c("DHR", "Danaher", "US", "Healthcare"),
  c("COP", "ConocoPhillips", "US", "Energy"),

  // ── International ──────────────────────────────────────────────
  c("TSM", "TSMC", "TW", "Tech"),
  c("2317.TW", "Hon Hai (Foxconn)", "TW", "Tech"),
  c("2222.SR", "Saudi Aramco", "SA", "Energy"),
  c("005930.KS", "Samsung", "KR", "Tech"),
  c("000660.KS", "SK Hynix", "KR", "Tech"),
  c("0700.HK", "Tencent", "CN", "Tech"),
  c("BABA", "Alibaba", "CN", "Consumer"),
  c("1398.HK", "ICBC", "CN", "Finance"),
  c("0939.HK", "China Construction Bank", "CN", "Finance"),
  c("1288.HK", "Agricultural Bank of China", "CN", "Finance"),
  c("0941.HK", "China Mobile", "CN", "Telecom"),
  c("600519.SS", "Kweichow Moutai", "CN", "Consumer"),
  c("300750.SZ", "CATL", "CN", "Industrial"),
  c("MC.PA", "LVMH", "FR", "Consumer"),
  c("RMS.PA", "Hermès", "FR", "Consumer"),
  c("OR.PA", "L'Oréal", "FR", "Consumer"),
  c("TTE", "TotalEnergies", "FR", "Energy"),
  c("NESN.SW", "Nestlé", "CH", "Consumer"),
  c("RHHBY", "Roche", "CH", "Healthcare"),
  c("NOVN.SW", "Novartis", "CH", "Healthcare"),
  c("ASML", "ASML", "NL", "Tech"),
  c("SAP", "SAP", "DE", "Tech"),
  c("SIE.DE", "Siemens", "DE", "Industrial"),
  c("NVO", "Novo Nordisk", "DK", "Healthcare"),
  c("AZN", "AstraZeneca", "GB", "Healthcare"),
  c("SHEL", "Shell", "GB", "Energy"),
  c("HSBC", "HSBC", "GB", "Finance"),
  c("UL", "Unilever", "GB", "Consumer"),
  c("TM", "Toyota", "JP", "Consumer"),
  c("SONY", "Sony", "JP", "Tech"),
  c("MUFG", "Mitsubishi UFJ Financial", "JP", "Finance"),
  c("RELIANCE.NS", "Reliance Industries", "IN", "Energy"),
  c("HDFCBANK.NS", "HDFC Bank", "IN", "Finance"),
  c("TCS.NS", "Tata Consultancy Services", "IN", "Tech"),
  c("BHARTIARTL.NS", "Bharti Airtel", "IN", "Telecom"),
  c("ICICIBANK.NS", "ICICI Bank", "IN", "Finance"),
  c("RY", "Royal Bank of Canada", "CA", "Finance"),
  c("TD", "Toronto-Dominion Bank", "CA", "Finance"),
  c("CBA.AX", "Commonwealth Bank", "AU", "Finance"),
  c("BHP", "BHP Group", "AU", "Industrial"),
  c("PBR", "Petrobras", "BR", "Energy"),

  // ── Thailand (SET) ─────────────────────────────────────────────
  c("DELTA.BK", "Delta Electronics (Thailand)", "TH", "Tech"),
  c("PTT.BK", "PTT", "TH", "Energy"),
  c("ADVANC.BK", "Advanced Info Service (AIS)", "TH", "Telecom"),
  c("GULF.BK", "Gulf Development", "TH", "Energy"),
  c("AOT.BK", "Airports of Thailand", "TH", "Industrial"),
  c("KTB.BK", "Krungthai Bank", "TH", "Finance"),
  c("KBANK.BK", "Kasikornbank", "TH", "Finance"),
  c("PTTEP.BK", "PTT Exploration & Production", "TH", "Energy"),
  c("SCB.BK", "SCB X", "TH", "Finance"),
  c("TRUE.BK", "True Corporation", "TH", "Telecom"),
  c("CPALL.BK", "CP ALL", "TH", "Consumer"),
  c("BBL.BK", "Bangkok Bank", "TH", "Finance"),
  c("BDMS.BK", "Bangkok Dusit Medical Services", "TH", "Healthcare"),
  c("CPN.BK", "Central Pattana", "TH", "Consumer"),
  c("SCC.BK", "Siam Cement Group", "TH", "Industrial"),
  c("TTB.BK", "TMBThanachart Bank", "TH", "Finance"),
  c("CRC.BK", "Central Retail", "TH", "Consumer"),
  c("BH.BK", "Bumrungrad Hospital", "TH", "Healthcare"),
  c("OR.BK", "PTT Oil and Retail", "TH", "Energy"),
  c("MINT.BK", "Minor International", "TH", "Consumer"),
  c("CPF.BK", "Charoen Pokphand Foods", "TH", "Consumer"),
  c("IVL.BK", "Indorama Ventures", "TH", "Industrial"),
  c("PTTGC.BK", "PTT Global Chemical", "TH", "Energy"),
  c("TOP.BK", "Thai Oil", "TH", "Energy"),
  c("BEM.BK", "Bangkok Expressway & Metro", "TH", "Industrial"),
  c("BTS.BK", "BTS Group", "TH", "Industrial"),
  c("EGCO.BK", "Electricity Generating", "TH", "Energy"),
  c("GPSC.BK", "Global Power Synergy", "TH", "Energy"),
  c("HMPRO.BK", "Home Product Center", "TH", "Consumer"),
  c("KTC.BK", "Krungthai Card", "TH", "Finance"),
  c("LH.BK", "Land and Houses", "TH", "Industrial"),
  c("MTC.BK", "Muangthai Capital", "TH", "Finance"),
  c("RATCH.BK", "Ratch Group", "TH", "Energy"),
  c("SAWAD.BK", "Srisawad Corporation", "TH", "Finance"),
  c("TISCO.BK", "Tisco Financial", "TH", "Finance"),
  c("TU.BK", "Thai Union Group", "TH", "Consumer"),
  c("WHA.BK", "WHA Corporation", "TH", "Industrial"),
  c("CBG.BK", "Carabao Group", "TH", "Consumer"),
  c("OSP.BK", "Osotspa", "TH", "Consumer"),
  c("BJC.BK", "Berli Jucker", "TH", "Consumer"),
];

export function matchesCategory(
  meta: RankedCompanyMeta,
  category: MarketCategory
): boolean {
  switch (category) {
    case "THAI":
      return meta.countryCode === "TH";
    case "TECH":
      return meta.sector === "Tech" || meta.sector === "Telecom";
    case "FINANCE":
      return meta.sector === "Finance";
    case "HEALTHCARE":
      return meta.sector === "Healthcare";
    case "CONSUMER":
      return meta.sector === "Consumer";
    case "ENERGY":
      return meta.sector === "Energy" || meta.sector === "Industrial";
    default:
      return true;
  }
}
