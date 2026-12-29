"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { LineChart, type LineSeries } from "@/components/charts/LineChart";
import { Sparkline } from "@/components/charts/Sparkline";
import { CountBar } from "@/components/ui/CountBar";
import { AbsentValue, PanelError, PanelSkeleton, PartialNote, StaleBanner, UnavailableBox } from "@/components/ui/PanelStates";
import { PanelHeader } from "@/components/ui/PanelHeader";
import { Segmented } from "@/components/ui/Segmented";
import { SignalBadge } from "@/components/ui/SignalBadge";
import type { EvidenceCount, ForecastHorizon, PricePoint, TechnicalData, TechnicalValue } from "@/lib/api/types";
import { useApi } from "@/lib/client/useApi";
import { usePrefs, useWatchlist } from "@/lib/client/storage";
import { familyLabel, fmtCompact, fmtDateShort, fmtINR, fmtPct, fmtPrice, fmtSession, fmtSignedPlain, reasonText } from "@/lib/client/format";
import { StockEvidenceRow } from "./StockEvidenceRow";

const RANGES: ("1M" | "3M" | "6M" | "1Y" | "5Y")[] = ["1M", "3M", "6M", "1Y", "5Y"];

function sumCounts(counts: EvidenceCount[]) {
  return counts.reduce(
    (acc, c) => ({ pro: acc.pro + c.pro_count, neutral: acc.neutral + c.neutral_count, con: acc.con + c.con_count }),
    { pro: 0, neutral: 0, con: 0 }
  );
}

function techValue(v: TechnicalValue): string {
  if (v.value == null) return "—";
  switch (v.key) {
    case "sma_50":
    case "sma_200":
    case "atr_14":
    case "52w_low":
      return fmtINR(v.value);
    case "rsi_14":
      return v.value.toFixed(1);
    case "return_21d_pct":
    case "realised_vol_20d_pct":
      return `${v.value.toFixed(1)}%`;
    case "volume_ratio_20":
      return `${v.value.toFixed(2)}×`;
    case "dist_52w_high_pct":
    case "excess_return_21d_pct":
      return fmtPct(v.value);
    default:
      return v.value.toFixed(2);
  }
}

function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${s}`;
}

function ratioDisplay(key: string, unit: string, value: number | null): string {
  if (value == null) return "—";
  if (unit === "pct") return `${value.toFixed(1)}%`;
  if (key === "cfo_pat" || key === "net_debt_ebitda") return value.toFixed(2);
  if (key === "pe") return value.toFixed(1);
  return value.toFixed(1);
}

function horizonName(days: number): { name: string; sessions: string } {
  if (days === 5) return { name: "1 week", sessions: "5 sessions" };
  if (days === 21) return { name: "1 month", sessions: "21 sessions" };
  if (days === 63) return { name: "3 months", sessions: "63 sessions" };
  return { name: `${days} sessions`, sessions: `${days} sessions` };
}

export default function StockPage({ symbol }: { symbol: string }) {
  const sym = symbol.toUpperCase();
  const { prefs, setPrefs } = usePrefs();
  const { add, remove, has } = useWatchlist();
  const range = prefs.chartRange;
  const overlays = prefs.overlays;

  const [openEvidence, setOpenEvidence] = useState<string | null>(null);
  const [showAllBull, setShowAllBull] = useState(false);
  const [showAllBear, setShowAllBear] = useState(false);
  const [highlightFamily, setHighlightFamily] = useState<string | null>(null);
  const [explainFamily, setExplainFamily] = useState<string | null>(null);
  const listsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.sessionStorage.setItem("bvb.lastSymbol", sym);
    } catch {
      /* ignore */
    }
  }, [sym]);

  const summary = useApi(`summary:${sym}`, (api) => api.getSummary(sym));
  const prices = useApi(`prices:${sym}:${range}`, (api) => api.getStockPrices(sym, range.toLowerCase()));
  const technical = useApi(`technical:${sym}`, (api) => api.getTechnical(sym));
  const fundamentals = useApi(`fundamentals:${sym}`, (api) => api.getFundamentals(sym));
  const evidence = useApi(`evidence:${sym}`, (api) => api.getStockEvidence(sym));
  const bullbear = useApi(`bullbear:${sym}`, (api) => api.getBullBear(sym));
  const forecast = useApi(`forecast:${sym}`, (api) => api.getForecast(sym));
  const risk = useApi(`risk:${sym}`, (api) => api.getRisk(sym));
  const explain = useApi(`explain:${sym}`, (api) => api.getExplain(sym));

  const notFound = summary.status === "error" && summary.error.detail.code === "symbol_not_found";

  const sm = summary.status === "ok" ? summary.data : null;
  const sectorName = sm?.sector?.name ?? "";
  const meta = summary.status === "ok" ? summary.meta : null;

  const techVal = useMemo(() => {
    if (technical.status !== "ok") return () => undefined as TechnicalValue | undefined;
    const fams = technical.data.families;
    const all = [...fams.trend, ...fams.momentum, ...fams.volatility, ...fams.volume, ...fams.position, ...fams.relative];
    return (key: string) => all.find((v) => v.key === key);
  }, [technical]);

  const pe = useMemo(() => {
    if (fundamentals.status !== "ok") return null;
    const r = fundamentals.data.ratios.find((x) => x.key === "pe");
    return r?.value ?? null;
  }, [fundamentals]);

  const evidenceItems = useMemo(() => {
    if (evidence.status !== "ok") return [];
    const ordered = [...evidence.data.items];
    ordered.sort((a, b) => (a.direction === b.direction ? 0 : a.direction === "pro" ? -1 : b.direction === "pro" ? 1 : 0));
    return ordered;
  }, [evidence]);

  const evidenceIdToNumber = useMemo(() => {
    const map = new Map<string, string>();
    evidenceItems.forEach((a, i) => map.set(a.evidence_id, `E${i + 1}`));
    return map;
  }, [evidenceItems]);

  const bullItems = evidenceItems.filter((i) => i.direction === "pro");
  const bearItems = evidenceItems.filter((i) => i.direction === "con");
  const neutralCount = evidenceItems.filter((i) => i.direction === "neutral").length;
  const visibleBull = showAllBull ? bullItems : bullItems.slice(0, 4);
  const visibleBear = showAllBear ? bearItems : bearItems.slice(0, 4);

  const focusFamily = (family: string) => {
    setHighlightFamily((prev) => (prev === family ? null : family));
    setTimeout(() => listsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  };

  const title = sm?.name ?? sym;
  const subtitle = `NSE: ${sym}${sectorName ? ` · ${sectorName.replace("Nifty ", "")}` : ""} · simulated data`;

  return (
    <AppShell title={title} subtitle={subtitle} meta={meta}>
      {notFound ? (
        <div className="flex w-full flex-col items-start gap-3 rounded-medium bg-surface px-6 py-8">
          <SignalBadge text="Not found" signal="neutral" />
          <span className="text-heading-2 font-heading-2 text-default-font">Symbol {sym} is not in the simulated Nifty 500 universe.</span>
          <span className="text-body font-body text-subtext-color">
            Search for another ticker in the top bar, or open the designed example for TCS.
          </span>
          <Link href="/stocks/TCS" className="rounded-medium border border-solid border-rule-strong px-3 py-1.5 text-body font-body text-default-font hover:bg-surface-hover">
            Open Stock Intelligence — TCS
          </Link>
        </div>
      ) : (
        <>
          {/* Stock overview strip */}
          <section className="flex w-full items-center gap-8 rounded-medium bg-surface px-6 py-4 mobile:flex-col mobile:items-start mobile:gap-4 mobile:px-4">
            {summary.status === "loading" ? <PanelSkeleton lines={3} className="px-0" /> : null}
            {summary.status === "error" ? <PanelError error={summary.error} onRetry={summary.retry} className="px-0" /> : null}
            {summary.status === "ok" && sm ? (
              <>
                <div className="flex flex-none flex-col items-start gap-1.5">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-figure-large font-figure-large text-default-font">
                      {sm.price.close != null ? fmtINR(sm.price.close) : <AbsentValue reason={sm.price.price_reason ?? "data_missing"} />}
                    </span>
                    {sm.price.change_1d_pct != null && sm.price.close != null ? (
                      <span className={`text-figure font-figure ${sm.price.change_1d_pct >= 0 ? "text-bull-300" : "text-bear-300"}`}>
                        {fmtSignedPlain((sm.price.close * sm.price.change_1d_pct) / (100 + sm.price.change_1d_pct), 2)} ({fmtPct(sm.price.change_1d_pct)})
                      </span>
                    ) : null}
                    {sm.price.trade_status === "no_trade" ? (
                      <SignalBadge text={`No trade · last traded ${sm.price.last_traded_session ? fmtSession(sm.price.last_traded_session) : "—"}`} signal="neutral" />
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-caption font-caption text-muted-font">Evidence:</span>
                    <span className="text-figure font-figure text-bull-300">{sumCounts(sm.evidence_summary).pro} for</span>
                    <span className="text-figure font-figure text-bear-300">{sumCounts(sm.evidence_summary).con} against</span>
                    <span className="text-figure font-figure text-subtext-color">{sumCounts(sm.evidence_summary).neutral} neutral</span>
                  </div>
                  <CountBar pro={sumCounts(sm.evidence_summary).pro} neutral={sumCounts(sm.evidence_summary).neutral} con={sumCounts(sm.evidence_summary).con} className="h-1.5 w-44 flex-none gap-px" />
                  {sm.price.trade_status === "no_trade" ? (
                    <span className="text-caption font-caption text-muted-font">
                      No trade on the latest session. Prices are from the last traded session; the market data is current, so this is not stale.
                    </span>
                  ) : null}
                </div>

                <div className="flex min-w-0 grow shrink basis-0 flex-wrap items-start gap-x-6 gap-y-3 border-l border-solid border-rule pl-6 mobile:basis-auto mobile:border-l-0 mobile:pl-0">
                  <HeaderStat
                    label="To 52-week high"
                    value={techVal("dist_52w_high_pct")?.value != null ? fmtPct(techVal("dist_52w_high_pct")!.value) : undefined}
                    reason={techVal("dist_52w_high_pct")?.value_reason ?? "data_missing"}
                  />
                  <HeaderStat
                    label="Delivery"
                    value={sm.price.delivery_pct != null ? `${Math.round(sm.price.delivery_pct * 100)}%` : undefined}
                    reason={sm.price.delivery_pct_reason ?? "data_missing"}
                  />
                  <HeaderStat label="P/E" value={pe != null ? pe.toFixed(1) : undefined} reason={fundamentals.status === "ok" && fundamentals.data.status === "not_in_pilot" ? "not_in_pilot" : "data_missing"} />
                  <HeaderStat
                    label="Beta vs Nifty 500"
                    value={risk.status === "ok" && risk.data.beta?.value != null ? risk.data.beta.value.toFixed(2) : undefined}
                    reason="data_missing"
                  />
                  <span className="grow shrink basis-0 text-caption font-caption text-muted-font">Prices adjusted for dividends and splits · simulated</span>
                </div>

                <div className="flex flex-none flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => (has(sym) ? remove(sym) : add(sym))}
                    className="rounded-medium border border-solid border-rule-strong px-3 py-1.5 text-body font-body text-default-font hover:bg-surface-hover"
                  >
                    {has(sym) ? "In watchlist" : "Add to watchlist"}
                  </button>
                  <button
                    type="button"
                    disabled
                    title="Comparison is not in the prototype"
                    className="cursor-not-allowed rounded-medium border border-solid border-rule px-3 py-1.5 text-body font-body text-muted-font"
                  >
                    Compare
                  </button>
                </div>
              </>
            ) : null}
          </section>

          {summary.status === "ok" ? (
            <div className="w-full">
              <StaleBanner meta={summary.meta} />
            </div>
          ) : null}

          {/* Price chart + evidence summary */}
          <div className="flex w-full items-stretch gap-4 mobile:flex-col">
            <section className="flex min-w-0 grow shrink basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader
                title="Price"
                meta="Daily, adjusted for corporate actions · simulated"
                actions={<Segmented options={RANGES} selected={range} onChange={(v) => setPrefs({ chartRange: v })} ariaLabel="Price chart range" />}
              />
              <div className="flex w-full flex-wrap items-center gap-2 px-4 pt-3">
                <span className="text-caption font-caption text-muted-font">Overlays</span>
                <OverlayChip label="SMA 50" swatch="h-0.5 w-3 bg-[#c9a227]" active={overlays.sma50} onClick={() => setPrefs({ overlays: { sma50: !overlays.sma50 } })} />
                <OverlayChip label="SMA 200" swatch="h-0.5 w-3 bg-muted-font" active={overlays.sma200} onClick={() => setPrefs({ overlays: { sma200: !overlays.sma200 } })} />
                <OverlayChip label="Bollinger 20, 2" active={overlays.bollinger} onClick={() => setPrefs({ overlays: { bollinger: !overlays.bollinger } })} />
                <OverlayChip label="Volume" swatch="h-2.5 w-1.5 bg-rule-strong" active={overlays.volume} onClick={() => setPrefs({ overlays: { volume: !overlays.volume } })} />
                <OverlayChip label="Events" swatch="h-2 w-2 bg-subtext-color" active />
              </div>

              {prices.status === "loading" ? <PanelSkeleton lines={6} /> : null}
              {prices.status === "error" ? <PanelError error={prices.error} onRetry={prices.retry} /> : null}
              {prices.status === "ok" ? (
                <>
                  <StaleBanner meta={prices.meta} label={sym} />
                  <PartialNote meta={prices.meta} />
                  <PriceChartBody
                    series={prices.data.series}
                    events={prices.data.events}
                    overlays={overlays}
                  />
                </>
              ) : null}
            </section>

            <section className="flex w-[380px] flex-none flex-col items-start rounded-medium bg-surface mobile:h-auto mobile:w-full mobile:basis-auto mobile:flex-none">
              <PanelHeader title="Evidence summary" meta="Provisional" />
              {bullbear.status === "loading" ? <PanelSkeleton lines={5} /> : null}
              {bullbear.status === "error" ? <PanelError error={bullbear.error} onRetry={bullbear.retry} /> : null}
              {bullbear.status === "ok" ? (
                <>
                  <StaleBanner meta={bullbear.meta} />
                  <PartialNote meta={bullbear.meta} />
                  <div className="flex w-full flex-col items-start gap-4 px-4 py-4">
                    <span className="text-body font-body text-subtext-color">{bullbear.data.method_note}</span>
                    <div className="flex w-full items-center gap-3 border-b border-solid border-rule pb-2">
                      <span className="w-24 flex-none text-caption font-caption text-muted-font">Family</span>
                      <span className="grow shrink basis-0 text-caption font-caption text-muted-font">For · neutral · against</span>
                    </div>
                    <div className="flex w-full flex-col items-start gap-3">
                      {bullbear.data.families.map((f) => (
                        <button
                          key={f.family}
                          type="button"
                          onClick={() => focusFamily(f.family)}
                          className={`flex w-full items-center gap-3 rounded-small px-1 py-0.5 text-left hover:bg-surface-raised ${highlightFamily === f.family ? "bg-surface-raised" : ""}`}
                          title="Show the matching evidence rows"
                        >
                          <span className="w-24 flex-none text-body font-body text-default-font">{familyLabel(f.family)}</span>
                          <CountBar pro={f.pro_count} neutral={f.neutral_count} con={f.con_count} className="h-2 grow shrink basis-0 gap-px" />
                          <span className="flex w-20 flex-none items-center justify-end gap-1.5 text-figure font-figure">
                            <span className="text-bull-300">{f.pro_count}</span>
                            <span className="text-muted-font">·</span>
                            <span className="text-subtext-color">{f.neutral_count}</span>
                            <span className="text-muted-font">·</span>
                            <span className="text-bear-300">{f.con_count}</span>
                          </span>
                        </button>
                      ))}
                      <div className="flex w-full items-center gap-3 px-1">
                        <span className="w-24 flex-none text-body font-body text-muted-font">News</span>
                        <span className="grow shrink basis-0 text-caption font-caption text-muted-font">Not available in prototype</span>
                      </div>
                    </div>

                    <div className="flex w-full items-start gap-3 rounded-small border border-solid border-rule-strong bg-surface-raised px-3 py-2.5">
                      <div className={`mt-1.5 flex h-2 w-2 flex-none items-start ${sm?.risk_conflict.active ? "bg-bear-500" : "bg-neutral-signal"}`} />
                      <div className="flex grow shrink basis-0 flex-col items-start gap-0.5">
                        <span className="text-body-bold font-body-bold text-default-font">
                          Risk conflict: {sm?.risk_conflict.active ? "active" : "none"}
                        </span>
                        <span className="text-caption font-caption text-subtext-color">
                          {sm?.risk_conflict.active
                            ? `Reasons: ${sm.risk_conflict.reasons.join(", ")}. Shown separately from the evidence.`
                            : "Strong bullish evidence with top-decile risk would show here. Shown separately from the evidence."}
                        </span>
                      </div>
                    </div>
                    <span className="text-caption font-caption text-muted-font">Click a family to highlight its evidence rows below.</span>
                  </div>
                </>
              ) : null}
            </section>
          </div>

          {/* Bull case vs bear case */}
          <div ref={listsRef} className="flex w-full items-stretch gap-4 scroll-mt-4 mobile:flex-col">
            <section className="flex min-w-0 grow shrink basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader
                title="Bull case"
                meta="Evidence for · provisional"
                actions={
                  bullItems.length > 4 ? (
                    <button type="button" onClick={() => setShowAllBull((v) => !v)} className="rounded-small px-1 text-caption font-caption text-bull-300 underline">
                      {showAllBull ? `Show fewer` : `${visibleBull.length} of ${bullItems.length} shown · Show all`}
                    </button>
                  ) : (
                    <span className="text-figure font-figure text-bull-300">{bullItems.length} shown</span>
                  )
                }
              />
              {evidence.status === "loading" ? <PanelSkeleton lines={4} /> : null}
              {evidence.status === "error" ? <PanelError error={evidence.error} onRetry={evidence.retry} /> : null}
              {evidence.status === "ok" ? (
                bullItems.length ? (
                  visibleBull.map((item, i) => (
                    <StockEvidenceRow
                      key={item.evidence_id}
                      id={evidenceIdToNumber.get(item.evidence_id) ?? `E${i + 1}`}
                      item={item}
                      expanded={openEvidence === item.evidence_id}
                      onToggle={() => setOpenEvidence(openEvidence === item.evidence_id ? null : item.evidence_id)}
                      highlighted={highlightFamily === item.family}
                      last={i === visibleBull.length - 1}
                    />
                  ))
                ) : (
                  <UnavailableBox title="No evidence items for the bull case in this payload" reason="data_missing" className="m-4 w-auto self-stretch" />
                )
              ) : null}
            </section>

            <section className="flex min-w-0 grow shrink basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader
                title="Bear case"
                meta="Evidence against · provisional"
                actions={
                  bearItems.length > 4 ? (
                    <button type="button" onClick={() => setShowAllBear((v) => !v)} className="rounded-small px-1 text-caption font-caption text-bear-300 underline">
                      {showAllBear ? `Show fewer` : `${visibleBear.length} of ${bearItems.length} shown · Show all`}
                    </button>
                  ) : (
                    <span className="text-figure font-figure text-bear-300">{bearItems.length} shown</span>
                  )
                }
              />
              {evidence.status === "loading" ? <PanelSkeleton lines={4} /> : null}
              {evidence.status === "error" ? <PanelError error={evidence.error} onRetry={evidence.retry} /> : null}
              {evidence.status === "ok" ? (
                <>
                  {bearItems.length ? (
                    visibleBear.map((item, i) => (
                      <StockEvidenceRow
                        key={item.evidence_id}
                        id={evidenceIdToNumber.get(item.evidence_id) ?? `E${i + 1}`}
                        item={item}
                        expanded={openEvidence === item.evidence_id}
                        onToggle={() => setOpenEvidence(openEvidence === item.evidence_id ? null : item.evidence_id)}
                        highlighted={highlightFamily === item.family}
                        last={i === visibleBear.length - 1}
                      />
                    ))
                  ) : (
                    <UnavailableBox title="No evidence items for the bear case in this payload" reason="data_missing" className="m-4 w-auto self-stretch" />
                  )}
                  {neutralCount > 0 ? (
                    <div className="w-full border-t border-solid border-rule px-4 py-2 text-caption font-caption text-muted-font">
                      {neutralCount} neutral {neutralCount === 1 ? "item is" : "items are"} counted in the summary and not listed here.
                    </div>
                  ) : null}
                </>
              ) : null}
            </section>
          </div>

          {/* Forecast horizons + risk */}
          <div className="flex w-full items-stretch gap-4 mobile:flex-col">
            <section className="flex min-w-0 grow shrink basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader title="Forecast horizons" meta="After the round-trip cost threshold · simulated example" />
              {forecast.status === "loading" ? <PanelSkeleton lines={4} /> : null}
              {forecast.status === "error" ? <PanelError error={forecast.error} onRetry={forecast.retry} /> : null}
              {forecast.status === "ok" ? (
                <>
                  <StaleBanner meta={forecast.meta} />
                  <PartialNote meta={forecast.meta} />
                  <div className="flex w-full flex-wrap items-center gap-2 border-b border-solid border-rule bg-surface-raised px-4 py-2">
                    <SignalBadge text="Simulated example" signal="neutral" />
                    <span className="text-caption font-caption text-subtext-color">
                      No forecasting model is trained or validated. Values are mock data that show the contract fields ({forecast.data.cost_threshold_note})
                    </span>
                  </div>
                  <ForecastBody data={forecast.data.forecasts} />
                </>
              ) : null}
            </section>

            <section className="flex w-[380px] flex-none flex-col items-start rounded-medium bg-surface mobile:h-auto mobile:w-full mobile:basis-auto mobile:flex-none">
              <PanelHeader title="Risk assessment" meta="Daily returns, adjusted · simulated" />
              {risk.status === "loading" ? <PanelSkeleton lines={5} /> : null}
              {risk.status === "error" ? <PanelError error={risk.error} onRetry={risk.retry} /> : null}
              {risk.status === "ok" ? (
                <>
                  <StaleBanner meta={risk.meta} />
                  <PartialNote meta={risk.meta} />
                  <div className="flex w-full flex-col items-start gap-3 px-4 py-3">
                    <div className="flex w-full flex-col items-start gap-1">
                      <div className="flex w-full items-baseline">
                        <span className="grow shrink basis-0 text-caption font-caption text-subtext-color">Drawdown from high, 5 years</span>
                        <span className="text-figure font-figure text-bear-300">
                          {risk.data.max_drawdown ? `${fmtPct(risk.data.max_drawdown.pct)} max` : reasonText("insufficient_history")}
                        </span>
                      </div>
                      {risk.data.drawdown_series?.length ? (
                        <Sparkline values={risk.data.drawdown_series.map((p) => p.pct)} up={false} className="h-12 w-full" width={320} height={48} />
                      ) : (
                        <AbsentValue reason="insufficient_history" />
                      )}
                    </div>
                    <div className="flex w-full flex-col items-start border-t border-solid border-rule">
                      <RiskRow label="Volatility, annualised" value={risk.data.volatility_annualised_pct != null ? `${risk.data.volatility_annualised_pct.toFixed(1)}%` : undefined} note="3 years" reason="insufficient_history" />
                      <RiskRow label="Volatility, 20 day" value={risk.data.vol_20d_annualised_pct != null ? `${risk.data.vol_20d_annualised_pct.toFixed(1)}%` : undefined} note="annualised" reason="insufficient_history" />
                      <RiskRow
                        label="Max drawdown, 5 years"
                        value={risk.data.max_drawdown ? fmtPct(risk.data.max_drawdown.pct) : undefined}
                        note={risk.data.max_drawdown ? `${fmtSession(risk.data.max_drawdown.peak_date.slice(0, 10))} to ${fmtSession(risk.data.max_drawdown.trough_date.slice(0, 10))}` : ""}
                        signal="bear"
                        reason="insufficient_history"
                      />
                      <RiskRow label="VaR 95%, 1 day" value={risk.data.var?.value_pct != null ? fmtPct(risk.data.var.value_pct) : undefined} note="historical, 750 d" reason="insufficient_history" />
                      <RiskRow label="Expected shortfall 95%" value={risk.data.cvar?.value_pct != null ? fmtPct(risk.data.cvar.value_pct) : undefined} note="CVaR, 1 day" reason="insufficient_history" />
                      <RiskRow
                        label="Sharpe, 3 years"
                        value={risk.data.sharpe?.value != null ? risk.data.sharpe.value.toFixed(2) : undefined}
                        note={risk.data.sharpe?.risk_free_note ?? "risk-free = 0"}
                        reason={risk.data.sharpe_reason ?? "insufficient_history"}
                      />
                      <RiskRow label="Sortino, 3 years" value={risk.data.sortino?.value != null ? risk.data.sortino.value.toFixed(2) : undefined} note="downside only" reason="insufficient_history" />
                      <RiskRow label="Beta vs Nifty 500" value={risk.data.beta?.value != null ? risk.data.beta.value.toFixed(2) : undefined} note="3 years" reason="insufficient_history" />
                    </div>
                    <span className="text-caption font-caption text-subtext-color">
                      Historical simulation. On the worst 5% of days, losses exceeded the VaR figure. Not a worst case. Simulated values.
                    </span>
                  </div>
                </>
              ) : null}
            </section>
          </div>

          {/* Technicals + fundamentals + corporate events */}
          <div className="flex w-full items-stretch gap-4 mobile:flex-col">
            <section className="flex min-w-0 grow shrink basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader title="Technical indicators" meta={`Daily, as of ${meta ? fmtSession(meta.as_of.slice(0, 10)) : "latest"} close · simulated`} />
              {technical.status === "loading" ? <PanelSkeleton lines={5} /> : null}
              {technical.status === "error" ? <PanelError error={technical.error} onRetry={technical.retry} /> : null}
              {technical.status === "ok" ? (
                <>
                  <StaleBanner meta={technical.meta} />
                  <PartialNote meta={technical.meta} />
                  <div className="flex w-full flex-col items-start px-4 py-2">
                    <GroupLabel first>Trend</GroupLabel>
                    {technical.data.families.trend.map((v) => (
                      <TechRow key={v.key} label={v.label ?? v.key} value={techValue(v)} note={v.note ?? ""} absent={v.value == null ? v.value_reason ?? "data_missing" : null} />
                    ))}
                    <GroupLabel>Momentum, volatility, volume</GroupLabel>
                    {[...technical.data.families.momentum, ...technical.data.families.volatility, ...technical.data.families.volume].map((v) => (
                      <TechRow key={v.key} label={v.label ?? v.key} value={techValue(v)} note={v.note ?? ""} absent={v.value == null ? v.value_reason ?? "data_missing" : null} />
                    ))}
                    <GroupLabel>Position and relative</GroupLabel>
                    {[...technical.data.families.position.filter((v) => v.key !== "52w_low"), ...technical.data.families.relative].map((v) => (
                      <TechRow key={v.key} label={v.label ?? v.key} value={techValue(v)} note={v.note ?? ""} absent={v.value == null ? v.value_reason ?? "data_missing" : null} signal={v.key === "excess_return_21d_pct" ? (v.value != null && v.value >= 0 ? "bull" : "bear") : "neutral"} />
                    ))}
                    <GroupLabel>Levels</GroupLabel>
                    {technical.data.levels ? (
                      <>
                        {technical.data.levels.resistance.map((l) => (
                          <TechRow key={`r-${l.confirmed_on}`} label="Resistance" value={fmtINR(l.price, 0)} note={`Confirmed ${fmtSession(l.confirmed_on)}`} />
                        ))}
                        {technical.data.levels.support.map((l) => (
                          <TechRow key={`s-${l.confirmed_on}`} label="Support" value={fmtINR(l.price, 0)} note={`Confirmed ${fmtSession(l.confirmed_on)}`} last />
                        ))}
                      </>
                    ) : (
                      <div className="py-1.5">
                        <AbsentValue reason={technical.data.levels_reason ?? "insufficient_history"} />
                      </div>
                    )}
                  </div>
                  <span className="px-4 pb-3 text-caption font-caption text-muted-font">
                    Indicators describe the current state. On their own they have shown little predictive power. Simulated values.
                  </span>
                </>
              ) : null}
            </section>

            <section className="flex min-w-0 grow shrink basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader title="Fundamentals" meta="Pilot sample · consolidated · filing-based freshness" />
              {fundamentals.status === "loading" ? <PanelSkeleton lines={5} /> : null}
              {fundamentals.status === "error" ? <PanelError error={fundamentals.error} onRetry={fundamentals.retry} /> : null}
              {fundamentals.status === "ok" ? (
                <>
                  <StaleBanner meta={fundamentals.meta} />
                  <PartialNote meta={fundamentals.meta} />
                  {fundamentals.data.status !== "ok" ? (
                    <UnavailableBox
                      reason={fundamentals.data.reason ?? "not_in_pilot"}
                      title={fundamentals.data.status === "not_in_pilot" ? "Fundamentals are not in the pilot sample" : "Fundamentals are not loaded for this symbol yet"}
                      note="Pilot sample: 10 Nifty 50 companies across sectors. Fundamentals use filing dates, so quarterly figures stay valid between filings."
                      className="m-4 w-auto self-stretch"
                    />
                  ) : (
                    <>
                      <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2">
                        <span className="grow shrink basis-0 text-caption font-caption text-muted-font">Metric</span>
                        <span className="w-14 flex-none text-right text-caption font-caption text-muted-font">Value</span>
                        <span className="w-24 flex-none text-caption font-caption text-muted-font">Sector pct</span>
                        <span className="w-12 flex-none text-right text-caption font-caption text-muted-font">Own 5y</span>
                      </div>
                      {fundamentals.data.ratios.map((r) => {
                        const pctRaw = r.sector_percentile;
                        const ownRaw = r.own_history_percentile;
                        if (r.value == null) {
                          return (
                            <div key={r.key} className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2.5">
                              <span className="grow shrink basis-0 text-body font-body text-default-font">{r.label}</span>
                              <AbsentValue reason={r.value_reason ?? "data_missing"} compact />
                            </div>
                          );
                        }
                        const signal = pctRaw == null ? "neutral" : r.higher_is_better === false ? (pctRaw <= 0.3 ? "bull" : pctRaw >= 0.7 ? "bear" : "neutral") : pctRaw >= 0.7 ? "bull" : pctRaw <= 0.3 ? "bear" : "neutral";
                        return (
                          <div key={r.key} className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2.5">
                            <span className="grow shrink basis-0 text-body font-body text-default-font">{r.label}</span>
                            <span className="w-14 flex-none text-right text-figure font-figure text-default-font">{ratioDisplay(r.key, r.unit, r.value)}</span>
                            <div className="flex w-24 flex-none items-center gap-2">
                              {pctRaw != null ? (
                                <>
                                  <div className="flex h-1.5 grow shrink basis-0 items-start bg-rule-strong">
                                    <div className={`flex h-full flex-none items-start ${signal === "bull" ? "bg-bull-500" : signal === "bear" ? "bg-bear-500" : "bg-subtext-color"}`} style={{ width: `${Math.round(pctRaw * 100)}%` }} />
                                  </div>
                                  <span className="w-8 flex-none text-right text-caption font-caption text-subtext-color">{ordinal(Math.round(pctRaw * 100))}</span>
                                </>
                              ) : (
                                <AbsentValue reason={r.percentile_reason ?? "insufficient_history"} compact />
                              )}
                            </div>
                            <span className="w-12 flex-none text-right text-figure font-figure text-muted-font">
                              {ownRaw != null ? ordinal(Math.round(ownRaw * 100)) : <AbsentValue reason={r.percentile_reason ?? "insufficient_history"} compact />}
                            </span>
                          </div>
                        );
                      })}
                      <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2.5">
                        <span className="grow shrink basis-0 text-body font-body text-default-font">Piotroski F-score</span>
                        {fundamentals.data.f_score ? (
                          <span className="text-figure font-figure text-default-font">
                            {fundamentals.data.f_score.value} / {fundamentals.data.f_score.max}
                          </span>
                        ) : (
                          <AbsentValue reason={fundamentals.data.f_score_reason ?? "insufficient_history"} />
                        )}
                      </div>
                      <div className="flex w-full flex-col items-start gap-1 px-4 py-3">
                        <span className="text-caption font-caption text-muted-font">Sector percentile among peers in the simulated set. For P/E, higher means more expensive.</span>
                        <span className="text-caption font-caption text-muted-font">{fundamentals.data.snapshot_note ?? "Simulated FY26 annual report · values as known at the cut date"}</span>
                        <span className="text-caption font-caption text-muted-font">
                          Freshness: filing-based (disclosure). Last checked {fundamentals.meta.disclosure?.last_refreshed_at ? fmtDateShort(fundamentals.meta.disclosure.last_refreshed_at) : "—"} · next check due{" "}
                          {fundamentals.meta.disclosure?.expected_refresh_by ? fmtDateShort(fundamentals.meta.disclosure.expected_refresh_by) : "—"} · {fundamentals.meta.disclosure?.unloaded_filings ?? 0} unloaded filings. Quarterly figures do not age with trading sessions.
                        </span>
                      </div>
                    </>
                  )}
                </>
              ) : null}
            </section>

            <section className="flex w-[380px] flex-none flex-col items-start rounded-medium bg-surface mobile:h-auto mobile:w-full mobile:basis-auto mobile:flex-none">
              <PanelHeader title="Corporate events" meta="Past actions only · simulated" />
              {prices.status === "loading" ? <PanelSkeleton lines={2} /> : null}
              {prices.status === "ok" && prices.data.events.length ? (
                prices.data.events.map((e, i) => (
                  <div key={`${e.trade_date}-${i}`} className={`flex w-full items-start gap-3 px-4 py-3 ${i === prices.data.events.length - 1 ? "border-b border-solid border-rule" : "border-b border-solid border-rule"}`}>
                    <span className="w-20 flex-none text-figure font-figure text-muted-font">{fmtSession(e.trade_date)}</span>
                    <div className="flex grow shrink basis-0 flex-col items-start gap-1">
                      <span className="text-body font-body text-default-font">{e.title}</span>
                      <SignalBadge text={e.event_type.replace("_", " ")} signal="neutral" />
                    </div>
                  </div>
                ))
              ) : prices.status === "ok" ? (
                <div className="px-4 pt-3 text-caption font-caption text-muted-font">No corporate actions in the selected range.</div>
              ) : null}
              <div className="flex w-full items-start px-4 py-4">
                <UnavailableBox
                  reason="not_in_prototype"
                  title="News and sentiment are not available in the prototype."
                  note="Exchange announcements arrive before the public beta. Upcoming events are not a prototype data source."
                  className="w-full"
                />
              </div>
            </section>
          </div>

          {/* Explainability */}
          <section className="flex w-full flex-col items-start rounded-medium bg-surface">
            <PanelHeader
              title="Why the model leans this way"
              meta="1-month horizon · xgb_dir_21d@1.0.0 · TreeSHAP (simulated example) · explains the model, not the market"
            />
            {explain.status === "loading" ? <PanelSkeleton lines={4} /> : null}
            {explain.status === "error" ? <PanelError error={explain.error} onRetry={explain.retry} /> : null}
            {explain.status === "ok" ? (
              explain.data.status === "unavailable" ? (
                <UnavailableBox reason={explain.data.reason ?? "model_not_accepted"} title="No accepted model for this horizon yet" note={explain.data.baseline_note} className="m-4 w-auto self-stretch" />
              ) : (
                <div className="flex w-full items-stretch mobile:flex-col">
                  <div className="flex w-[40%] flex-none flex-col items-start gap-1 self-stretch border-r border-solid border-rule px-4 py-4 mobile:h-auto mobile:w-full mobile:basis-auto mobile:border-b mobile:border-r-0">
                    <span className="pb-2 text-caption font-caption text-subtext-color">Contribution by evidence family, log-odds (simulated)</span>
                    {(() => {
                      const maxAbs = Math.max(...explain.data.family_contributions.map((f) => Math.abs(f.contribution)), 0.0001);
                      return explain.data.family_contributions.map((f) => {
                        const bull = f.contribution >= 0;
                        const width = Math.max(6, Math.round((Math.abs(f.contribution) / maxAbs) * 90));
                        const active = explainFamily == null || explainFamily === f.family;
                        return (
                          <button
                            key={f.family}
                            type="button"
                            onClick={() => setExplainFamily(explainFamily === f.family ? null : f.family)}
                            className={`flex h-7 w-full flex-none items-center gap-3 rounded-small px-1 text-left hover:bg-surface-raised ${active ? "" : "opacity-50"}`}
                            title="Filter top features by this family"
                          >
                            <span className="w-24 flex-none text-body font-body text-default-font">{familyLabel(f.family)}</span>
                            <span className="flex h-full grow shrink basis-0 items-center">
                              <span className="flex h-3 grow shrink basis-0 items-start justify-end">{!bull ? <span className={`flex h-full flex-none items-start bg-bear-500`} style={{ width: `${width}%` }} /> : null}</span>
                              <span className="flex h-5 w-px flex-none items-start bg-rule-strong" />
                              <span className="flex h-3 grow shrink basis-0 items-start">{bull ? <span className={`flex h-full flex-none items-start bg-bull-500`} style={{ width: `${width}%` }} /> : null}</span>
                            </span>
                            <span className={`w-14 flex-none text-right text-figure font-figure ${bull ? "text-bull-300" : "text-bear-300"}`}>{fmtSignedPlain(f.contribution, 3)}</span>
                          </button>
                        );
                      });
                    })()}
                    <span className="pb-1 pt-4 text-caption font-caption text-subtext-color">Top features{explainFamily ? ` · ${familyLabel(explainFamily)}` : ""}</span>
                    {explain.data.top_features
                      .filter((f) => explainFamily == null || f.family === explainFamily)
                      .map((f) => (
                        <div key={f.key} className="flex w-full items-center gap-3 border-t border-solid border-rule py-1.5">
                          <span className="grow shrink basis-0 text-body font-body text-default-font">{f.label}</span>
                          <span className={`text-figure font-figure ${f.contribution >= 0 ? "text-bull-300" : "text-bear-300"}`}>{fmtSignedPlain(f.contribution, 3)}</span>
                        </div>
                      ))}
                  </div>
                  <div className="flex min-w-0 grow shrink basis-0 flex-col items-start gap-3 self-stretch border-r border-solid border-rule px-4 py-4 mobile:basis-auto mobile:border-b mobile:border-r-0">
                    <span className="text-heading-3 font-heading-3 text-default-font">In plain words</span>
                    {explain.data.template_lines.map((l, i) => (
                      <span key={i} className="text-body font-body text-default-font">
                        {l.text} {l.evidence_ids.map((id) => `[${evidenceIdToNumber.get(id) ?? id}]`).join(" ")}
                      </span>
                    ))}
                    <span className="text-caption font-caption text-muted-font">Fixed templates. No AI-written text. Every number is checked against the cited evidence. Simulated example.</span>
                  </div>
                  <div className="flex w-[30%] flex-none flex-col items-start gap-3 self-stretch px-4 py-4 mobile:h-auto mobile:w-full mobile:basis-auto">
                    <span className="text-heading-3 font-heading-3 text-default-font">What would change this view</span>
                    {bullbear.status === "ok" ? (
                      bullbear.data.invalidation.map((inv) => (
                        <div key={inv.condition} className="flex w-full flex-col items-start gap-1.5 rounded-small bg-surface-raised px-3 py-2.5">
                          <span className="text-body font-body text-default-font">{inv.text}</span>
                          <SignalBadge
                            text={inv.evidence_ids.length ? `Computed · ${inv.evidence_ids.map((id) => evidenceIdToNumber.get(id) ?? id).join(", ")}` : "Watching · no data yet"}
                            signal="neutral"
                          />
                        </div>
                      ))
                    ) : (
                      <AbsentValue reason={bullbear.status === "error" ? "data_missing" : null} />
                    )}
                    <span className="text-caption font-caption text-muted-font">Rule-based conditions, not forecasts.</span>
                  </div>
                </div>
              )
            ) : null}
          </section>
        </>
      )}
    </AppShell>
  );
}

function HeaderStat({ label, value, reason }: { label: string; value?: string; reason?: string | null }) {
  return (
    <div className="flex flex-none flex-col items-start gap-0.5 whitespace-nowrap">
      <span className="text-caption font-caption text-muted-font">{label}</span>
      {value != null ? <span className="text-figure font-figure text-default-font">{value}</span> : <AbsentValue reason={reason ?? "data_missing"} compact />}
    </div>
  );
}

function OverlayChip({ label, swatch, active, onClick }: { label: string; swatch?: string; active: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex items-center gap-1.5 rounded-small border border-solid px-2 py-0.5 ${
        active ? "border-rule-strong bg-surface-raised" : "border-rule hover:border-rule-strong"
      }`}
    >
      {swatch ? <div className={`flex flex-none items-start ${swatch}`} /> : null}
      <span className={`text-caption font-caption ${active ? "text-default-font" : "text-muted-font"}`}>{label}</span>
    </button>
  );
}

function GroupLabel({ children, first = false }: { children: React.ReactNode; first?: boolean }) {
  return <span className={`text-caption font-caption text-muted-font ${first ? "pb-1 pt-2" : "pb-1 pt-3"}`}>{children}</span>;
}

function TechRow({ label, value, note, signal = "neutral", last = false, absent = null }: { label: string; value: string; note: string; signal?: "bull" | "bear" | "neutral"; last?: boolean; absent?: string | null }) {
  const color = signal === "bull" ? "text-bull-300" : signal === "bear" ? "text-bear-300" : "text-default-font";
  return (
    <div className={`flex w-full flex-wrap items-center gap-x-3 gap-y-0.5 py-1.5 ${last ? "" : "border-b border-solid border-rule"}`}>
      <span className="w-32 flex-none text-body font-body text-default-font">{label}</span>
      {absent ? <AbsentValue reason={absent} compact /> : <span className={`w-24 flex-none text-figure font-figure ${color}`}>{value}</span>}
      <span className="min-w-0 grow shrink basis-0 text-caption font-caption text-subtext-color">{note}</span>
    </div>
  );
}

function RiskRow({ label, value, note, signal = "neutral", reason = "insufficient_history" }: { label: string; value?: string; note: string; signal?: "bull" | "bear" | "neutral"; reason?: string }) {
  const color = signal === "bull" ? "text-bull-300" : signal === "bear" ? "text-bear-300" : "text-default-font";
  return (
    <div className="flex w-full items-center py-1.5">
      <span className="grow shrink basis-0 text-body font-body text-subtext-color">{label}</span>
      {value != null ? <span className={`text-figure font-figure ${color}`}>{value}</span> : <AbsentValue reason={reason} compact />}
      <span className="w-28 flex-none text-right text-caption font-caption text-muted-font">{note}</span>
    </div>
  );
}

function PriceChartBody({
  series,
  events,
  overlays,
}: {
  series: PricePoint[];
  events: { trade_date: string; title: string; event_type: string }[];
  overlays: { sma50: boolean; sma200: boolean; bollinger: boolean; volume: boolean };
}) {
  if (!series.length) return <PanelSkeleton lines={5} />;
  const dates = series.map((p) => p.trade_date);
  const lines: LineSeries[] = [{ key: "close", label: "Close", values: series.map((p) => p.close), stroke: "rgb(231 233 235)", strokeWidth: 1.75 }];
  if (overlays.sma50) lines.push({ key: "sma50", label: "SMA 50", values: series.map((p) => p.sma50), stroke: "rgb(201 162 39)", strokeWidth: 1.5 });
  if (overlays.sma200) lines.push({ key: "sma200", label: "SMA 200", values: series.map((p) => p.sma200), stroke: "rgb(133 141 149)", strokeWidth: 1.5 });
  if (overlays.bollinger) {
    lines.push({ key: "bbu", label: "Bollinger upper", values: series.map((p) => p.bb_upper), stroke: "rgb(90 96 104)", strokeWidth: 1, dashed: true });
    lines.push({ key: "bbl", label: "Bollinger lower", values: series.map((p) => p.bb_lower), stroke: "rgb(90 96 104)", strokeWidth: 1, dashed: true });
  }
  const markers = events
    .map((e) => {
      const idx = dates.indexOf(e.trade_date);
      return idx >= 0 ? { index: idx, title: e.title } : null;
    })
    .filter((m): m is { index: number; title: string } => m != null);

  const firstOpen = series[0].open;
  const lastClose = series[series.length - 1].close;
  const change = ((lastClose - firstOpen) / firstOpen) * 100;

  return (
    <div className="flex w-full flex-col gap-2 px-4 pb-4 pt-3">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="text-figure font-figure text-subtext-color">Period change</span>
        <span className={`text-figure font-figure ${change >= 0 ? "text-bull-300" : "text-bear-300"}`}>
          {fmtPct(change)} ({fmtINR(lastClose)} last close)
        </span>
      </div>
      <LineChart
        dates={dates}
        series={lines}
        markers={markers}
        volume={overlays.volume ? series.map((p) => p.volume) : undefined}
        ariaLabel="Adjusted daily close price with overlays and event markers"
        readout={(i) => {
          const p = series[i];
          if (!p) return null;
          return (
            <>
              <span className="text-figure font-figure text-default-font">{fmtDateShort(p.trade_date + "T10:00:00Z")}</span>
              <span className="text-figure font-figure text-subtext-color">O {fmtPrice(p.open)}</span>
              <span className="text-figure font-figure text-subtext-color">H {fmtPrice(p.high)}</span>
              <span className="text-figure font-figure text-subtext-color">L {fmtPrice(p.low)}</span>
              <span className="text-figure font-figure text-default-font">C {fmtPrice(p.close)}</span>
              <span className="text-figure font-figure text-subtext-color">Vol {fmtCompact(p.volume)}</span>
            </>
          );
        }}
      />
      <div className="flex w-full flex-wrap items-center gap-4 pt-1">
        {events.map((e, i) => (
          <div key={`${e.trade_date}-${i}`} className="flex items-center gap-1.5">
            <div className="flex h-2 w-2 flex-none items-start bg-subtext-color" />
            <span className="text-caption font-caption text-subtext-color">
              {e.title}, {fmtSession(e.trade_date)}
            </span>
          </div>
        ))}
        <span className="grow shrink basis-0 text-right text-caption font-caption text-muted-font mobile:text-left">Source: simulated NSE bhavcopy, end of day</span>
      </div>
    </div>
  );
}

function ForecastBody({ data }: { data: ForecastHorizon[] }) {
  const allUnavailable = data.length > 0 && data.every((f) => f.status === "unavailable");
  if (allUnavailable) {
    const reasons = Array.from(new Set(data.map((f) => f.reason ?? "model_not_accepted")));
    return (
      <div className="flex w-full flex-col items-start gap-2 p-4">
        <UnavailableBox
          title="Forecasts are not available in the prototype yet"
          note={`Horizons: ${data.map((f) => `${f.horizon_days} sessions — ${reasonText(f.reason).toLowerCase()}`).join("; ")}.`}
          reason={null}
          className="w-full"
        />
        {reasons.length === 0 ? null : <span className="text-caption font-caption text-muted-font">No placeholder values are shown.</span>}
      </div>
    );
  }
  return (
    <>
      <div className="flex w-full items-center gap-4 border-b border-solid border-rule px-4 py-2 mobile:flex-wrap">
        <span className="w-24 flex-none text-caption font-caption text-muted-font">Horizon</span>
        <span className="w-20 flex-none text-right text-caption font-caption text-muted-font">Probability</span>
        <span className="min-w-0 grow shrink basis-0 text-caption font-caption text-muted-font mobile:hidden">90% interval, return</span>
        <span className="w-24 flex-none text-caption font-caption text-muted-font">Uncertainty</span>
        <span className="hidden w-48 flex-none text-caption font-caption text-muted-font xl:block">Historical reliability</span>
      </div>
      {data.map((f) => {
        const h = horizonName(f.horizon_days);
        if (f.status === "unavailable") {
          return (
            <div key={f.horizon_days} className="flex w-full items-center gap-4 border-b border-solid border-rule px-4 py-3">
              <div className="flex w-24 flex-none flex-col items-start">
                <span className="text-body-bold font-body-bold text-default-font">{h.name}</span>
                <span className="text-caption font-caption text-muted-font">{h.sessions}</span>
              </div>
              <div className="flex min-w-0 grow shrink basis-0 flex-wrap items-center gap-2">
                <SignalBadge text="Unavailable" signal="neutral" />
                <span className="text-body font-body text-subtext-color">{reasonText(f.reason).toLowerCase()}</span>
              </div>
            </div>
          );
        }
        const prob = f.probability;
        const interval = f.interval;
        const unc = f.uncertainty;
        const rel = f.historical_reliability;
        return (
          <div key={f.horizon_days} className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 border-b border-solid border-rule px-4 py-3">
            <div className="flex w-24 flex-none flex-col items-start">
              <span className="text-body-bold font-body-bold text-default-font">{h.name}</span>
              <span className="text-caption font-caption text-muted-font">{h.sessions}</span>
            </div>
            <div className="flex w-20 flex-none flex-col items-end">
              {prob ? (
                <>
                  <span className="text-figure-large font-figure-large text-default-font">{prob.p_positive_after_cost.toFixed(2)}</span>
                  <span className="text-caption font-caption text-muted-font">{prob.calibrated ? "calibrated" : "uncalibrated"} · sim.</span>
                </>
              ) : (
                <AbsentValue reason="data_missing" compact />
              )}
            </div>
            <div className="flex min-w-0 grow shrink basis-0 flex-col items-start gap-1 mobile:order-5 mobile:basis-full">
              {interval ? (
                <IntervalBar low={interval.low_pct} high={interval.high_pct} />
              ) : (
                <AbsentValue reason={f.interval_reason ?? "data_missing"} />
              )}
            </div>
            <div className="flex w-24 flex-none flex-col items-start">
              {unc ? (
                <>
                  <span className="text-body font-body text-default-font">{unc.label[0].toUpperCase() + unc.label.slice(1)}</span>
                  <span className="text-caption font-caption text-muted-font">{unc.band_width_pct.toFixed(1)}-point range</span>
                </>
              ) : (
                <AbsentValue reason={f.uncertainty_reason ?? f.interval_reason ?? "data_missing"} />
              )}
            </div>
            <div className="hidden w-48 flex-none text-caption font-caption text-subtext-color xl:block">
              {rel ? (
                <>{Math.round(rel.hit_rate * 100)}% hit rate vs {Math.round(rel.base_rate * 100)}% base rate · n={rel.n_predictions} · {rel.regime.replace("_", "-")} regime</>
              ) : (
                <AbsentValue reason={f.reliability_reason ?? "insufficient_history"} compact />
              )}
            </div>
          </div>
        );
      })}
      <div className="flex w-full flex-col items-start gap-1 px-4 py-3">
        <span className="text-caption font-caption text-subtext-color">
          Probability is calibrated: in past simulated tests, calls of about 57% came true about 57% of the time. Uncertainty is the width of the 90% interval, not a probability. No model is trained or validated in this prototype; these are simulated contract fields.
        </span>
        <span className="text-caption font-caption text-muted-font">Simulated walk-forward example · model xgb_dir_21d@1.0.0</span>
      </div>
    </>
  );
}

function IntervalBar({ low, high }: { low: number; high: number }) {
  const maxAbs = Math.max(Math.abs(low), Math.abs(high), 1);
  const zeroX = 175;
  const scale = 120 / maxAbs;
  const xLow = zeroX + low * scale;
  const xHigh = zeroX + high * scale;
  return (
    <>
      <svg className="h-4 w-full" viewBox="0 0 350 16" preserveAspectRatio="none" aria-hidden="true">
        <line x1={zeroX} x2={zeroX} y1="0" y2="16" stroke="rgb(161 168 175)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <rect x={Math.min(xLow, xHigh)} y="5" width={Math.max(2, Math.abs(xHigh - xLow))} height="6" fill="rgb(53 58 64)" />
        <rect x={zeroX + Math.max(0, low) * scale} y="2" width="2" height="12" fill="rgb(231 233 235)" />
      </svg>
      <div className="flex w-full items-center">
        <span className="grow shrink basis-0 text-figure font-figure text-bear-300">{fmtPct(low, 1)}</span>
        <span className="text-figure font-figure text-bull-300">{fmtPct(high, 1)}</span>
      </div>
    </>
  );
}
