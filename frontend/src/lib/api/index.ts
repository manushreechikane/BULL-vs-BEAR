import { createHttpApi } from "./http";
import { createMockApi } from "./mock";
import type { BvbApi, Scenario } from "./client";

export type { BvbApi, Scenario };

/**
 * Data-source switch. The UI only ever talks to this interface.
 * Default: simulated mock data (`NEXT_PUBLIC_DATA_SOURCE` unset or "mock").
 * Set `NEXT_PUBLIC_DATA_SOURCE=http` and `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`
 * to use the real backend.
 */
export function dataSourceLabel(): "simulated" | "http" {
  return process.env.NEXT_PUBLIC_DATA_SOURCE === "http" ? "http" : "simulated";
}

const httpInstance = (() => {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";
  return dataSourceLabel() === "http" ? createHttpApi(base) : null;
})();

export function getApi(scenario: Scenario): BvbApi {
  if (httpInstance) return httpInstance;
  return createMockApi(scenario);
}
