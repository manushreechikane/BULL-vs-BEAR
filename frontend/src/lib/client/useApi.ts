"use client";

import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { getApi } from "@/lib/api";
import type { BvbApi, Scenario } from "@/lib/api";
import { BvbApiError, errorMessage, isRetryable } from "@/lib/api/errors";
import type { Envelope, Meta } from "@/lib/api/types";

/* ---------------- scenario context (mock data-state switch) ---------------- */

interface ScenarioCtx {
  scenario: Scenario;
  setScenario: (s: Scenario) => void;
}

const ScenarioContext = createContext<ScenarioCtx>({ scenario: "fresh", setScenario: () => undefined });

export function ScenarioProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenarioState] = useState<Scenario>("fresh");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? window.sessionStorage.getItem("bvb.demoScenario") : null;
    if (saved === "fresh" || saved === "stale" || saved === "partial" || saved === "error") setScenarioState(saved);
  }, []);

  const setScenario = useCallback((s: Scenario) => {
    setScenarioState(s);
    try {
      window.sessionStorage.setItem("bvb.demoScenario", s);
    } catch {
      /* storage unavailable: in-memory state still works */
    }
  }, []);

  return createElement(ScenarioContext.Provider, { value: { scenario, setScenario } }, children);
}

export function useScenario(): ScenarioCtx {
  return useContext(ScenarioContext);
}

/* ---------------- data hook ---------------- */

export type AsyncState<T> =
  | { status: "loading"; data: null; meta: null; error: null }
  | { status: "ok"; data: T; meta: Meta; error: null }
  | { status: "error"; data: null; meta: null; error: BvbApiError };

const LOADING = { status: "loading", data: null, meta: null, error: null } as const;

/**
 * Runs one API call through the BvbApi service. Refetches when `key`, the mock scenario or the
 * retry counter changes. `key = null` keeps the hook idle in "loading".
 */
export function useApi<T>(key: string | null, fetcher: (api: BvbApi) => Promise<Envelope<T>>): AsyncState<T> & { retry: () => void } {
  const { scenario } = useScenario();
  const api = useMemo(() => getApi(scenario), [scenario]);
  const [state, setState] = useState<AsyncState<T>>(LOADING);
  const [attempt, setAttempt] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    if (key == null) {
      setState(LOADING);
      return;
    }
    let active = true;
    setState(LOADING);
    fetcherRef
      .current(api)
      .then((env) => {
        if (active) setState({ status: "ok", data: env.data, meta: env.meta, error: null });
      })
      .catch((err: unknown) => {
        if (!active) return;
        const e =
          err instanceof BvbApiError
            ? err
            : new BvbApiError({ code: "internal_error", message: errorMessage(err), retryable: isRetryable(err) });
        setState({ status: "error", data: null, meta: null, error: e });
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, api, attempt]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  return { ...state, retry };
}

/**
 * Runs a list of named calls and keeps their individual states. Used by the stock page where each
 * panel maps to its own endpoint and must fail or go stale on its own.
 */
export function usePanelApi<T>(key: string | null, fetcher: (api: BvbApi) => Promise<Envelope<T>>): AsyncState<T> & { retry: () => void } {
  return useApi(key, fetcher);
}
