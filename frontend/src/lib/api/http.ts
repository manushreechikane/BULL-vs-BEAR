import type { BvbApi } from "./client";
import { BvbApiError } from "./errors";
import type { ApiErrorDetail, Envelope } from "./types";

/**
 * Real-backend client (API contract v1.2). Not used while the prototype runs on simulated data.
 * Set NEXT_PUBLIC_DATA_SOURCE=http and NEXT_PUBLIC_API_BASE_URL to switch the UI to a running backend.
 */
export function createHttpApi(baseUrl: string): BvbApi {
  const root = baseUrl.replace(/\/$/, "");

  async function get<T>(path: string): Promise<Envelope<T>> {
    let res: Response;
    try {
      res = await fetch(`${root}${path}`, { headers: { Accept: "application/json" } });
    } catch {
      const detail: ApiErrorDetail = { code: "network_error", message: "Cannot reach the API server.", retryable: true };
      throw new BvbApiError(detail);
    }
    if (!res.ok) {
      let detail: ApiErrorDetail = { code: "internal_error", message: `Request failed with HTTP ${res.status}.`, retryable: res.status >= 500, status: res.status };
      try {
        const body = (await res.json()) as { error?: Partial<ApiErrorDetail> };
        if (body.error) {
          detail = {
            code: body.error.code ?? detail.code,
            message: body.error.message ?? detail.message,
            detail: body.error.detail,
            retryable: body.error.retryable ?? detail.retryable,
            status: res.status,
          };
        }
      } catch {
        /* keep default detail */
      }
      throw new BvbApiError(detail);
    }
    return (await res.json()) as Envelope<T>;
  }

  const sym = (s: string) => encodeURIComponent(s.toUpperCase());
  const q = (params: Record<string, string>) => `?${new URLSearchParams(params).toString()}`;

  return {
    getMarketOverview: (horizon) => get(`/v1/market/overview${q({ horizon: String(horizon) })}`),
    getBenchmarkPrices: (range) => get(`/v1/market/benchmark/prices${q({ index: "NIFTY500", range })}`),
    getSectors: (period) => get(`/v1/market/sectors${q({ period })}`),
    getSector: (sectorId) => get(`/v1/market/sectors/${encodeURIComponent(sectorId)}`),
    getDevelopments: () => get(`/v1/market/developments`),
    getMarketEvidence: (horizon) => get(`/v1/market/evidence${q({ horizon: String(horizon) })}`),
    search: (query) => get(`/v1/search${q({ q: query })}`),
    getSummary: (symbol) => get(`/v1/stocks/${sym(symbol)}/summary`),
    getStockPrices: (symbol, range) => get(`/v1/stocks/${sym(symbol)}/prices${q({ range })}`),
    getTechnical: (symbol) => get(`/v1/stocks/${sym(symbol)}/technical`),
    getFundamentals: (symbol) => get(`/v1/stocks/${sym(symbol)}/fundamentals`),
    getStockEvidence: (symbol) => get(`/v1/stocks/${sym(symbol)}/evidence`),
    getBullBear: (symbol) => get(`/v1/stocks/${sym(symbol)}/bull-bear`),
    getForecast: (symbol) => get(`/v1/stocks/${sym(symbol)}/forecast?horizons=5,21,63`),
    getRisk: (symbol) => get(`/v1/stocks/${sym(symbol)}/risk`),
    getExplain: (symbol) => get(`/v1/stocks/${sym(symbol)}/explain`),
  };
}
