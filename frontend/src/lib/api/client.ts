import type {
  BenchmarkPricesData,
  BullBearData,
  DevelopmentsData,
  Envelope,
  ExplainData,
  ForecastData,
  FundamentalsData,
  MarketEvidenceData,
  MarketOverviewData,
  RiskData,
  SearchData,
  SectorDetailData,
  SectorsData,
  StockEvidenceData,
  StockPricesData,
  SummaryData,
  TechnicalData,
} from "./types";

/**
 * Data-state scenario used by the mock API to exercise the contract states in the UI.
 * `http` ignores it — a real backend reports its own data_status.
 */
export type Scenario = "fresh" | "stale" | "partial" | "error";

/**
 * Service interface for all data the screens need. Field names follow the API contract v1.2.
 * Mock and HTTP implementations both satisfy this interface, so the UI never imports mock data
 * directly.
 */
export interface BvbApi {
  getMarketOverview(horizon: 1 | 5 | 21): Promise<Envelope<MarketOverviewData>>;
  getBenchmarkPrices(range: string): Promise<Envelope<BenchmarkPricesData>>;
  getSectors(period: string): Promise<Envelope<SectorsData>>;
  getSector(sectorId: string): Promise<Envelope<SectorDetailData>>;
  getDevelopments(): Promise<Envelope<DevelopmentsData>>;
  getMarketEvidence(horizon: 1 | 5 | 21): Promise<Envelope<MarketEvidenceData>>;

  search(query: string): Promise<Envelope<SearchData>>;

  getSummary(symbol: string): Promise<Envelope<SummaryData>>;
  getStockPrices(symbol: string, range: string): Promise<Envelope<StockPricesData>>;
  getTechnical(symbol: string): Promise<Envelope<TechnicalData>>;
  getFundamentals(symbol: string): Promise<Envelope<FundamentalsData>>;
  getStockEvidence(symbol: string): Promise<Envelope<StockEvidenceData>>;
  getBullBear(symbol: string): Promise<Envelope<BullBearData>>;
  getForecast(symbol: string): Promise<Envelope<ForecastData>>;
  getRisk(symbol: string): Promise<Envelope<RiskData>>;
  getExplain(symbol: string): Promise<Envelope<ExplainData>>;
}
