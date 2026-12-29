"use client";

import { useCallback, useEffect, useState } from "react";

export const WATCHLIST_KEY = "bvb.watchlist.v1";
export const PREFS_KEY = "bvb.prefs.v1";
export const DEFAULT_WATCHLIST = ["TCS", "RELIANCE", "HDFCBANK", "INFY", "ITC", "SUNPHARMA"];

export interface Prefs {
  marketHorizon: "1D" | "5D" | "1M";
  chartRange: "1M" | "3M" | "6M" | "1Y" | "5Y";
  overlays: { sma50: boolean; sma200: boolean; bollinger: boolean; volume: boolean };
}

export const DEFAULT_PREFS: Prefs = {
  marketHorizon: "5D",
  chartRange: "1Y",
  overlays: { sma50: true, sma200: true, bollinger: false, volume: true },
};

/** In-memory fallback used when localStorage is unavailable (private mode). */
const mem = new Map<string, string>();
const SYNC_EVENT = "bvb:storage";

function storageAvailable(): boolean {
  try {
    const k = "__bvb_test__";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

function readRaw(key: string): string | null {
  if (typeof window === "undefined") return null;
  if (storageAvailable()) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      /* fall through */
    }
  }
  return mem.get(key) ?? null;
}

function writeRaw(key: string, value: string): void {
  if (typeof window === "undefined") return;
  if (storageAvailable()) {
    try {
      window.localStorage.setItem(key, value);
      window.dispatchEvent(new CustomEvent(SYNC_EVENT));
      return;
    } catch {
      /* fall through */
    }
  }
  mem.set(key, value);
  window.dispatchEvent(new CustomEvent(SYNC_EVENT));
}

function parseWatchlist(raw: string | null): string[] {
  if (raw == null) return DEFAULT_WATCHLIST;
  try {
    const v: unknown = JSON.parse(raw);
    if (Array.isArray(v)) return v.filter((x): x is string => typeof x === "string").map((s) => s.toUpperCase());
  } catch {
    /* ignore corrupt value */
  }
  return DEFAULT_WATCHLIST;
}

function parsePrefs(raw: string | null): Prefs {
  if (raw == null) return DEFAULT_PREFS;
  try {
    const v = JSON.parse(raw) as Partial<Prefs>;
    return {
      marketHorizon: v.marketHorizon === "1D" || v.marketHorizon === "1M" ? v.marketHorizon : "5D",
      chartRange: v.chartRange === "1M" || v.chartRange === "3M" || v.chartRange === "6M" || v.chartRange === "5Y" ? v.chartRange : "1Y",
      overlays: { ...DEFAULT_PREFS.overlays, ...(v.overlays ?? {}) },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function useWatchlist() {
  const [symbols, setSymbols] = useState<string[]>(DEFAULT_WATCHLIST);
  const [storageNote, setStorageNote] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setSymbols(parseWatchlist(readRaw(WATCHLIST_KEY)));
  }, []);

  useEffect(() => {
    refresh();
    if (!storageAvailable()) setStorageNote("Browser storage is unavailable. The watchlist is kept for this tab only.");
    const onStorage = () => refresh();
    window.addEventListener(SYNC_EVENT, onStorage);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onStorage);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);

  const save = useCallback((next: string[]) => {
    writeRaw(WATCHLIST_KEY, JSON.stringify(next));
    setSymbols(next);
  }, []);

  const add = useCallback((sym: string) => save(Array.from(new Set([...symbols, sym.toUpperCase()]))), [save, symbols]);
  const remove = useCallback((sym: string) => save(symbols.filter((s) => s !== sym.toUpperCase())), [save, symbols]);
  const has = useCallback((sym: string) => symbols.includes(sym.toUpperCase()), [symbols]);

  return { symbols, add, remove, has, storageNote, setAll: save };
}

export function usePrefs() {
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);

  useEffect(() => {
    const refresh = () => setPrefsState(parsePrefs(readRaw(PREFS_KEY)));
    refresh();
    window.addEventListener(SYNC_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SYNC_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const setPrefs = useCallback((patch: { marketHorizon?: Prefs["marketHorizon"]; chartRange?: Prefs["chartRange"]; overlays?: Partial<Prefs["overlays"]> }) => {
    setPrefsState((prev) => {
      const next: Prefs = {
        marketHorizon: patch.marketHorizon ?? prev.marketHorizon,
        chartRange: patch.chartRange ?? prev.chartRange,
        overlays: { ...prev.overlays, ...(patch.overlays ?? {}) },
      };
      writeRaw(PREFS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { prefs, setPrefs };
}
