"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getApi } from "@/lib/api";
import type { Meta, SearchResult } from "@/lib/api/types";
import { useScenario } from "@/lib/client/useApi";
import type { Scenario } from "@/lib/api";
import { useWatchlist } from "@/lib/client/storage";
import { fmtDateLong } from "@/lib/client/format";
import { SidebarItem } from "./ui/SidebarItem";

const SCENARIOS: { value: Scenario; label: string }[] = [
  { value: "fresh", label: "Fresh" },
  { value: "stale", label: "Stale data" },
  { value: "partial", label: "Partial data" },
  { value: "error", label: "API error" },
];

function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Bear vs Bull home">
      <svg className="text-[18px] text-default-font" width="1em" height="1em" viewBox="0 0 24 24" aria-hidden="true">
        <path d="m3 15 6-6 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M3 20h18" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className="whitespace-nowrap text-heading-3 font-heading-3 text-default-font">Bear vs Bull</span>
    </Link>
  );
}

function SearchBox() {
  const router = useRouter();
  const { scenario } = useScenario();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setBusy(false);
      return;
    }
    setBusy(true);
    let activeFlag = true;
    const t = setTimeout(() => {
      getApi(scenario)
        .search(q)
        .then((env) => {
          if (!activeFlag) return;
          setResults(env.data.results);
          setActive(0);
          setBusy(false);
        })
        .catch(() => {
          if (!activeFlag) return;
          setResults([]);
          setBusy(false);
        });
    }, 160);
    return () => {
      activeFlag = false;
      clearTimeout(t);
    };
  }, [query, scenario]);

  const go = useCallback(
    (symbol: string) => {
      setOpen(false);
      setQuery("");
      try {
        window.sessionStorage.setItem("bvb.lastSymbol", symbol);
      } catch {
        /* ignore */
      }
      router.push(`/stocks/${symbol}`);
    },
    [router]
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setQuery("");
      setOpen(false);
      inputRef.current?.blur();
    } else if (e.key === "ArrowDown" && results.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length) {
      e.preventDefault();
      setActive((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      go(results[active].symbol);
    }
  };

  return (
    <div className="relative w-72 flex-none mobile:w-full" ref={boxRef}>
      <div className="flex h-8 w-full items-center gap-2 rounded-medium border border-solid border-rule bg-surface px-3 focus-within:border-focus">
        <svg className="text-[14px] text-muted-font" width="1em" height="1em" viewBox="0 0 24 24" aria-hidden="true">
          <ellipse cx="11" cy="11" rx="6.5" ry="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m16 16 5 5" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className="grow min-w-0 bg-transparent text-body font-body text-default-font outline-none placeholder:text-muted-font"
          placeholder="Search NSE ticker or company"
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="bvb-search-results"
          aria-autocomplete="list"
          aria-label="Search ticker or company"
          autoComplete="off"
        />
        <span className="text-caption font-caption text-muted-font rounded-small border border-solid border-rule px-1">/</span>
      </div>
      {open && query.trim() ? (
        <div
          id="bvb-search-results"
          role="listbox"
          className="absolute left-0 top-9 z-40 flex max-h-80 w-full flex-col overflow-auto rounded-medium border border-solid border-rule-strong bg-surface-raised py-1 shadow-lg mobile:w-full"
        >
          {busy && results.length === 0 ? <span className="px-3 py-2 text-caption font-caption text-muted-font">Searching…</span> : null}
          {!busy && results.length === 0 ? (
            <span className="px-3 py-2 text-caption font-caption text-muted-font">
              No match in the simulated Nifty 500 universe. Try TCS, INFY, RELIANCE or HDFCBANK.
            </span>
          ) : null}
          {results.map((r, i) => (
            <button
              key={r.symbol}
              type="button"
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(r.symbol)}
              className={`flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface-hover ${i === active ? "bg-surface-hover" : ""}`}
            >
              <span className="w-24 flex-none text-body-bold font-body-bold text-default-font">{r.symbol}</span>
              <span className="min-w-0 grow shrink basis-0 truncate text-caption font-caption text-subtext-color">{r.name}</span>
              <span className="hidden flex-none text-caption font-caption text-muted-font mobile:hidden sm:inline">{r.sector_id.replace("NIFTY_", "Nifty ")}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function AppShell({
  title,
  subtitle,
  meta,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  meta?: Meta | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const { scenario, setScenario } = useScenario();
  const { symbols } = useWatchlist();
  const [menuOpen, setMenuOpen] = useState(false);
  const [lastSymbol, setLastSymbol] = useState("TCS");

  useEffect(() => {
    try {
      const s = window.sessionStorage.getItem("bvb.lastSymbol");
      if (s) setLastSymbol(s);
    } catch {
      /* ignore */
    }
  }, [pathname]);

  const stockHref = useMemo(() => `/stocks/${lastSymbol || "TCS"}`, [lastSymbol]);
  const selected = pathname === "/" ? "overview" : pathname.startsWith("/watchlist") ? "watchlist" : "stock";
  const asOfLine = meta ? `${fmtDateLong(meta.as_of)} close` : null;

  const nav = (
    <div className="flex w-full flex-col items-start gap-0.5 px-2">
      <span className="px-3 pb-1 pt-2 text-caption font-caption text-muted-font">Navigate</span>
      <SidebarItem label="Overview" href="/" selected={selected === "overview"} onClick={() => setMenuOpen(false)} />
      <SidebarItem label="Stock Intelligence" href={stockHref} selected={selected === "stock"} onClick={() => setMenuOpen(false)} />
      <SidebarItem label="Watchlist" href="/watchlist" meta={String(symbols.length)} selected={selected === "watchlist"} onClick={() => setMenuOpen(false)} />
    </div>
  );

  return (
    <div className="flex min-h-screen w-full items-start bg-page-background mobile:min-h-0 mobile:flex-col">
      {/* Sidebar — primary nav: Overview, Stock Intelligence, Watchlist (D-22) */}
      <aside className="flex w-56 flex-none flex-col items-start self-stretch border-r border-solid border-rule bg-page-background mobile:hidden">
        <div className="flex w-full items-center gap-2 px-5 py-5">
          <Wordmark />
        </div>
        {nav}
        <div className="mt-auto flex w-full flex-col gap-1 px-5 py-5">
          <span className="text-caption font-caption text-muted-font">Prototype · simulated data</span>
          <span className="text-caption font-caption text-muted-font">No live market feed is connected.</span>
        </div>
      </aside>

      <main className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch mobile:min-h-screen mobile:flex-none mobile:basis-auto">
        {/* Top bar */}
        <header className="flex min-h-14 w-full flex-none items-center gap-4 border-b border-solid border-rule px-6 py-2 mobile:flex-wrap mobile:gap-2 mobile:px-4 mobile:py-3">
          <div className="flex min-w-0 grow shrink-0 basis-0 flex-wrap items-baseline gap-x-3 gap-y-0.5 mobile:basis-auto mobile:w-full">
            <span className="text-heading-2 font-heading-2 text-default-font">{title}</span>
            {subtitle ? <span className="text-caption font-caption text-muted-font">{subtitle}</span> : null}
            {asOfLine ? <span className="text-caption font-caption text-muted-font">{asOfLine}</span> : null}
          </div>

          <button
            type="button"
            className="hidden h-8 flex-none items-center gap-2 rounded-medium border border-solid border-rule px-3 text-body font-body text-default-font mobile:flex"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Toggle navigation"
          >
            Menu
          </button>

          <div className="mobile:hidden">
            <SearchBox />
          </div>

          <label className="flex flex-none items-center gap-1.5 rounded-small border border-solid border-rule px-2 py-1 mobile:flex-1">
            <span className="text-caption font-caption text-muted-font">Demo state</span>
            <select
              value={scenario}
              onChange={(e) => setScenario(e.target.value as Scenario)}
              className="bg-transparent text-caption font-caption text-default-font outline-none"
              aria-label="Demo data state (mock scenarios)"
            >
              {SCENARIOS.map((s) => (
                <option key={s.value} value={s.value} className="bg-surface text-default-font">
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-none items-center gap-2 rounded-small border border-solid border-rule-strong px-2 py-1 mobile:hidden">
            <span className="text-caption font-caption text-subtext-color">Simulated data, not live</span>
          </div>
        </header>

        {menuOpen ? (
          <div className="hidden w-full border-b border-solid border-rule bg-surface px-2 py-2 mobile:block">
            <div className="mb-2 flex items-center gap-2 px-2">
              <Wordmark />
              <span className="ml-auto rounded-small border border-solid border-rule-strong px-2 py-0.5 text-caption font-caption text-subtext-color">Simulated data, not live</span>
            </div>
            <div className="pb-2">
              <SearchBox />
            </div>
            {nav}
          </div>
        ) : null}

        <div className="flex w-full flex-col items-start gap-4 px-6 py-5 mobile:px-3 mobile:py-3">
          {children}
          <footer className="flex w-full items-start gap-4 border-t border-solid border-rule pt-3 mobile:flex-col mobile:gap-1">
            <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font mobile:basis-auto">
              Simulated data for prototype review. Educational research tool, not investment advice. Not registered with SEBI. Evidence is shown as provisional counts; no numeric score is computed. Forecast values, where shown, are simulated examples: no model is trained or validated.
            </span>
            <span className="text-caption font-caption text-muted-font">Data: simulated NSE bhavcopy, end of day · Regime rule v1 · API contract v1.2</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
