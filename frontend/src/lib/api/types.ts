/**
 * API contract types — subset of docs/architecture/04-api-contract.md v1.2 used by the UI.
 * Field names follow the contract exactly so the mock layer and the real backend can be swapped.
 */

export type Direction = "pro" | "con" | "neutral";
export type Family = "technical" | "fundamental" | "risk" | "market" | "news";
export type DataStatus = "fresh" | "stale" | "partial";
export type FreshnessBasis = "session" | "disclosure";
export type AbsenceReason =
  | "insufficient_history"
  | "model_not_accepted"
  | "not_in_prototype"
  | "not_in_pilot"
  | "data_missing"
  | "stale_data"
  | "source_not_available"
  | "not_validated"
  | "not_applicable_for_sector";

export type StaleReason =
  | "ingestion_pending"
  | "ingestion_failed"
  | "validation_failed"
  | "source_unavailable"
  | "calendar_unavailable"
  | "disclosure_missing";

export interface SourceRef {
  name: string;
  url?: string;
  source_date?: string;
  fetched_at?: string;
}

export interface DisclosureFreshness {
  latest_announcement_loaded: string | null;
  latest_period_loaded: string | null;
  last_refreshed_at: string | null;
  expected_refresh_by: string | null;
  unloaded_filings: number;
}

export interface Meta {
  as_of: string;
  generated_at: string;
  freshness_basis: FreshnessBasis;
  expected_session: string | null;
  loaded_session: string | null;
  data_status: DataStatus;
  stale_reason: StaleReason | null;
  sessions_missing: number;
  disclosure?: DisclosureFreshness;
  sources: SourceRef[];
  model_versions: string[];
  disclaimer: string;
}

export interface Envelope<T> {
  meta: Meta;
  data: T;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  detail?: Record<string, unknown>;
  retryable: boolean;
  status?: number;
}

/* ---------- evidence ---------- */

export interface EvidenceSource {
  name: string;
  url?: string;
  source_date: string;
  fetched_at: string;
  transformation: string;
}

export interface EvidenceItem {
  evidence_id: string;
  family: Family;
  factor_tag: string;
  direction: Direction;
  title: string;
  detail: string;
  value: number | null;
  unit: string | null;
  as_of: string;
  computed_at: string;
  source: EvidenceSource;
  expandable: {
    provenance_note: string;
    change_30d: number | null;
    change_30d_reason: AbsenceReason | null;
  };
}

export interface EvidenceCount {
  family: Family;
  pro_count: number;
  con_count: number;
  neutral_count: number;
  latest_as_of?: string;
}

/* ---------- market ---------- */

export interface MarketOverviewData {
  horizon_sessions: number;
  benchmark: {
    index_id: string;
    name: string;
    level: number;
    as_of: string;
    change_1d_pct: number;
    change_5d_pct: number;
    change_21d_pct: number;
    change_1d_points?: number;
  };
  regime: {
    as_of: string;
    label: string;
    method: string;
    rule_version: string;
    components: {
      trend: { state: string; benchmark_above_200dma_days: number | null; reason?: AbsenceReason };
      volatility: { realised_vol_20d_pct: number | null; percentile_3y: number | null; reason?: AbsenceReason };
      breadth: { pct_above_50dma: number | null; reason?: AbsenceReason };
    };
    probabilities: { risk_on: number; choppy: number; risk_off: number } | null;
    probabilities_reason: AbsenceReason | null;
  };
  regime_history: { trade_date: string; label: string; probability: number | null; probability_reason?: AbsenceReason | null }[];
  breadth: {
    universe_size: number;
    advancers: number;
    decliners: number;
    unchanged: number;
    pct_above_50dma: number | null;
    pct_above_200dma: number | null;
    pct_above_50dma_reason?: AbsenceReason | null;
    pct_above_200dma_reason?: AbsenceReason | null;
  };
  indices: {
    index_id: string;
    name: string;
    venue?: string;
    level: number;
    change_1d_pct: number;
    change_5d_pct: number;
    change_21d_pct: number;
    spark?: number[];
  }[];
  india_vix: { value: number | null; reason: AbsenceReason | null };
  evidence_summary: EvidenceCount[];
  developments: { status: string; reason: AbsenceReason; items: unknown[]; note?: string };
}

export interface BenchmarkPoint {
  trade_date: string;
  close: number;
  sma50: number | null;
  sma200: number | null;
  regime_label: string;
}

export interface BenchmarkPricesData {
  index_id: string;
  range: string;
  series: BenchmarkPoint[];
  regime_history: { trade_date: string; label: string }[];
}

export interface SectorSummary {
  sector_id: string;
  name: string;
  index_symbol: string;
  change_pct: number | null;
  change_pct_reason?: AbsenceReason | null;
  constituents_count: number;
  advancers: number | null;
  decliners: number | null;
  weight_pct: number | null;
  weight_reason: AbsenceReason | null;
}

export interface SectorsData {
  period: string;
  as_of: string;
  sectors: SectorSummary[];
}

export interface SectorDetailData {
  sector_id: string;
  name: string;
  index_symbol: string;
  as_of: string;
  index: { level: number; change_1d_pct: number; change_5d_pct: number; change_21d_pct: number };
  breadth: { constituents_count: number; advancers: number; decliners: number; unchanged: number };
  top_contributors: { symbol: string; name: string; change_1d_pct: number; weight_pct: null; weight_reason: AbsenceReason }[];
  top_detractors: { symbol: string; name: string; change_1d_pct: number; weight_pct: null; weight_reason: AbsenceReason }[];
  evidence_summary: EvidenceCount[];
  constituents: { symbol: string; name: string; close: number; change_1d_pct: number; pro_count: number; con_count: number; neutral_count: number }[];
}

export interface DevelopmentsData {
  status: string;
  reason: AbsenceReason;
  items: unknown[];
  note?: string;
}

export interface MarketEvidenceData {
  horizon_sessions: number;
  as_of: string;
  counts: EvidenceCount[];
  items: EvidenceItem[];
}

/* ---------- stock ---------- */

export interface SearchResult {
  symbol: string;
  name: string;
  isin: string;
  sector_id: string;
}

export interface SearchData {
  query: string;
  results: SearchResult[];
}

export interface SummaryData {
  symbol: string;
  isin: string;
  name: string;
  sector: { sector_id: string; name: string } | null;
  sector_reason?: AbsenceReason | null;
  as_of: string;
  price: {
    close: number | null;
    change_1d_pct: number | null;
    change_5d_pct: number | null;
    change_21d_pct: number | null;
    volume: number | null;
    delivery_pct: number | null;
    delivery_pct_reason: AbsenceReason | null;
    trade_status: "traded" | "no_trade";
    last_traded_session: string | null;
    price_reason: AbsenceReason | null;
    adjusted_basis: string;
  };
  evidence_summary: EvidenceCount[];
  facts?: { pe?: number | null; market_cap_cr?: number | null; dividend_yield_pct?: number | null };
  risk_conflict: { active: boolean; reasons: string[] };
}

export interface PricePoint {
  trade_date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  sma50: number | null;
  sma200: number | null;
  bb_upper: number | null;
  bb_lower: number | null;
}

export interface PriceEvent {
  trade_date: string;
  event_type: string;
  title: string;
  source_url?: string;
}

export interface StockPricesData {
  symbol: string;
  range: string;
  adjusted_basis: string;
  series: PricePoint[];
  events: PriceEvent[];
}

export interface TechnicalValue {
  key: string;
  label?: string;
  value: number | null;
  value_reason?: AbsenceReason | null;
  unit: string;
  window?: number;
  as_of?: string;
  source?: string;
  benchmark?: string;
  note?: string;
}

export interface TechnicalData {
  symbol: string;
  as_of: string;
  families: {
    trend: TechnicalValue[];
    momentum: TechnicalValue[];
    volatility: TechnicalValue[];
    volume: TechnicalValue[];
    position: TechnicalValue[];
    relative: TechnicalValue[];
  };
  levels: {
    support: { price: number; confirmed_on: string; method: string }[];
    resistance: { price: number; confirmed_on: string; method: string }[];
  } | null;
  levels_reason?: AbsenceReason | null;
}

export interface FundamentalRatio {
  key: string;
  label: string;
  value: number | null;
  value_reason?: AbsenceReason | null;
  unit: "ratio" | "pct" | "x" | "INR";
  higher_is_better?: boolean;
  period_end: string;
  period_type: string;
  announced_at: string;
  source: { name: string; url?: string; fetched_at?: string };
  sector_percentile: number | null;
  sector_peer_count: number | null;
  own_history_percentile: number | null;
  percentile_reason?: AbsenceReason | null;
}

export interface FundamentalsData {
  symbol: string;
  status: "ok" | "not_in_pilot" | "unavailable";
  reason: AbsenceReason | null;
  basis: string | null;
  ratios: FundamentalRatio[];
  facts: { line_item: string; value: number; unit: string; period_start?: string; period_end: string; period_type: string; announced_at: string; version: number }[];
  f_score: { value: number; max: number; signals: { key: string; met: boolean }[] } | null;
  f_score_reason?: AbsenceReason | null;
  snapshot_note?: string;
}

export interface StockEvidenceData {
  symbol: string;
  as_of: string;
  counts: EvidenceCount[];
  items: EvidenceItem[];
}

export interface BullBearFamily {
  family: Family;
  pro_count: number;
  con_count: number;
  neutral_count: number;
  items: { evidence_id: string; direction: Direction; title: string }[];
}

export interface BullBearData {
  symbol: string;
  as_of: string;
  label: "provisional";
  method_note: string;
  score: null;
  score_reason: AbsenceReason;
  families: BullBearFamily[];
  invalidation: { condition: string; text: string; evidence_ids: string[] }[];
  news_family: { status: string; reason: AbsenceReason };
}

export interface ForecastHorizon {
  horizon_days: number;
  status: "ok" | "unavailable";
  reason: AbsenceReason | null;
  probability?: {
    p_positive_after_cost: number;
    target: string;
    calibrated: boolean;
    calibration_method: string;
    base_rate_train: number;
    model_id: string;
    model_acceptance: string;
    as_of: string;
  };
  interval?: {
    low_pct: number;
    high_pct: number;
    coverage: number;
    method: string;
    calibration_n: number;
    basis: string;
  } | null;
  interval_reason?: AbsenceReason | null;
  uncertainty?: {
    band_width_pct: number;
    label_rule: string;
    label: "narrow" | "typical" | "wide";
    note: string;
  } | null;
  uncertainty_reason?: AbsenceReason | null;
  historical_reliability?: {
    slice_id: string;
    regime: string;
    n_predictions: number;
    period_start: string;
    period_end: string;
    base_rate: number;
    hit_rate: number;
    brier: number;
    reliability_curve_ref: string;
  } | null;
  reliability_reason?: AbsenceReason | null;
}

export interface ForecastData {
  symbol: string;
  as_of: string;
  cost_threshold_pct: number;
  cost_threshold_note: string;
  forecasts: ForecastHorizon[];
}

export interface RiskData {
  symbol: string;
  as_of: string;
  volatility_annualised_pct: number | null;
  vol_20d_annualised_pct: number | null;
  max_drawdown: { pct: number; peak_date: string; trough_date: string; window_years: number } | null;
  var: { level: number; horizon_days: number; method: string; lookback_days: number; value_pct: number | null } | null;
  cvar: { level: number; horizon_days: number; method: string; lookback_days: number; value_pct: number | null } | null;
  sharpe: { window_years: number; value: number | null; risk_free_note: string } | null;
  sharpe_reason?: AbsenceReason | null;
  sortino: { window_years: number; value: number | null } | null;
  beta: { benchmark: string; window_years: number; value: number | null } | null;
  conflict_flag: { active: boolean; reasons: string[] };
  next_event: null;
  next_event_reason: AbsenceReason;
  drawdown_series?: { trade_date: string; pct: number }[];
  stale_fields?: string[];
}

export interface ExplainData {
  symbol: string;
  as_of: string;
  status: "ok" | "unavailable";
  reason: AbsenceReason | null;
  model_id: string | null;
  method: string | null;
  baseline_note: string;
  top_features: { key: string; label: string; family: Family; value: number; contribution: number }[];
  family_contributions: { family: Family; contribution: number }[];
  template_lines: { text: string; evidence_ids: string[] }[];
}
