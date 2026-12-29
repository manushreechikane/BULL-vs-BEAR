/**
 * Mock data service for the prototype.
 *
 * ALL numbers returned here are SIMULATED. They are generated deterministically from seeds,
 * follow the API contract v1.2 shapes, and never come from live NSE data. The UI labels them as
 * simulated on every screen.
 */

import type { BvbApi, Scenario } from "./client";
import { apiError } from "./errors";
import type {
  AbsenceReason,
  BenchmarkPricesData,
  BullBearData,
  DataStatus,
  DevelopmentsData,
  Direction,
  Envelope,
  EvidenceCount,
  EvidenceItem,
  ExplainData,
  Family,
  ForecastData,
  FundamentalsData,
  MarketEvidenceData,
  MarketOverviewData,
  Meta,
  PriceEvent,
  RiskData,
  SearchData,
  SectorDetailData,
  SectorsData,
  StockEvidenceData,
  StockPricesData,
  SummaryData,
  TechnicalData,
} from "./types";
import {
  DISCLAIMER,
  END_SESSION,
  GENERATED_AT,
  AS_OF,
  PREV_SESSION,
  SECTORS,
  SECTOR_BY_ID,
  SECTOR_COUNTS,
  STOCKS,
  STOCK_BY_SYMBOL,
  type StockDef,
} from "../mock/universe";
import {
  type SimSeries,
  generateSeries,
  hashSeed,
  mulberry32,
  pctChange,
  realisedVol,
  round2,
  sma,
  stdev,
} from "../mock/generator";

const LATENCY_MS = 360;

const RANGE_SESSIONS: Record<string, number> = {
  "1m": 22,
  "3m": 66,
  "6m": 132,
  "1y": 252,
  "5y": 1260,
};

const PERIOD_SESSIONS: Record<string, number> = { "1d": 1, "5d": 5, "21d": 21, "63d": 63 };
const PERIOD_UI: Record<string, string> = { "1d": "1D", "5d": "1W", "21d": "1M", "63d": "3M" };

export const INDEX_DEFS: { index_id: string; name: string; level: number; change_1d_pct: number; base: number }[] = [
  { index_id: "NIFTY50", name: "Nifty 50", level: 24812.35, change_1d_pct: 0.6, base: 24812.35 },
  { index_id: "NIFTY500", name: "Nifty 500", level: 22890.45, change_1d_pct: 0.42, base: 22890.45 },
  { index_id: "NIFTY_BANK", name: "Nifty Bank", level: 53920.65, change_1d_pct: 0.82, base: 53920.65 },
  { index_id: "NIFTY_IT", name: "Nifty IT", level: 41870.9, change_1d_pct: 1.24, base: 41870.9 },
  { index_id: "NIFTY_MIDCAP100", name: "Nifty Midcap 100", level: 57310.4, change_1d_pct: -0.28, base: 57310.4 },
  { index_id: "NIFTY_SMALLCAP100", name: "Nifty Smallcap 100", level: 18205.15, change_1d_pct: -0.52, base: 18205.15 },
];

const seriesCache = new Map<string, SimSeries>();
const regimeCache = new Map<string, string[]>();

function getSeries(key: string, base: number, opts?: { drift?: number; vol?: number }): SimSeries {
  let s = seriesCache.get(key);
  if (!s) {
    s = generateSeries(key, base, opts);
    seriesCache.set(key, s);
  }
  return s;
}

function stockSeries(def: StockDef): SimSeries {
  const vol = def.sector_id === "NIFTY_IT" ? 0.012 : def.sector_id === "NIFTY_FIN" ? 0.0095 : 0.0115;
  return getSeries(`STOCK:${def.symbol}`, def.price, { vol });
}

function indexSeries(): SimSeries {
  return getSeries("INDEX:NIFTY500", 22890.45, { drift: 0.00027, vol: 0.0072 });
}

function sectorSeries(sector_id: string, base: number): SimSeries {
  return getSeries(`SECTOR:${sector_id}`, base, { drift: 0.00022, vol: 0.009 });
}

function labelForDay(s: SimSeries, i: number): string {
  const close = s.closes[i];
  const s50 = s.sma50[i];
  const s200 = s.sma200[i];
  if (s50 == null || s200 == null) return "sideways";
  const above200 = close > s200;
  const prev50 = i >= 10 ? s.sma50[i - 10] : null;
  const rising = prev50 != null && s50 > prev50;
  if (above200 && rising && close > s50 * 1.015) return "strong_bull";
  if (above200 && (rising || close > s50)) return "weak_bull";
  if (!above200 && !rising && close < s50 * 0.985) return "strong_bear";
  if (!above200 && (!rising || close < s50)) return "weak_bear";
  return "sideways";
}

function regimeLabels(s: SimSeries): string[] {
  const cached = regimeCache.get("NIFTY500");
  if (cached) return cached;
  const labels = s.closes.map((_, i) => labelForDay(s, i));
  regimeCache.set("NIFTY500", labels);
  return labels;
}

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), LATENCY_MS));
}

function last<T>(arr: T[]): T {
  return arr[arr.length - 1];
}

/* ---------------- meta helpers ---------------- */

interface MetaOpts {
  sources?: Meta["sources"];
  modelVersions?: string[];
}

function sessionMeta(scenario: Scenario, opts: MetaOpts = {}): Meta {
  const stale = scenario === "stale";
  const status: DataStatus = stale ? "stale" : scenario === "partial" ? "partial" : "fresh";
  return {
    as_of: stale ? "2026-12-24T10:00:00Z" : AS_OF,
    generated_at: GENERATED_AT,
    freshness_basis: "session",
    expected_session: END_SESSION,
    loaded_session: stale ? PREV_SESSION : END_SESSION,
    data_status: status,
    stale_reason: stale ? "ingestion_failed" : null,
    sessions_missing: stale ? 2 : 0,
    sources: opts.sources ?? [{ name: "Simulated NSE bhavcopy", source_date: stale ? PREV_SESSION : END_SESSION }],
    model_versions: opts.modelVersions ?? [],
    disclaimer: DISCLAIMER,
  };
}

/** Fundamentals stay fresh for quarterly disclosure timing even when the daily market data is stale (D-28). */
function disclosureMeta(scenario: Scenario): Meta {
  const partial = scenario === "partial";
  return {
    as_of: scenario === "stale" ? "2026-12-24T10:00:00Z" : AS_OF,
    generated_at: GENERATED_AT,
    freshness_basis: "disclosure",
    expected_session: null,
    loaded_session: null,
    data_status: partial ? "partial" : "fresh",
    stale_reason: null,
    sessions_missing: 0,
    disclosure: {
      latest_announcement_loaded: "2026-10-17T11:40:00Z",
      latest_period_loaded: "2026-09-30",
      last_refreshed_at: "2026-12-26T02:10:00Z",
      expected_refresh_by: "2027-01-02T00:00:00Z",
      unloaded_filings: 0,
    },
    sources: [{ name: "Simulated company filings", source_date: "2026-10-17" }],
    model_versions: [],
    disclaimer: DISCLAIMER,
  };
}

function requireSymbol(symbol: string): StockDef {
  const def = STOCK_BY_SYMBOL[symbol.toUpperCase()];
  if (!def) {
    throw apiError(404, "symbol_not_found", `Symbol ${symbol} is not in the simulated Nifty 500 universe.`, false);
  }
  return def;
}

/* ---------------- evidence ---------------- */

let marketEvidenceCache: EvidenceItem[] | null = null;

function evidenceCounts(items: EvidenceItem[]): EvidenceCount[] {
  const fams: Family[] = ["technical", "fundamental", "risk", "market"];
  return fams.map((family) => {
    const f = items.filter((i) => i.family === family);
    return {
      family,
      pro_count: f.filter((i) => i.direction === "pro").length,
      con_count: f.filter((i) => i.direction === "con").length,
      neutral_count: f.filter((i) => i.direction === "neutral").length,
    };
  });
}

function buildMarketEvidence(scenario: Scenario): EvidenceItem[] {
  if (marketEvidenceCache) return marketEvidenceCache;
  const idx = indexSeries();
  const n = idx.closes.length - 1;
  const close = idx.closes[n];
  const ch21 = pctChange(close, idx.closes[n - 21]);
  const sma50 = idx.sma50[n] as number;
  const sma200 = idx.sma200[n] as number;
  let daysAbove = 0;
  for (let i = n; i >= 0 && idx.closes[i] > (idx.sma200[i] as number); i--) daysAbove++;
  const vol20 = realisedVol(idx.closes, 20);
  const asOfDate = END_SESSION;

  const mkItem = (
    evidence_id: string,
    factor_tag: string,
    direction: Direction,
    title: string,
    detail: string,
    value: number,
    unit: string,
    transformation: string
  ): EvidenceItem => ({
    evidence_id,
    family: "market",
    factor_tag,
    direction,
    title,
    detail,
    value,
    unit,
    as_of: AS_OF,
    computed_at: GENERATED_AT,
    source: {
      name: "Simulated NSE bhavcopy + simulated Nifty 500 membership",
      source_date: asOfDate,
      fetched_at: "2026-12-28T12:45:00Z",
      transformation,
    },
    expandable: { provenance_note: "Rule and inputs available in evidence detail", change_30d: null, change_30d_reason: "not_in_prototype" },
  });

  const items: EvidenceItem[] = [
    mkItem("ev_mkt_breadth_20261228", "mkt_breadth", "pro", "Breadth", "58% of Nifty 500 stocks are above their 50-day average", 0.58, "ratio", "Share of members with close above their 50-session average"),
    mkItem("ev_mkt_trend_20261228", "mkt_trend", "pro", "Trend", `Nifty 500 is above its 200-day average for ${daysAbove} sessions`, daysAbove, "sessions", `Close above the 200-session average for ${daysAbove} consecutive sessions`),
    mkItem("ev_mkt_vol_20261228", "mkt_vol", "pro", "Volatility", `20-day realised volatility is ${vol20}%, in the 34th percentile of 3 years`, vol20, "pct", "Annualised standard deviation of 20 daily returns vs 3-year history"),
    mkItem("ev_mkt_ad_20261228", "mkt_ad", "pro", "Advance–decline", "312 advancers vs 171 decliners", 312, "count", "Count of members with close above / below prior close"),
    mkItem("ev_mkt_sectors_20261228", "mkt_sectors", "neutral", "Sectors", "7 of 11 NSE sector indices are up today", 7, "count", "Count of sector indices with positive 1-day return"),
    mkItem("ev_mkt_smallcaps_20261228", "mkt_smallcaps", "con", "Mid and small caps lag", "Nifty Midcap 100 and Nifty Smallcap 100 are down over 5 sessions", -0.28, "pct", "5-session return of Midcap 100 and Smallcap 100"),
    mkItem("ev_mkt_bench_21d_20261228", "mkt_bench_21d", "con", "Benchmark, 21 sessions", `Nifty 500 is ${ch21 >= 0 ? "up" : "down"} ${Math.abs(ch21)}% over 21 sessions`, ch21, "pct", "21-session change in the Nifty 500 index level"),
    mkItem("ev_mkt_above50_20261228", "mkt_trend_short", "pro", "Short-term trend", `Nifty 500 close is above its 50-day average (${Math.round(sma50)})`, round2(sma50), "index", "Close vs 50-session average"),
    mkItem("ev_mkt_above200_20261228", "mkt_trend_long", "pro", "Long-term trend", `Nifty 500 close is above its 200-day average (${Math.round(sma200)})`, round2(sma200), "index", "Close vs 200-session average"),
    mkItem("ev_mkt_vix_20261228", "mkt_vix", "neutral", "India VIX", "India VIX is not available yet because the source is not verified", 0, "index", "No source; shown as unavailable"),
  ];
  marketEvidenceCache = items;
  return items;
}

/** Stock evidence items derived from simulated series + simulated fundamentals. */
function buildStockEvidence(def: StockDef): EvidenceItem[] {
  const s = stockSeries(def);
  const idx = indexSeries();
  const n = s.closes.length - 1;
  const close = s.closes[n];
  const s50 = s.sma50[n] as number;
  const s200 = s.sma200[n] as number;
  const rsi = s.rsi14[n] as number;
  const atr = s.atr14[n] as number;
  const vol20avg =
    s.volumes.slice(n - 19, n + 1).reduce((a, b) => a + b, 0) / 20;
  const volRatio = round2(s.volumes[n] / vol20avg);
  const high52 = Math.max(...s.closes.slice(Math.max(0, n - 251), n + 1));
  const distHigh = round2(((close - high52) / high52) * 100);
  const ex21 = round2(pctChange(close, s.closes[n - 21]) - pctChange(last(idx.closes), idx.closes[idx.closes.length - 1 - 21]));
  const vol3y = realisedVol(s.closes, 750);
  const rng = mulberry32(hashSeed(`ev:${def.symbol}`));

  const asOfLabel = def.noTrade ? "24 Dec" : "28 Dec";
  const asOfIso = def.noTrade ? "2026-12-24T10:00:00Z" : AS_OF;
  const src = (name: string, transformation: string, extra?: Partial<EvidenceItem["source"]>) => ({
    name,
    source_date: def.noTrade ? PREV_SESSION : END_SESSION,
    fetched_at: "2026-12-28T12:45:00Z",
    transformation,
    ...extra,
  });
  const item = (
    evidence_id: string,
    family: Family,
    factor_tag: string,
    direction: Direction,
    title: string,
    detail: string,
    value: number | null,
    unit: string,
    source: EvidenceItem["source"]
  ): EvidenceItem => ({
    evidence_id,
    family,
    factor_tag,
    direction,
    title,
    detail,
    value,
    unit,
    as_of: asOfIso,
    computed_at: GENERATED_AT,
    source,
    expandable: { provenance_note: "Formula and inputs available in evidence detail", change_30d: null, change_30d_reason: "not_in_prototype" },
  });

  const items: EvidenceItem[] = [];
  const p = (v: number, d: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(d)}%`;

  // Technical
  items.push(
    item(`ev_tech_sma50_${def.symbol}`, "technical", "tech_trend_short", close >= s50 ? "pro" : "con", close >= s50 ? "Price above the 50-day average" : "Price below the 50-day average", `Close ₹${close.toLocaleString("en-IN")} is ${close >= s50 ? "above" : "below"} the 50-session average (₹${s50.toFixed(1)}).`, s50, "INR", src("Simulated NSE bhavcopy (adjusted)", "close: adjusted_dividend_split_v1; 50-session SMA"))
  );
  items.push(
    item(`ev_tech_sma200_${def.symbol}`, "technical", "tech_trend_long", close >= s200 ? "pro" : "con", close >= s200 ? "Long-term trend is intact" : "Long-term trend is weak", `Close ₹${close.toLocaleString("en-IN")} is ${close >= s200 ? "above" : "below"} the 200-session average (₹${s200.toFixed(1)}).`, s200, "INR", src("Simulated NSE bhavcopy (adjusted)", "close: adjusted_dividend_split_v1; 200-session SMA"))
  );
  const rsiDir: Direction = rsi > 70 ? "con" : rsi < 30 ? "pro" : "neutral";
  items.push(
    item(`ev_tech_rsi_${def.symbol}`, "technical", "tech_momentum", rsiDir, `RSI(14) = ${rsi.toFixed(1)}`, rsi > 70 ? `Above its 70 convention. Momentum is extended by this measure.` : rsi < 30 ? `Below its 30 convention. Momentum is washed out by this measure.` : `Between 30 and 70. Momentum is not stretched by this measure.`, rsi, "index", src("Simulated NSE bhavcopy (adjusted)", "RSI window 14"))
  );
  const volDir: Direction = rsi > 70 ? "con" : "neutral";
  items.push(
    item(`ev_tech_atr_${def.symbol}`, "technical", "tech_volatility", volDir, "Daily range is normal", `ATR(14) is ₹${atr.toFixed(1)}, about ${((atr / close) * 100).toFixed(2)}% of the close.`, round2(atr), "INR", src("Simulated NSE bhavcopy (adjusted)", "ATR window 14"))
  );
  items.push(
    item(`ev_tech_vol_${def.symbol}`, "technical", "tech_volume", volRatio > 1.4 ? "pro" : volRatio < 0.7 ? "con" : "neutral", `Traded volume is ${volRatio.toFixed(2)}× its 20-day average`, volRatio >= 1.4 ? "Above-average participation on the latest session." : volRatio <= 0.7 ? "Below-average participation on the latest session." : "Near its recent average.", volRatio, "ratio", src("Simulated NSE bhavcopy", "Latest volume / 20-session mean volume"))
  );
  items.push(
    item(`ev_tech_52w_${def.symbol}`, "technical", "tech_position", distHigh >= -10 ? "pro" : distHigh <= -25 ? "con" : "neutral", `Price is ${p(distHigh, 1)} from its 52-week high`, distHigh >= -10 ? "Near the 52-week high." : distHigh <= -25 ? "Well below the 52-week high." : "Part-way between its high and low.", distHigh, "pct", src("Simulated NSE bhavcopy (adjusted)", "Close vs 252-session closing high"))
  );

  // Fundamental (pilot sample only)
  if (def.pilot && def.roe != null) {
    const roe = def.roe;
    const margin = def.opMargin ?? 0.15;
    const roce = def.roce ?? 0.0;
    const growth = def.revGrowth ?? 0.05;
    const pe = def.pe ?? 25;
    const sourceFiling = { name: "Simulated FY26 annual report", source_date: "2026-03-31", fetched_at: "2026-12-26T02:10:00Z", transformation: "Point-in-time disclosure as known at the cut date" };
    items.push(
      item(`ev_fund_roe_${def.symbol}`, "fundamental", "fund_roe", roe >= 0.16 ? "pro" : roe >= 0.1 ? "neutral" : "con", `Return on equity is ${(roe * 100).toFixed(1)}%`, roe >= 0.16 ? "Above the 16% reference level." : roe >= 0.1 ? "Between 10% and 16%." : "Below the 10% reference level.", roe, "ratio", sourceFiling)
    );
    items.push(
      item(`ev_fund_margin_${def.symbol}`, "fundamental", "fund_margin", margin >= 0.16 ? "pro" : "con", `Operating margin is ${(margin * 100).toFixed(1)}%`, margin >= 0.16 ? "Above the 16% reference level." : "Below the 16% reference level.", margin, "ratio", sourceFiling)
    );
    if (def.roce != null) {
      items.push(
        item(`ev_fund_roce_${def.symbol}`, "fundamental", "fund_roce", roce >= 0.15 ? "pro" : "con", `Return on capital employed is ${(roce * 100).toFixed(0)}%`, roce >= 0.15 ? "Above the 15% reference level." : "Below the 15% reference level.", roce, "ratio", sourceFiling)
      );
    }
    items.push(
      item(`ev_fund_growth_${def.symbol}`, "fundamental", "fund_growth", growth >= 0.09 ? "pro" : "con", `Revenue grew ${(growth * 100).toFixed(1)}% year on year`, growth >= 0.09 ? "Above the 9% reference level." : "Below its own 5-year median of 9.1%.", growth, "ratio", sourceFiling)
    );
    const peDir: Direction = pe > 30 ? "con" : pe > 18 ? "neutral" : "pro";
    items.push(
      item(`ev_fund_pe_${def.symbol}`, "fundamental", "fund_valuation", peDir, `P/E (trailing) is ${pe.toFixed(1)}`, pe > 30 ? "Above the 30× reference level." : pe > 18 ? "Between 18× and 30×." : "Below the 18× reference level.", pe, "x", { ...sourceFiling, name: "Simulated NSE bhavcopy, simulated TTM EPS from filings" })
    );
  }

  // Risk
  const cvar = round2(-(1.9 + rng() * 2.2));
  items.push(
    item(`ev_risk_vol_${def.symbol}`, "risk", "risk_vol", vol3y > 30 ? "con" : vol3y > 20 ? "neutral" : "pro", `Volatility is ${vol3y.toFixed(1)}% annualised`, vol3y <= 20 ? "Below the 20% reference level." : vol3y <= 30 ? "Between 20% and 30%." : "Above the 30% reference level.", vol3y, "pct", src("Simulated bhavcopy, 3-year daily returns", "Annualised standard deviation of daily returns"))
  );
  items.push(
    item(`ev_risk_cvar_${def.symbol}`, "risk", "risk_tail", cvar < -3 ? "con" : "neutral", `Expected shortfall (95%, 1 day) is ${p(cvar, 1)}`, cvar < -3 ? "Wider than the −3% reference level." : "Within the −3% reference level.", cvar, "pct", src("Simulated bhavcopy, 750 daily returns", "Historical simulation: mean loss beyond the 5th percentile"))
  );
  const mdd = drawdownStats(s).maxDrawdownPct;
  items.push(
    item(`ev_risk_drawdown_${def.symbol}`, "risk", "risk_drawdown", mdd < -30 ? "con" : mdd < -20 ? "neutral" : "pro", `Max drawdown over 5 years is ${p(mdd, 1)}`, mdd < -30 ? "Deeper than the −30% reference level." : mdd < -20 ? "Between −20% and −30%." : "Within the −20% reference level.", mdd, "pct", src("Simulated bhavcopy, 5-year closes", "Largest peak-to-trough fall in close"))
  );

  // Market (relative)
  items.push(
    item(`ev_mkt_relstrength_${def.symbol}`, "market", "mkt_relstrength", ex21 >= 0.25 ? "pro" : ex21 <= -0.25 ? "con" : "neutral", ex21 >= 0 ? "Ahead of the Nifty 500" : "Behind the Nifty 500", `21-session return is ${p(ex21, 1)} versus the Nifty 500.`, ex21, "pct", src("Simulated bhavcopy and simulated index file", "Stock 21-session return minus Nifty 500 21-session return"))
  );
  items.push(
    item(`ev_mkt_beta_${def.symbol}`, "market", "mkt_sector", ex21 >= 0 ? "neutral" : "con", ex21 >= 0 ? "Moving with its sector" : "Lagging the broad market", ex21 >= 0 ? "Sector move is in line with the broad market over 21 sessions." : "The stock has not kept pace with the broad market over 21 sessions.", ex21, "pct", src("Simulated bhavcopy and sim index file", "21-session relative return vs sector proxy"))
  );

  void asOfLabel;
  return items;
}

function drawdownStats(s: SimSeries): { maxDrawdownPct: number; peakIdx: number; troughIdx: number; series: { trade_date: string; pct: number }[] } {
  const closes = s.closes;
  const n = closes.length;
  const start = Math.max(0, n - 1260);
  let peakIdx = start;
  let maxDd = 0;
  let ddPeak = start;
  let ddTrough = start;
  const series: { trade_date: string; pct: number }[] = [];
  let runningPeak = closes[start];
  for (let i = start; i < n; i++) {
    if (closes[i] > runningPeak) runningPeak = closes[i];
    const dd = ((closes[i] - runningPeak) / runningPeak) * 100;
    series.push({ trade_date: s.dates[i], pct: round2(dd) });
    if (dd < maxDd) {
      maxDd = dd;
      ddTrough = i;
      ddPeak = closes.slice(start, i + 1).reduce((best, v, j) => (v >= closes[start + best] ? j : best), 0) + start;
    }
  }
  void peakIdx;
  return { maxDrawdownPct: round2(maxDd), peakIdx: ddPeak, troughIdx: ddTrough, series };
}

/* ---------------- market data builders ---------------- */

function regimeDisplay(label: string): string {
  const map: Record<string, string> = {
    strong_bull: "Bullish",
    weak_bull: "Moderately bullish",
    sideways: "Sideways",
    weak_bear: "Moderately bearish",
    strong_bear: "Bearish",
    high_volatility: "High volatility",
    low_volatility: "Low volatility",
    uncertain: "Uncertain",
  };
  return map[label] ?? label;
}

export { regimeDisplay };

function sectorChange(sector_id: string, sessions: number): number {
  const sd = SECTOR_BY_ID[sector_id];
  const s = sectorSeries(sector_id, sd.level);
  return pctChange(last(s.closes), s.closes[s.closes.length - 1 - sessions]);
}

/* ---------------- mock API ---------------- */

export function createMockApi(scenario: Scenario): BvbApi {
  const fail = (endpoint: string): never => {
    throw apiError(500, "internal_error", `Simulated failure for ${endpoint}. Switch the data state to Fresh and retry.`, true);
  };

  return {
    async getMarketOverview(horizon) {
      const items = buildMarketEvidence(scenario);
      const idx = indexSeries();
      const n = idx.closes.length - 1;
      const labels = regimeLabels(idx);
      const close = idx.closes[n];
      const s200 = idx.sma200[n] as number;
      let daysAbove = 0;
      for (let i = n; i >= 0 && idx.closes[i] > (idx.sma200[i] as number); i--) daysAbove++;
      const vol20 = realisedVol(idx.closes, 20);
      const vols: number[] = [];
      for (let i = n - 750; i <= n; i += 5) vols.push(realisedVol(idx.closes.slice(0, i + 1), 20));
      const pctile = Math.round((vols.filter((v) => v < vol20).length / vols.length) * 100);
      const data: MarketOverviewData = {
        horizon_sessions: horizon,
        benchmark: {
          index_id: "NIFTY500",
          name: "Nifty 500",
          level: round2(close),
          as_of: scenario === "stale" ? "2026-12-24T10:00:00Z" : AS_OF,
          change_1d_pct: pctChange(close, idx.closes[n - 1]),
          change_5d_pct: pctChange(close, idx.closes[n - 5]),
          change_21d_pct: pctChange(close, idx.closes[n - 21]),
          change_1d_points: round2(close - idx.closes[n - 1]),
        },
        regime: {
          as_of: AS_OF,
          label: labels[n],
          method: "rule",
          rule_version: "regime_rule_v1",
          components: {
            trend: { state: close > s200 ? "above_200dma" : "below_200dma", benchmark_above_200dma_days: daysAbove },
            volatility: { realised_vol_20d_pct: vol20, percentile_3y: pctile / 100 },
            breadth: { pct_above_50dma: 0.58 },
          },
          probabilities: null,
          probabilities_reason: "model_not_accepted",
        },
        regime_history: idx.dates.slice(-40).map((trade_date, i) => {
          const real = labels.length - 40 + i;
          return { trade_date, label: labels[real], probability: null, probability_reason: "model_not_accepted" as AbsenceReason };
        }),
        breadth: {
          universe_size: 500,
          advancers: 312,
          decliners: 171,
          unchanged: 17,
          pct_above_50dma: 0.58,
          pct_above_200dma: 0.63,
        },
        indices: INDEX_DEFS.map((d) => {
          const s = getSeries(`INDEX:${d.index_id}`, d.base, { vol: 0.008 });
          const nn = s.closes.length - 1;
          return {
            index_id: d.index_id,
            name: d.name,
            venue: d.index_id === "NIFTY500" ? "NSE · benchmark" : "NSE",
            level: round2(last(s.closes)),
            change_1d_pct: pctChange(last(s.closes), s.closes[nn - 1]),
            change_5d_pct: pctChange(last(s.closes), s.closes[nn - 5]),
            change_21d_pct: pctChange(last(s.closes), s.closes[nn - 21]),
            spark: s.closes.slice(-20).filter((_, i) => i % 2 === 0).map(round2),
          };
        }),
        india_vix: { value: null, reason: "source_not_available" },
        evidence_summary: evidenceCounts(items),
        developments: {
          status: "not_available_in_prototype",
          reason: "not_in_prototype",
          items: [],
          note: "Exchange announcement ingestion and sentiment run before public beta.",
        },
      };
      return delay<Envelope<MarketOverviewData>>({ meta: sessionMeta(scenario, { sources: [{ name: "Simulated NSE bhavcopy", source_date: END_SESSION }, { name: "Simulated Nifty 500 membership", source_date: END_SESSION }] }), data });
    },

    async getBenchmarkPrices(range) {
      const idx = indexSeries();
      const labels = regimeLabels(idx);
      const sessions = RANGE_SESSIONS[range] ?? 252;
      if (!(range in RANGE_SESSIONS)) throw apiError(400, "bad_request", `Unknown range: ${range}`, false);
      const n = idx.closes.length;
      const start = n - sessions;
      const series: BenchmarkPricesData["series"] = [];
      for (let i = start; i < n; i++) {
        series.push({
          trade_date: idx.dates[i],
          close: idx.closes[i],
          sma50: idx.sma50[i] == null ? null : round2(idx.sma50[i] as number),
          sma200: idx.sma200[i] == null ? null : round2(idx.sma200[i] as number),
          regime_label: labels[i],
        });
      }
      const data: BenchmarkPricesData = {
        index_id: "NIFTY500",
        range,
        series,
        regime_history: series.map((p) => ({ trade_date: p.trade_date, label: p.regime_label })),
      };
      return delay<Envelope<BenchmarkPricesData>>({ meta: sessionMeta(scenario), data });
    },

    async getSectors(period) {
      if (scenario === "error") fail("/v1/market/sectors");
      if (!(period in PERIOD_SESSIONS)) throw apiError(400, "bad_request", `Unknown period: ${period}`, false);
      const sessions = PERIOD_SESSIONS[period];
      const sectors = SECTORS.map((s) => {
        const rng = mulberry32(hashSeed(`sector-breadth:${s.sector_id}`));
        const count = SECTOR_COUNTS[s.sector_id] ?? 20;
        const upShare = Math.min(0.92, Math.max(0.08, 0.5 + (s.change_pct / 100) * 14));
        const advancers = Math.round(count * upShare);
        return {
          sector_id: s.sector_id,
          name: s.name,
          index_symbol: s.index_symbol,
          change_pct: sectorChange(s.sector_id, sessions),
          constituents_count: count,
          advancers,
          decliners: count - advancers,
          weight_pct: null,
          weight_reason: "source_not_available" as AbsenceReason,
        };
      });
      const data: SectorsData = { period: PERIOD_UI[period], as_of: scenario === "stale" ? "2026-12-24T10:00:00Z" : AS_OF, sectors };
      return delay<Envelope<SectorsData>>({ meta: sessionMeta(scenario), data });
    },

    async getSector(sectorId) {
      if (scenario === "error") fail("/v1/market/sectors/{sector_id}");
      const sd = SECTOR_BY_ID[sectorId];
      if (!sd) throw apiError(404, "bad_request", `Unknown sector: ${sectorId}`, false);
      const s = sectorSeries(sd.sector_id, sd.level);
      const n = s.closes.length - 1;
      const members = sd.members.map((sym) => {
        const def = STOCK_BY_SYMBOL[sym];
        const ss = stockSeries(def);
        const m = ss.closes.length - 1;
        const ev = buildStockEvidence(def);
        const c = evidenceCounts(ev);
        const total = c.reduce((acc, x) => ({ pro: acc.pro + x.pro_count, con: acc.con + x.con_count, neutral: acc.neutral + x.neutral_count }), { pro: 0, con: 0, neutral: 0 });
        return {
          symbol: def.symbol,
          name: def.name,
          close: ss.closes[m],
          change_1d_pct: pctChange(ss.closes[m], ss.closes[m - 1]),
          pro_count: total.pro,
          con_count: total.con,
          neutral_count: total.neutral,
        };
      });
      const sorted = [...members].sort((a, b) => b.change_1d_pct - a.change_1d_pct);
      const advancers = members.filter((m) => m.change_1d_pct > 0).length;
      const decliners = members.filter((m) => m.change_1d_pct < 0).length;
      const evSummary = evidenceCounts(members.flatMap((m) => buildStockEvidence(STOCK_BY_SYMBOL[m.symbol])));
      const data: SectorDetailData = {
        sector_id: sd.sector_id,
        name: sd.name,
        index_symbol: sd.index_symbol,
        as_of: scenario === "stale" ? "2026-12-24T10:00:00Z" : AS_OF,
        index: { level: last(s.closes), change_1d_pct: pctChange(s.closes[n], s.closes[n - 1]), change_5d_pct: pctChange(s.closes[n], s.closes[n - 5]), change_21d_pct: pctChange(s.closes[n], s.closes[n - 21]) },
        breadth: { constituents_count: SECTOR_COUNTS[sd.sector_id] ?? members.length, advancers, decliners, unchanged: Math.max(0, members.length - advancers - decliners) },
        top_contributors: sorted.slice(0, 3).map((m) => ({ symbol: m.symbol, name: m.name, change_1d_pct: m.change_1d_pct, weight_pct: null, weight_reason: "source_not_available" })),
        top_detractors: sorted.slice(-3).reverse().map((m) => ({ symbol: m.symbol, name: m.name, change_1d_pct: m.change_1d_pct, weight_pct: null, weight_reason: "source_not_available" })),
        evidence_summary: evSummary,
        constituents: members,
      };
      return delay<Envelope<SectorDetailData>>({ meta: sessionMeta(scenario), data });
    },

    async getDevelopments() {
      const data: DevelopmentsData = {
        status: "not_available_in_prototype",
        reason: "not_in_prototype",
        items: [],
        note: "Exchange announcement ingestion and sentiment run before public beta.",
      };
      return delay<Envelope<DevelopmentsData>>({ meta: sessionMeta(scenario), data });
    },

    async getMarketEvidence(horizon) {
      if (scenario === "error") fail("/v1/market/evidence");
      const items = buildMarketEvidence(scenario);
      const data: MarketEvidenceData = {
        horizon_sessions: horizon,
        as_of: scenario === "stale" ? "2026-12-24T10:00:00Z" : AS_OF,
        counts: evidenceCounts(items),
        items,
      };
      return delay<Envelope<MarketEvidenceData>>({ meta: sessionMeta(scenario), data });
    },

    async search(query) {
      const q = query.trim().toLowerCase();
      if (!q) return delay<Envelope<SearchData>>({ meta: sessionMeta(scenario), data: { query, results: [] } });
      const matches = STOCKS.filter((s) => s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.isin.toLowerCase().includes(q));
      matches.sort((a, b) => {
        const ap = a.symbol.toLowerCase().startsWith(q) ? 0 : 1;
        const bp = b.symbol.toLowerCase().startsWith(q) ? 0 : 1;
        return ap - bp || a.symbol.localeCompare(b.symbol);
      });
      const data: SearchData = {
        query,
        results: matches.slice(0, 8).map((s) => ({ symbol: s.symbol, name: s.name, isin: s.isin, sector_id: s.sector_id })),
      };
      return delay<Envelope<SearchData>>({ meta: sessionMeta(scenario), data });
    },

    async getSummary(symbol) {
      const def = requireSymbol(symbol);
      const s = stockSeries(def);
      const n = s.closes.length - 1;
      const priceIdx = def.noTrade ? n - 2 : n; // simulated suspension: last traded session is 24 Dec
      const close = s.closes[priceIdx];
      const ev = buildStockEvidence(def);
      const partial = scenario === "partial";
      const rng = mulberry32(hashSeed(`delivery:${def.symbol}`));
      const delivery = round2(0.32 + rng() * 0.22);
      const data: SummaryData = {
        symbol: def.symbol,
        isin: def.isin,
        name: def.name,
        sector: { sector_id: def.sector_id, name: SECTOR_BY_ID[def.sector_id]?.name ?? def.sector_id },
        sector_reason: null,
        as_of: AS_OF,
        price: {
          close: round2(close),
          change_1d_pct: pctChange(close, s.closes[priceIdx - 1]),
          change_5d_pct: pctChange(close, s.closes[priceIdx - 5]),
          change_21d_pct: pctChange(close, s.closes[priceIdx - 21]),
          volume: s.volumes[priceIdx],
          delivery_pct: partial ? null : delivery,
          delivery_pct_reason: partial ? "data_missing" : null,
          trade_status: def.noTrade ? "no_trade" : "traded",
          last_traded_session: def.noTrade ? PREV_SESSION : END_SESSION,
          price_reason: null,
          adjusted_basis: "price_adjusted",
        },
        evidence_summary: evidenceCounts(ev),
        facts: { pe: def.pe ?? null, market_cap_cr: null, dividend_yield_pct: null },
        risk_conflict: { active: false, reasons: [] },
      };
      return delay<Envelope<SummaryData>>({ meta: sessionMeta(scenario), data });
    },

    async getStockPrices(symbol, range) {
      const def = requireSymbol(symbol);
      if (!(range in RANGE_SESSIONS)) throw apiError(400, "bad_request", `Unknown range: ${range}`, false);
      const s = stockSeries(def);
      const sessions = RANGE_SESSIONS[range];
      const n = s.closes.length;
      const start = Math.max(0, n - sessions);
      const series = s.bars.slice(start).map((b, j) => {
        const i = start + j;
        return {
          ...b,
          sma50: s.sma50[i] == null ? null : round2(s.sma50[i] as number),
          sma200: s.sma200[i] == null ? null : round2(s.sma200[i] as number),
          bb_upper: s.bbUpper[i] == null ? null : round2(s.bbUpper[i] as number),
          bb_lower: s.bbLower[i] == null ? null : round2(s.bbLower[i] as number),
        };
      });
      const events: PriceEvent[] = [];
      const offsets: { back: number; event_type: string; title: string }[] = [
        { back: 30, event_type: "dividend", title: "Interim dividend ex-date" },
        { back: 50, event_type: "results", title: "Q2 FY27 results" },
        { back: 250, event_type: "results", title: "Q3 FY26 results" },
      ];
      for (const o of offsets) {
        const i = n - 1 - o.back;
        if (i > start && s.dates[i]) events.push({ trade_date: s.dates[i], event_type: o.event_type, title: o.title, source_url: "https://example.invalid/simulated-filing" });
      }
      const data: StockPricesData = { symbol: def.symbol, range, adjusted_basis: "price_adjusted", series, events };
      return delay<Envelope<StockPricesData>>({ meta: sessionMeta(scenario), data });
    },

    async getTechnical(symbol) {
      const def = requireSymbol(symbol);
      const s = stockSeries(def);
      const idx = indexSeries();
      const n = s.closes.length - 1;
      const close = s.closes[n];
      const s50 = s.sma50[n] as number;
      const s200 = s.sma200[n] as number;
      const rsi = s.rsi14[n] as number;
      const atr = s.atr14[n] as number;
      const volAvg = s.volumes.slice(n - 19, n + 1).reduce((a, b) => a + b, 0) / 20;
      const high52 = Math.max(...s.closes.slice(Math.max(0, n - 251), n + 1));
      const low52 = Math.min(...s.closes.slice(Math.max(0, n - 251), n + 1));
      const ex21 = round2(pctChange(close, s.closes[n - 21]) - pctChange(last(idx.closes), idx.closes[idx.closes.length - 1 - 21]));
      const partial = scenario === "partial";
      const swingLow = Math.min(...s.bars.slice(n - 19, n + 1).map((b) => b.low));
      const swingHigh = Math.max(...s.bars.slice(n - 19, n + 1).map((b) => b.high));
      const data: TechnicalData = {
        symbol: def.symbol,
        as_of: def.noTrade ? "2026-12-24T10:00:00Z" : AS_OF,
        families: {
          trend: [
            { key: "sma_50", label: "SMA 50", value: round2(s50), unit: "INR", window: 50, as_of: AS_OF, source: "computed_from_simulated_bhavcopy", note: close >= s50 ? "Price above" : "Price below" },
            { key: "sma_200", label: "SMA 200", value: round2(s200), unit: "INR", window: 200, as_of: AS_OF, source: "computed_from_simulated_bhavcopy", note: close >= s200 ? "Price above" : "Price below" },
          ],
          momentum: [
            { key: "rsi_14", label: "RSI(14)", value: partial ? null : rsi, value_reason: partial ? "data_missing" : null, unit: "index", window: 14, note: rsi > 70 ? "Above 70 convention" : rsi < 30 ? "Below 30 convention" : "Between 30 and 70" },
            { key: "return_21d_pct", label: "Return, 21 sessions", value: pctChange(close, s.closes[n - 21]), unit: "pct", window: 21, note: "Price change" },
          ],
          volatility: [
            { key: "atr_14", label: "ATR(14)", value: round2(atr), unit: "INR", window: 14, note: "Typical daily range" },
            { key: "realised_vol_20d_pct", label: "Realised volatility, 20 day", value: realisedVol(s.closes, 20), unit: "pct", window: 20, note: "Annualised" },
          ],
          volume: [
            { key: "volume_ratio_20", label: "Volume ratio, 20d", value: round2(s.volumes[n] / volAvg), unit: "ratio", window: 20, note: s.volumes[n] / volAvg >= 1.4 ? "Above average" : s.volumes[n] / volAvg <= 0.7 ? "Below average" : "Near average" },
          ],
          position: [
            { key: "dist_52w_high_pct", label: "To 52-week high", value: round2(((close - high52) / high52) * 100), unit: "pct", window: 252, note: close >= high52 * 0.9 ? "Near the high" : "Below the high" },
            { key: "52w_low", label: "52-week low", value: round2(low52), unit: "INR", window: 252, note: "" },
          ],
          relative: [
            { key: "excess_return_21d_pct", label: "vs Nifty 500, 21d", value: ex21, unit: "pct", benchmark: "NIFTY500", window: 21, note: ex21 >= 0 ? "Slightly ahead" : "Slightly behind" },
          ],
        },
        levels: {
          support: [{ price: round2(swingLow), confirmed_on: s.dates[n - 7], method: "swing_low_k3" }],
          resistance: [{ price: round2(swingHigh), confirmed_on: s.dates[n - 5], method: "swing_high_k3" }],
        },
        levels_reason: null,
      };
      return delay<Envelope<TechnicalData>>({ meta: sessionMeta(scenario), data });
    },

    async getFundamentals(symbol) {
      const def = requireSymbol(symbol);
      if (!def.pilot) {
        const data: FundamentalsData = { symbol: def.symbol, status: "not_in_pilot", reason: "not_in_pilot", basis: null, ratios: [], facts: [], f_score: null };
        return delay<Envelope<FundamentalsData>>({ meta: disclosureMeta(scenario), data });
      }
      const rng = mulberry32(hashSeed(`fund:${def.symbol}`));
      const partial = scenario === "partial";
      const pct = (min: number, spread: number) => Math.round(min + rng() * spread);
      const ratio = (
        key: string,
        label: string,
        value: number,
        unit: "ratio" | "pct" | "x",
        higher_is_better: boolean,
        sectorPercentile: number,
        ownPercentile: number
      ) => ({
        key,
        label,
        value: round2(value),
        unit,
        higher_is_better,
        period_end: "2026-03-31",
        period_type: "FY",
        announced_at: "2026-04-12T11:30:00Z",
        source: { name: "Simulated FY26 annual report", fetched_at: "2026-12-26T02:10:00Z" },
        sector_percentile: sectorPercentile / 100,
        sector_peer_count: def.sector_id === "NIFTY_IT" ? 38 : pct(18, 30),
        own_history_percentile: partial && key === "cfo_pat" ? null : ownPercentile / 100,
        percentile_reason: partial && key === "cfo_pat" ? ("data_missing" as AbsenceReason) : null,
      });
      const ratios = [
        ratio("roe", "Return on equity", (def.roe ?? 0.15) * 100, "pct", true, pct(60, 38), pct(50, 42)),
        ratio("op_margin", "Operating margin", (def.opMargin ?? 0.14) * 100, "pct", true, pct(55, 40), pct(45, 45)),
        ratio("roce", "ROCE", (def.roce ?? 0.14) * 100, "pct", true, pct(55, 42), pct(50, 40)),
      ];
      if (def.netDebtEbitda != null) ratios.push(ratio("net_debt_ebitda", "Net debt / EBITDA", def.netDebtEbitda, "x", false, pct(60, 35), pct(45, 40)));
      if (def.cfoPat != null) ratios.push(ratio("cfo_pat", "CFO / PAT", def.cfoPat, "x", true, pct(50, 38), pct(45, 38)));
      if (def.pe != null) ratios.push(ratio("pe", "P/E, trailing", def.pe, "x", false, pct(45, 45), pct(50, 40)));
      const data: FundamentalsData = {
        symbol: def.symbol,
        status: "ok",
        reason: null,
        basis: "consolidated",
        ratios,
        facts: [
          { line_item: "revenue", value: Math.round((def.price * 25 * 1e6) / 10), unit: "INR", period_start: "2025-04-01", period_end: "2026-03-31", period_type: "FY", announced_at: "2026-04-12T11:30:00Z", version: 1 },
        ],
        f_score: { value: 5 + Math.floor(rng() * 4), max: 9, signals: [{ key: "roa_positive", met: true }, { key: "cfo_positive", met: true }, { key: "lower_leverage", met: (def.netDebtEbitda ?? 0) < 1.5 }] },
        f_score_reason: null,
        snapshot_note: `FY26 annual report · announced 12 Apr 2026 · values as known at the cut date`,
      };
      return delay<Envelope<FundamentalsData>>({ meta: disclosureMeta(scenario), data });
    },

    async getStockEvidence(symbol) {
      const def = requireSymbol(symbol);
      const items = buildStockEvidence(def);
      const data: StockEvidenceData = { symbol: def.symbol, as_of: def.noTrade ? "2026-12-24T10:00:00Z" : AS_OF, counts: evidenceCounts(items), items };
      return delay<Envelope<StockEvidenceData>>({ meta: sessionMeta(scenario), data });
    },

    async getBullBear(symbol) {
      const def = requireSymbol(symbol);
      const items = buildStockEvidence(def);
      const fams: Family[] = def.pilot ? ["technical", "fundamental", "risk", "market"] : ["technical", "risk", "market"];
      const families = fams.map((family) => {
        const f = items.filter((i) => i.family === family);
        return {
          family,
          pro_count: f.filter((i) => i.direction === "pro").length,
          con_count: f.filter((i) => i.direction === "con").length,
          neutral_count: f.filter((i) => i.direction === "neutral").length,
          items: f.map((i) => ({ evidence_id: i.evidence_id, direction: i.direction, title: i.title })),
        };
      });
      const s = stockSeries(def);
      const n = s.closes.length - 1;
      const s200 = s.sma200[n] as number;
      const data: BullBearData = {
        symbol: def.symbol,
        as_of: def.noTrade ? "2026-12-24T10:00:00Z" : AS_OF,
        label: "provisional",
        method_note: "Evidence summary only. Numeric weighting is not validated and is not shown.",
        score: null,
        score_reason: "not_validated",
        families,
        invalidation: [
          { condition: "close_below_sma_200", text: `A close below the 200-session average (₹${s200.toFixed(1)}) would remove the trend support.`, evidence_ids: [`ev_tech_sma200_${def.symbol}`] },
          { condition: "earnings_revision_negative", text: "A negative earnings revision would weaken the fundamental support.", evidence_ids: [] },
        ],
        news_family: { status: "not_available_in_prototype", reason: "not_in_prototype" },
      };
      return delay<Envelope<BullBearData>>({ meta: sessionMeta(scenario), data });
    },

    async getForecast(symbol) {
      if (scenario === "error") fail("/v1/stocks/{symbol}/forecast");
      const def = requireSymbol(symbol);
      const rng = mulberry32(hashSeed(`forecast:${def.symbol}`));
      const p = round2(0.51 + rng() * 0.1);
      const low = round2(-(4.2 + rng() * 4));
      const high = round2(6.2 + rng() * 4);
      const width = round2(high - low);
      const label = width < 8 ? "narrow" : width < 14 ? "typical" : "wide";
      const nPred = 120 + Math.floor(rng() * 140);
      const baseRate = round2(0.5 + rng() * 0.06);
      const hitRate = round2(baseRate + 0.01 + rng() * 0.05);
      const data: ForecastData = {
        symbol: def.symbol,
        as_of: def.noTrade ? "2026-12-24T10:00:00Z" : AS_OF,
        cost_threshold_pct: 0.25,
        cost_threshold_note: "Round-trip verified charges 0.222% + assumed slippage, rounded. Simulated example.",
        forecasts: [
          { horizon_days: 5, status: "unavailable", reason: "model_not_accepted" },
          {
            horizon_days: 21,
            status: "ok",
            reason: null,
            probability: {
              p_positive_after_cost: p,
              target: "P(forward adjusted return over 21 sessions > cost_threshold_pct)",
              calibrated: true,
              calibration_method: "platt_on_validation_window",
              base_rate_train: baseRate,
              model_id: "xgb_dir_21d@1.0.0",
              model_acceptance: "track_a_passed",
              as_of: def.noTrade ? "2026-12-24T10:00:00Z" : AS_OF,
            },
            interval: { low_pct: low, high_pct: high, coverage: 0.9, method: "split_conformal", calibration_n: 1240, basis: "forward_adjusted_return_pct" },
            interval_reason: null,
            uncertainty: { band_width_pct: width, label_rule: "band_width_pct / median_band_width_train", label, note: "Uncertainty is the 90% prediction-interval width. Not a probability." },
            uncertainty_reason: null,
            historical_reliability: {
              slice_id: `xgb_dir_21d@1.0.0|regime:weak_bull|horizon:21`,
              regime: scenario === "stale" ? "weak_bull" : "weak_bull",
              n_predictions: nPred,
              period_start: "2024-06-03",
              period_end: "2025-11-28",
              base_rate: baseRate,
              hit_rate: hitRate,
              brier: round2(0.23 + rng() * 0.03),
              reliability_curve_ref: "/v1/models/xgb_dir_21d@1.0.0/performance#horizon-21-regime-weak_bull",
            },
            reliability_reason: null,
          },
          { horizon_days: 63, status: "unavailable", reason: "insufficient_history" },
        ],
      };
      return delay<Envelope<ForecastData>>({ meta: sessionMeta(scenario, { modelVersions: ["xgb_dir_21d@1.0.0 (simulated)"] }), data });
    },

    async getRisk(symbol) {
      const def = requireSymbol(symbol);
      const s = stockSeries(def);
      const idx = indexSeries();
      const n = s.closes.length - 1;
      const rets = (closes: number[], from: number, to: number) => {
        const out: number[] = [];
        for (let i = from + 1; i <= to; i++) out.push(closes[i] / closes[i - 1] - 1);
        return out;
      };
      const r3y = rets(s.closes, n - 750, n);
      const r20 = rets(s.closes, n - 20, n);
      const annualVol = round2(stdev(r3y) * Math.sqrt(252) * 100);
      const vol20 = round2(stdev(r20) * Math.sqrt(252) * 100);
      const dd = drawdownStats(s);
      const sortedR = [...r3y].sort((a, b) => a - b);
      const varIdx = Math.floor(sortedR.length * 0.05);
      const varPct = round2(sortedR[varIdx] * 100);
      const cvarPct = round2((sortedR.slice(0, Math.max(1, varIdx)).reduce((a, b) => a + b, 0) / Math.max(1, varIdx)) * 100);
      const mean = r3y.reduce((a, b) => a + b, 0) / r3y.length;
      const sharpe = round2((mean * 252) / (stdev(r3y) * Math.sqrt(252)));
      const downside = r3y.filter((r) => r < 0);
      const sortino = round2((mean * 252) / (stdev(downside) * Math.sqrt(252)));
      const idxR = rets(idx.closes, idx.closes.length - 1 - 750, idx.closes.length - 1);
      const mret = idxR.reduce((a, b) => a + b, 0) / idxR.length;
      const cov = r3y.reduce((acc, r, i) => acc + (r - mean) * (idxR[i] - mret), 0) / r3y.length;
      const mvar = idxR.reduce((acc, r) => acc + (r - mret) ** 2, 0) / idxR.length;
      const beta = round2(cov / mvar);
      const partial = scenario === "partial";
      const data: RiskData = {
        symbol: def.symbol,
        as_of: def.noTrade ? "2026-12-24T10:00:00Z" : AS_OF,
        volatility_annualised_pct: annualVol,
        vol_20d_annualised_pct: vol20,
        max_drawdown: { pct: dd.maxDrawdownPct, peak_date: s.dates[dd.peakIdx], trough_date: s.dates[dd.troughIdx], window_years: 5 },
        var: { level: 0.95, horizon_days: 1, method: "historical_simulation", lookback_days: 750, value_pct: varPct },
        cvar: { level: 0.95, horizon_days: 1, method: "historical_simulation", lookback_days: 750, value_pct: cvarPct },
        sharpe: { window_years: 3, value: partial ? null : sharpe, risk_free_note: "risk_free = 0 in prototype" },
        sharpe_reason: partial ? "data_missing" : null,
        sortino: { window_years: 3, value: sortino },
        beta: { benchmark: "NIFTY500", window_years: 3, value: beta },
        conflict_flag: { active: false, reasons: [] },
        next_event: null,
        next_event_reason: "not_in_prototype",
        drawdown_series: dd.series.slice(-252).filter((_, i) => i % 4 === 0),
      };
      return delay<Envelope<RiskData>>({ meta: sessionMeta(scenario), data });
    },

    async getExplain(symbol) {
      const def = requireSymbol(symbol);
      const s = stockSeries(def);
      const idx = indexSeries();
      const n = s.closes.length - 1;
      const rsi = s.rsi14[n] as number;
      const ex21 = round2(pctChange(s.closes[n], s.closes[n - 21]) - pctChange(last(idx.closes), idx.closes[idx.closes.length - 1 - 21]));
      const rng = mulberry32(hashSeed(`explain:${def.symbol}`));
      const cMarket = round2((ex21 >= 0 ? 1 : -1) * (0.025 + rng() * 0.02));
      const cFund = round2((def.pilot ? (def.roe ?? 0.15) - 0.14 : 0.02) * 0.4);
      const cTech = round2((rsi > 70 ? -1 : 1) * (0.012 + rng() * 0.018));
      const cRisk = round2(-(0.004 + rng() * 0.012));
      const ev = buildStockEvidence(def);
      const line = (item: EvidenceItem) => ({ text: `${item.title}. ${item.detail}`, evidence_ids: [item.evidence_id] });
      const relLines = ev.filter((e) => ["ev_mkt_relstrength", "ev_tech_rsi", "ev_fund_margin", "ev_fund_roe"].some((k) => e.evidence_id.startsWith(k))).slice(0, 3).map(line);
      const data: ExplainData = {
        symbol: def.symbol,
        as_of: def.noTrade ? "2026-12-24T10:00:00Z" : AS_OF,
        status: "ok",
        reason: null,
        model_id: "xgb_dir_21d@1.0.0",
        method: "tree_shap (simulated example)",
        baseline_note: "Explains the simulated model output, not the market. No model has been trained or validated.",
        top_features: [
          { key: "excess_return_21d_pct", label: `21-day return vs Nifty 500 · ${ex21 >= 0 ? "+" : "−"}${Math.abs(ex21).toFixed(1)}%`, family: "market", value: ex21, contribution: cMarket },
          { key: "rsi_14", label: `RSI(14) · ${rsi.toFixed(1)}`, family: "technical", value: rsi, contribution: cTech },
          { key: "op_margin", label: "Operating margin", family: "fundamental", value: def.opMargin ?? 0.14, contribution: cFund },
        ],
        family_contributions: [
          { family: "market", contribution: cMarket },
          { family: "fundamental", contribution: cFund },
          { family: "technical", contribution: cTech },
          { family: "risk", contribution: cRisk },
        ],
        template_lines: relLines.length ? relLines : [{ text: "Not enough evidence items for template lines.", evidence_ids: [] }],
      };
      return delay<Envelope<ExplainData>>({ meta: sessionMeta(scenario, { modelVersions: ["xgb_dir_21d@1.0.0 (simulated)"] }), data });
    },
  };
}
