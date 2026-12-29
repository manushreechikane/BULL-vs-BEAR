/**
 * Simulated universe for the prototype. Every number in this folder is generated mock data,
 * not live NSE data. Symbols and sector names are real NSE names for realism, but prices,
 * indicators, evidence and forecasts are simulated.
 */

export interface StockDef {
  symbol: string;
  name: string;
  isin: string;
  sector_id: string;
  price: number;
  pilot: boolean;
  /** Simulated suspension on the latest session (no trade row). */
  noTrade?: boolean;
  lastTraded?: string;
  pe?: number;
  roe?: number;
  opMargin?: number;
  roce?: number;
  revGrowth?: number;
  netDebtEbitda?: number;
  cfoPat?: number;
}

export interface SectorDef {
  sector_id: string;
  name: string;
  index_symbol: string;
  change_pct: number;
  level: number;
  members: string[];
}

export const SECTORS: SectorDef[] = [
  { sector_id: "NIFTY_FIN", name: "Nifty Financial Services", index_symbol: "NIFTY FIN SERVICE", change_pct: 1.02, level: 26840.2, members: ["HDFCBANK", "ICICIBANK", "SBIN", "BAJFINANCE", "AXISBANK", "HDFCLIFE"] },
  { sector_id: "NIFTY_IT", name: "Nifty IT", index_symbol: "NIFTY IT", change_pct: 0.48, level: 41870.9, members: ["TCS", "INFY", "WIPRO", "HCLTECH", "TECHM"] },
  { sector_id: "NIFTY_ENERGY", name: "Nifty Energy", index_symbol: "NIFTY ENERGY", change_pct: -0.22, level: 36120.45, members: ["RELIANCE", "ONGC", "BPCL", "IOC"] },
  { sector_id: "NIFTY_AUTO", name: "Nifty Auto", index_symbol: "NIFTY AUTO", change_pct: 0.86, level: 25410.8, members: ["MARUTI", "TATAMOTORS", "M&M", "HEROMOTOCO"] },
  { sector_id: "NIFTY_FMCG", name: "Nifty FMCG", index_symbol: "NIFTY FMCG", change_pct: 0.34, level: 58960.15, members: ["ITC", "HINDUNILVR", "NESTLEIND", "BRITANNIA"] },
  { sector_id: "NIFTY_INFRA", name: "Nifty Infrastructure", index_symbol: "NIFTY INFRA", change_pct: 0.31, level: 9430.6, members: ["LT", "ADANIPORTS", "ULTRACEMCO"] },
  { sector_id: "NIFTY_PHARMA", name: "Nifty Pharma", index_symbol: "NIFTY PHARMA", change_pct: -0.41, level: 21470.3, members: ["SUNPHARMA", "CIPLA", "DRREDDY"] },
  { sector_id: "NIFTY_METAL", name: "Nifty Metal", index_symbol: "NIFTY METAL", change_pct: -1.24, level: 10240.75, members: ["TATASTEEL", "HINDALCO", "JSWSTEEL"] },
  { sector_id: "NIFTY_REALTY", name: "Nifty Realty", index_symbol: "NIFTY REALTY", change_pct: 0.05, level: 1120.9, members: ["DLF", "GODREJPROP"] },
  { sector_id: "NIFTY_PSE", name: "Nifty PSE", index_symbol: "NIFTY PSE", change_pct: -0.18, level: 10860.4, members: ["POWERGRID", "NTPC", "COALINDIA", "BHEL"] },
  { sector_id: "NIFTY_MEDIA", name: "Nifty Media", index_symbol: "NIFTY MEDIA", change_pct: 0.22, level: 2060.25, members: ["ZEEL", "SUNTV", "PVRINOX"] },
];

/** Constituent counts that sum to 500 (prototype universe size). */
export const SECTOR_COUNTS: Record<string, number> = {
  NIFTY_FIN: 72,
  NIFTY_IT: 48,
  NIFTY_ENERGY: 44,
  NIFTY_AUTO: 42,
  NIFTY_FMCG: 46,
  NIFTY_INFRA: 56,
  NIFTY_PHARMA: 48,
  NIFTY_METAL: 42,
  NIFTY_REALTY: 26,
  NIFTY_PSE: 48,
  NIFTY_MEDIA: 28,
};

const PILOT = new Set(["TCS", "INFY", "RELIANCE", "HDFCBANK", "ICICIBANK", "ITC", "HINDUNILVR", "LT", "MARUTI", "BAJFINANCE"]);

function mk(symbol: string, name: string, isin: string, sector_id: string, price: number, extra: Partial<StockDef> = {}): StockDef {
  return { symbol, name, isin, sector_id, price, pilot: PILOT.has(symbol), ...extra };
}

export const STOCKS: StockDef[] = [
  mk("TCS", "Tata Consultancy Services Ltd", "INE467B01029", "NIFTY_IT", 4120.5, { roe: 0.512, opMargin: 0.246, roce: 0.58, revGrowth: 0.068, netDebtEbitda: -0.4, cfoPat: 1.04, pe: 31.4 }),
  mk("INFY", "Infosys Ltd", "INE009A01021", "NIFTY_IT", 1968.2, { roe: 0.312, opMargin: 0.208, roce: 0.36, revGrowth: 0.048, netDebtEbitda: -0.6, cfoPat: 1.01, pe: 27.8 }),
  mk("WIPRO", "Wipro Ltd", "INE075A01022", "NIFTY_IT", 262.4, { roe: 0.164, opMargin: 0.165, roce: 0.18, revGrowth: 0.012, netDebtEbitda: -0.3, cfoPat: 0.92, pe: 22.1 }),
  mk("HCLTECH", "HCL Technologies Ltd", "INE860A01027", "NIFTY_IT", 1742.6, { roe: 0.246, opMargin: 0.198, roce: 0.31, revGrowth: 0.062, netDebtEbitda: -0.5, cfoPat: 1.02, pe: 26.4 }),
  mk("TECHM", "Tech Mahindra Ltd", "INE669C01036", "NIFTY_IT", 1608.9, { roe: 0.148, opMargin: 0.103, roce: 0.19, revGrowth: 0.031, netDebtEbitda: -0.2, cfoPat: 0.88, pe: 38.2 }),
  mk("HDFCBANK", "HDFC Bank Ltd", "INE040A01034", "NIFTY_FIN", 1846.75, { roe: 0.164, opMargin: 0.42, roce: 0.172, revGrowth: 0.118, pe: 18.9 }),
  mk("ICICIBANK", "ICICI Bank Ltd", "INE090A01021", "NIFTY_FIN", 1342.6, { roe: 0.186, opMargin: 0.44, roce: 0.192, revGrowth: 0.142, pe: 19.6 }),
  mk("SBIN", "State Bank of India", "INE062A01020", "NIFTY_FIN", 812.3, { roe: 0.152, opMargin: 0.38, pe: 10.4, revGrowth: 0.104 }),
  mk("BAJFINANCE", "Bajaj Finance Ltd", "INE296A01024", "NIFTY_FIN", 942.1, { roe: 0.212, opMargin: 0.46, roce: 0.218, revGrowth: 0.164, pe: 30.2 }),
  mk("AXISBANK", "Axis Bank Ltd", "INE238A01034", "NIFTY_FIN", 1186.4, { roe: 0.158, opMargin: 0.41, pe: 14.1, revGrowth: 0.112 }),
  mk("HDFCLIFE", "HDFC Life Insurance Co Ltd", "INE795G01014", "NIFTY_FIN", 742.9, { roe: 0.132, opMargin: 0.14, pe: 68.5, revGrowth: 0.088 }),
  mk("RELIANCE", "Reliance Industries Ltd", "INE002A01018", "NIFTY_ENERGY", 1312.4, { roe: 0.096, opMargin: 0.162, roce: 0.102, revGrowth: 0.074, netDebtEbitda: 1.2, cfoPat: 1.08, pe: 24.6 }),
  mk("ONGC", "Oil and Natural Gas Corp Ltd", "INE213A01029", "NIFTY_ENERGY", 246.8, { roe: 0.118, opMargin: 0.28, pe: 8.6, revGrowth: -0.022 }),
  mk("BPCL", "Bharat Petroleum Corp Ltd", "INE029A01011", "NIFTY_ENERGY", 318.5, { roe: 0.164, opMargin: 0.086, pe: 9.8, revGrowth: 0.034 }),
  mk("IOC", "Indian Oil Corp Ltd", "INE242A01010", "NIFTY_ENERGY", 148.2, { roe: 0.126, opMargin: 0.072, pe: 11.2, revGrowth: 0.018 }),
  mk("MARUTI", "Maruti Suzuki India Ltd", "INE585B01010", "NIFTY_AUTO", 11420.6, { roe: 0.168, opMargin: 0.112, roce: 0.212, revGrowth: 0.086, netDebtEbitda: -1.4, cfoPat: 1.12, pe: 28.4 }),
  mk("TATAMOTORS", "Tata Motors Ltd", "INE155A01022", "NIFTY_AUTO", 782.4, { roe: 0.242, opMargin: 0.094, pe: 9.6, revGrowth: 0.042, netDebtEbitda: 0.9 }),
  mk("M&M", "Mahindra & Mahindra Ltd", "INE101A01026", "NIFTY_AUTO", 3210.7, { roe: 0.198, opMargin: 0.128, pe: 29.8, revGrowth: 0.124 }),
  mk("HEROMOTOCO", "Hero MotoCorp Ltd", "INE158A01026", "NIFTY_AUTO", 4682.3, { roe: 0.224, opMargin: 0.144, pe: 21.6, revGrowth: 0.068 }),
  mk("ITC", "ITC Ltd", "INE154A01025", "NIFTY_FMCG", 452.85, { roe: 0.284, opMargin: 0.342, roce: 0.386, revGrowth: 0.062, netDebtEbitda: -1.8, cfoPat: 1.09, pe: 26.8 }),
  mk("HINDUNILVR", "Hindustan Unilever Ltd", "INE030A01027", "NIFTY_FMCG", 2388.4, { roe: 0.198, opMargin: 0.236, roce: 0.282, revGrowth: 0.022, netDebtEbitda: -1.6, cfoPat: 1.06, pe: 52.4 }),
  mk("NESTLEIND", "Nestle India Ltd", "INE239A01024", "NIFTY_FMCG", 1685.2, { roe: 0.682, opMargin: 0.232, pe: 58.1, revGrowth: 0.046 }),
  mk("BRITANNIA", "Britannia Industries Ltd", "INE216A01030", "NIFTY_FMCG", 4872.6, { roe: 0.462, opMargin: 0.192, pe: 54.2, revGrowth: 0.058 }),
  mk("LT", "Larsen & Toubro Ltd", "INE018A01030", "NIFTY_INFRA", 3672.1, { roe: 0.162, opMargin: 0.112, roce: 0.178, revGrowth: 0.142, netDebtEbitda: 1.1, cfoPat: 0.86, pe: 34.1 }),
  mk("ADANIPORTS", "Adani Ports and SEZ Ltd", "INE742F01042", "NIFTY_INFRA", 1284.3, { roe: 0.142, opMargin: 0.462, pe: 26.8, revGrowth: 0.118 }),
  mk("ULTRACEMCO", "UltraTech Cement Ltd", "INE481G01011", "NIFTY_INFRA", 10842.5, { roe: 0.108, opMargin: 0.168, pe: 44.6, revGrowth: 0.082 }),
  mk("SUNPHARMA", "Sun Pharmaceutical Industries Ltd", "INE044A01036", "NIFTY_PHARMA", 1792.3, { roe: 0.168, opMargin: 0.282, pe: 36.2, revGrowth: 0.094 }),
  mk("CIPLA", "Cipla Ltd", "INE059A01026", "NIFTY_PHARMA", 1486.2, { roe: 0.178, opMargin: 0.242, pe: 24.8, revGrowth: 0.068 }),
  mk("DRREDDY", "Dr Reddy's Laboratories Ltd", "INE089A01023", "NIFTY_PHARMA", 1218.4, { roe: 0.218, opMargin: 0.278, pe: 19.2, revGrowth: 0.042 }),
  mk("TATASTEEL", "Tata Steel Ltd", "INE081A01020", "NIFTY_METAL", 152.6, { roe: 0.062, opMargin: 0.088, pe: 42.5, revGrowth: -0.018 }),
  mk("HINDALCO", "Hindalco Industries Ltd", "INE038A01020", "NIFTY_METAL", 612.4, { roe: 0.108, opMargin: 0.094, pe: 12.4, revGrowth: 0.032 }),
  mk("JSWSTEEL", "JSW Steel Ltd", "INE019A01038", "NIFTY_METAL", 942.8, { roe: 0.084, opMargin: 0.102, pe: 32.6, revGrowth: 0.012 }),
  mk("DLF", "DLF Ltd", "INE271C01023", "NIFTY_REALTY", 812.6, { roe: 0.062, opMargin: 0.342, pe: 42.8, revGrowth: 0.108 }),
  mk("GODREJPROP", "Godrej Properties Ltd", "INE484J01027", "NIFTY_REALTY", 2214.5, { roe: 0.098, opMargin: 0.286, pe: 52.4, revGrowth: 0.124 }),
  mk("POWERGRID", "Power Grid Corp of India Ltd", "INE752E01010", "NIFTY_PSE", 286.4, { roe: 0.192, opMargin: 0.462, pe: 16.2, revGrowth: 0.046 }),
  mk("NTPC", "NTPC Ltd", "INE733E01010", "NIFTY_PSE", 348.2, { roe: 0.142, opMargin: 0.282, pe: 14.8, revGrowth: 0.052 }),
  mk("COALINDIA", "Coal India Ltd", "INE522F01014", "NIFTY_PSE", 386.5, { roe: 0.342, opMargin: 0.322, pe: 11.2, revGrowth: 0.018 }),
  mk("BHEL", "Bharat Heavy Electricals Ltd", "INE257A01026", "NIFTY_PSE", 242.8, { roe: 0.062, opMargin: 0.082, pe: 62.4, revGrowth: 0.108 }),
  mk("ZEEL", "Zee Entertainment Enterprises Ltd", "INE256A01028", "NIFTY_MEDIA", 142.6, { roe: 0.048, opMargin: 0.112, pe: 38.6, revGrowth: -0.062 }),
  mk("SUNTV", "Sun TV Network Ltd", "INE424H01027", "NIFTY_MEDIA", 612.8, { roe: 0.168, opMargin: 0.382, pe: 14.2, revGrowth: 0.028 }),
  mk("PVRINOX", "PVR INOX Ltd", "INE191H01014", "NIFTY_MEDIA", 1128.4, { roe: -0.042, opMargin: 0.062, pe: 84.2, revGrowth: 0.048 }),
  // Simulated suspension: no trade row on the latest session, last traded 2026-12-24.
  mk("YESBANK", "Yes Bank Ltd", "INE528G01035", "NIFTY_FIN", 18.42, { noTrade: true, lastTraded: "2026-12-24" }),
];

export const STOCK_BY_SYMBOL: Record<string, StockDef> = Object.fromEntries(STOCKS.map((s) => [s.symbol, s]));
export const SECTOR_BY_ID: Record<string, SectorDef> = Object.fromEntries(SECTORS.map((s) => [s.sector_id, s]));

export const END_SESSION = "2026-12-28"; // Monday, simulated close date
export const PREV_SESSION = "2026-12-24"; // simulated stale / last-loaded session
export const AS_OF = "2026-12-28T10:00:00Z"; // 15:30 IST close in UTC
export const GENERATED_AT = "2026-12-28T13:05:00Z";
export const DISCLAIMER = "Educational research tool. Not investment advice. Not SEBI registered.";
