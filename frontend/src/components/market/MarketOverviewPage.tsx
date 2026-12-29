"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { LineChart, type LineSeries, type XBand } from "@/components/charts/LineChart";
import { Sparkline } from "@/components/charts/Sparkline";
import { CountBar } from "@/components/ui/CountBar";
import { EvidenceItemRow } from "@/components/ui/EvidenceItemRow";
import { AbsentValue, PanelError, PanelSkeleton, PartialNote, StaleBanner, UnavailableBox } from "@/components/ui/PanelStates";
import { PanelHeader } from "@/components/ui/PanelHeader";
import { Segmented } from "@/components/ui/Segmented";
import { SignalBadge } from "@/components/ui/SignalBadge";
import type { BenchmarkPoint, EvidenceCount, SectorSummary, SummaryData } from "@/lib/api/types";
import { useApi } from "@/lib/client/useApi";
import { usePrefs, useWatchlist } from "@/lib/client/storage";
import { REGIME_SHORT, fmtDateShort, fmtPct, fmtPlainPct, fmtPrice, fmtSession, reasonText, regimeLabel } from "@/lib/client/format";
import { SectorView } from "./SectorView";

const HORIZON_SESSIONS: Record<"1D" | "5D" | "1M", 1 | 5 | 21> = { "1D": 1, "5D": 5, "1M": 21 };
const RANGE_OPTIONS = ["1M", "3M", "6M", "1Y", "5Y"];
const SECTOR_PERIODS = [
  { label: "1D", value: "1d" },
  { label: "1W", value: "5d" },
  { label: "1M", value: "21d" },
  { label: "3M", value: "63d" },
];

function totals(counts: EvidenceCount[]) {
  return counts.reduce(
    (acc, c) => ({ pro: acc.pro + c.pro_count, neutral: acc.neutral + c.neutral_count, con: acc.con + c.con_count }),
    { pro: 0, neutral: 0, con: 0 }
  );
}

const REGIME_TINT: Record<string, string> = {
  strong_bull: "bg-bull-800",
  weak_bull: "bg-bull-800",
  sideways: "bg-rule-strong",
  weak_bear: "bg-bear-800",
  strong_bear: "bg-bear-800",
  high_volatility: "bg-bear-900",
  low_volatility: "bg-bull-900",
  uncertain: "bg-rule-strong",
};

function tintForChange(change: number | null): string {
  if (change == null) return "bg-surface-raised";
  if (change >= 0.8) return "bg-bull-800";
  if (change >= 0.25) return "bg-bull-900";
  if (change > -0.25) return "bg-surface-raised";
  if (change > -0.8) return "bg-bear-900";
  return "bg-bear-800";
}

function regimeBands(series: BenchmarkPoint[]): XBand[] {
  const bands: XBand[] = [];
  let start = 0;
  for (let i = 1; i <= series.length; i++) {
    const prev = series[i - 1].regime_label;
    const cur = i < series.length ? series[i].regime_label : null;
    if (cur !== prev) {
      const fill = prev.includes("bull") ? "rgb(17 38 29)" : prev.includes("bear") ? "rgb(42 20 22)" : "rgb(20 22 24)";
      bands.push({ from: start, to: i - 1, fill });
      start = i;
    }
  }
  return bands;
}

function synthSpark(seed: string, change: number, n = 12): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const noise = ((h % 1000) / 1000 - 0.5) * 0.6;
    out.push((i / (n - 1) - 0.5) * change + noise);
  }
  out[n - 1] = change;
  return out;
}

function wavy(seed: string, end: number, n = 24): number[] {
  const raw = synthSpark(seed, 1, n);
  const min = Math.min(...raw);
  const max = Math.max(...raw);
  return raw.map((v) => end + ((v - min) / (max - min || 1) - 0.5) * end * 0.35);
}

export function MarketOverviewPage() {
  const { prefs, setPrefs } = usePrefs();
  const { symbols } = useWatchlist();
  const horizon = prefs.marketHorizon;
  const sessions = HORIZON_SESSIONS[horizon];
  const [benchRange, setBenchRange] = useState("6M");
  const [sectorPeriod, setSectorPeriod] = useState("1d");
  const [openSector, setOpenSector] = useState<string | null>(null);
  const [openEvidence, setOpenEvidence] = useState<string | null>(null);

  const overview = useApi(`overview:${sessions}`, (api) => api.getMarketOverview(sessions));
  const marketEv = useApi(`market-evidence:${sessions}`, (api) => api.getMarketEvidence(sessions));
  const bench = useApi(`bench:${benchRange.toLowerCase()}`, (api) => api.getBenchmarkPrices(benchRange.toLowerCase()));
  const sectors = useApi(`sectors:${sectorPeriod}`, (api) => api.getSectors(sectorPeriod));
  const developments = useApi("developments", (api) => api.getDevelopments());
  const watch = useApi(
    symbols.length ? `watchlist:${symbols.join(",")}` : null,
    async (api) => {
      const list = await Promise.all(symbols.map((s) => api.getSummary(s)));
      return { meta: list[0].meta, data: list.map((l) => l.data) };
    }
  );

  const regimeBullSince = useMemo(() => {
    if (overview.status !== "ok") return null;
    const hist = overview.data.regime_history;
    let i = hist.length - 1;
    if (!hist[i]?.label.includes("bull")) return null;
    while (i > 0 && hist[i - 1].label.includes("bull")) i--;
    return hist[i].trade_date;
  }, [overview]);

  const ov = overview.status === "ok" ? overview.data : null;
  const ovMeta = overview.status === "ok" ? overview.meta : null;

  return (
    <AppShell title="Market overview" subtitle="NSE · simulated data" meta={ovMeta}>
      {openSector ? <SectorView sectorId={openSector} onClose={() => setOpenSector(null)} /> : null}

      {/* Regime + market evidence */}
      <section className="flex w-full items-stretch rounded-medium bg-surface mobile:flex-col">
        <div className="flex w-[400px] flex-none flex-col items-start gap-5 self-stretch border-r border-solid border-rule px-6 py-5 mobile:w-full mobile:basis-auto mobile:border-b mobile:border-r-0 mobile:px-4">
          <div className="flex w-full items-center gap-2">
            <span className="grow shrink basis-0 text-body font-body text-subtext-color">Market regime model</span>
            <Segmented
              options={["1D", "5D", "1M"] as const}
              selected={horizon}
              onChange={(v) => setPrefs({ marketHorizon: v })}
              ariaLabel="Market horizon"
            />
          </div>

          {overview.status === "loading" ? <PanelSkeleton lines={6} className="px-0" /> : null}
          {overview.status === "error" ? <PanelError error={overview.error} onRetry={overview.retry} className="px-0" /> : null}
          {overview.status === "ok" && ov ? (
            <>
              <StaleBanner meta={overview.meta} />
              <PartialNote meta={overview.meta} />
              <div className="flex flex-col items-start gap-2">
                <span className="text-display font-display text-default-font mobile:text-heading-2 mobile:font-heading-2">{regimeLabel(ov.regime.label)}</span>
                <span className="text-body font-body text-subtext-color">
                  Rule-based regime label. Computed from simulated data up to the {fmtSession(ov.regime.as_of.slice(0, 10))} close.
                </span>
              </div>

              <div className="flex w-full flex-col items-start gap-2">
                <div className="flex w-full flex-col items-start border-t border-solid border-rule">
                  <div className="flex w-full items-baseline gap-3 border-b border-solid border-rule py-1.5">
                    <span className="w-20 flex-none text-caption font-caption text-muted-font">Trend</span>
                    <span className="grow shrink basis-0 text-body font-body text-default-font">
                      {ov.regime.components.trend.state === "above_200dma" ? "Nifty 500 above its 200-day average" : "Nifty 500 below its 200-day average"}
                    </span>
                    <span className="text-figure font-figure text-subtext-color">
                      {ov.regime.components.trend.benchmark_above_200dma_days != null ? `${ov.regime.components.trend.benchmark_above_200dma_days} sessions` : <AbsentValue reason={ov.regime.components.trend.reason} compact />}
                    </span>
                  </div>
                  <div className="flex w-full items-baseline gap-3 border-b border-solid border-rule py-1.5">
                    <span className="w-20 flex-none text-caption font-caption text-muted-font">Volatility</span>
                    <span className="grow shrink basis-0 text-body font-body text-default-font">
                      {ov.regime.components.volatility.realised_vol_20d_pct != null ? `20-day realised ${fmtPlainPct(ov.regime.components.volatility.realised_vol_20d_pct)}` : <AbsentValue reason={ov.regime.components.volatility.reason ?? "data_missing"} compact />}
                    </span>
                    <span className="text-figure font-figure text-subtext-color">
                      {ov.regime.components.volatility.percentile_3y != null ? `${Math.round(ov.regime.components.volatility.percentile_3y * 100)}th pct, 3y` : <AbsentValue reason={ov.regime.components.volatility.reason ?? "data_missing"} compact />}
                    </span>
                  </div>
                  <div className="flex w-full items-baseline gap-3 py-1.5">
                    <span className="w-20 flex-none text-caption font-caption text-muted-font">Breadth</span>
                    <span className="grow shrink basis-0 text-body font-body text-default-font">Nifty 500 above 50-day average</span>
                    <span className="text-figure font-figure text-subtext-color">
                      {ov.regime.components.breadth.pct_above_50dma != null ? `${Math.round(ov.regime.components.breadth.pct_above_50dma * 100)}%` : <AbsentValue reason={ov.regime.components.breadth.reason ?? "data_missing"} compact />}
                    </span>
                  </div>
                </div>

                {ov.regime.probabilities == null ? (
                  <div className="flex w-full items-start rounded-small bg-surface-raised px-3 py-2">
                    <span className="text-caption font-caption text-subtext-color">
                      Regime probabilities are not shown. No regime model has passed validation yet.
                    </span>
                  </div>
                ) : (
                  <div className="flex w-full gap-0.5">
                    <div className="h-2 basis-0 bg-bull-500" style={{ flexGrow: ov.regime.probabilities.risk_on }} />
                    <div className="h-2 basis-0 bg-neutral-signal" style={{ flexGrow: ov.regime.probabilities.choppy }} />
                    <div className="h-2 basis-0 bg-bear-500" style={{ flexGrow: ov.regime.probabilities.risk_off }} />
                  </div>
                )}
              </div>

              <div className="flex w-full flex-col items-start gap-2 border-t border-solid border-rule pt-4">
                <div className="flex w-full items-baseline">
                  <span className="grow shrink basis-0 text-caption font-caption text-subtext-color">Regime, last {ov.regime_history.length} sessions</span>
                  <span className="text-caption font-caption text-muted-font">
                    {regimeBullSince ? `Bullish since ${fmtSession(regimeBullSince)}` : `Latest: ${regimeLabel(ov.regime.label)}`}
                  </span>
                </div>
                <div className="flex h-5 w-full flex-none items-stretch gap-px">
                  {ov.regime_history.map((r, i) => (
                    <div
                      key={r.trade_date}
                      className={`flex grow basis-0 self-stretch ${REGIME_TINT[r.label] ?? "bg-rule-strong"} ${i === ov.regime_history.length - 1 ? "ring-1 ring-default-font" : ""}`}
                      title={`${fmtSession(r.trade_date)} · ${regimeLabel(r.label)} · probability not shown`}
                    />
                  ))}
                </div>
                <div className="flex w-full items-center">
                  <span className="grow shrink basis-0 text-caption font-caption text-muted-font">{ov.regime_history[0] ? fmtSession(ov.regime_history[0].trade_date) : ""}</span>
                  <span className="text-caption font-caption text-muted-font">Latest close</span>
                </div>
              </div>
            </>
          ) : null}
        </div>

        <div className="flex min-w-0 grow shrink basis-0 flex-col items-start px-6 py-5 mobile:basis-auto mobile:flex-none mobile:px-4">
          <div className="flex w-full items-baseline gap-3 pb-3 mobile:flex-wrap mobile:gap-1">
            <span className="grow shrink basis-0 text-heading-3 font-heading-3 text-default-font">Market evidence</span>
            <span className="text-caption font-caption text-muted-font">Provisional · counts, not a score</span>
          </div>

          {marketEv.status === "loading" ? <PanelSkeleton lines={6} className="px-0" /> : null}
          {marketEv.status === "error" ? <PanelError error={marketEv.error} onRetry={marketEv.retry} className="px-0" /> : null}
          {marketEv.status === "ok" ? (
            <>
              <StaleBanner meta={marketEv.meta} />
              <PartialNote meta={marketEv.meta} />
              <div className="flex w-full flex-col items-start gap-1.5 border-b border-solid border-rule pb-3">
                <CountBar pro={totals(marketEv.data.counts).pro} neutral={totals(marketEv.data.counts).neutral} con={totals(marketEv.data.counts).con} />
                <span className="text-figure font-figure text-subtext-color">
                  {totals(marketEv.data.counts).pro} for · {totals(marketEv.data.counts).neutral} neutral · {totals(marketEv.data.counts).con} against
                </span>
              </div>
              {marketEv.data.items.map((item, i) => (
                <EvidenceItemRow
                  key={item.evidence_id}
                  item={item}
                  expanded={openEvidence === item.evidence_id}
                  onToggle={() => setOpenEvidence(openEvidence === item.evidence_id ? null : item.evidence_id)}
                  last={i === marketEv.data.items.length - 1}
                />
              ))}
            </>
          ) : null}
        </div>
      </section>

      {/* Row: trend + indices */}
      <div className="flex w-full items-stretch gap-4 mobile:flex-col">
        <section className="flex min-w-0 grow shrink basis-0 flex-col items-start self-stretch rounded-medium bg-surface">
          <PanelHeader
            title="Market trend"
            meta="Nifty 500, daily close · simulated"
            actions={<Segmented options={RANGE_OPTIONS} selected={benchRange} onChange={setBenchRange} ariaLabel="Market trend range" />}
          />
          {bench.status === "loading" ? <PanelSkeleton lines={6} /> : null}
          {bench.status === "error" ? <PanelError error={bench.error} onRetry={bench.retry} /> : null}
          {bench.status === "ok" ? (
            <>
              <StaleBanner meta={bench.meta} />
              <PartialNote meta={bench.meta} />
              <TrendChartBody
                series={bench.data.series}
              />
            </>
          ) : null}
        </section>

        <section className="flex w-[380px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:basis-auto mobile:flex-none">
          <PanelHeader title="Major indices" meta="Close, vs prior close" />
          {overview.status === "loading" ? <PanelSkeleton lines={6} /> : null}
          {overview.status === "error" ? <PanelError error={overview.error} onRetry={overview.retry} /> : null}
          {overview.status === "ok" ? (
            <>
              {overview.meta.data_status === "stale" ? <StaleBanner meta={overview.meta} /> : null}
              <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2">
                <span className="grow shrink basis-0 text-caption font-caption text-muted-font">Index</span>
                <span className="w-16 flex-none text-caption font-caption text-muted-font mobile:hidden">5 days</span>
                <span className="w-20 flex-none text-right text-caption font-caption text-muted-font">Close</span>
                <span className="w-16 flex-none text-right text-caption font-caption text-muted-font">Chg</span>
              </div>
              {overview.data.indices.map((idx, i) => {
                const up = idx.change_1d_pct >= 0;
                return (
                  <div key={idx.index_id} className={`flex h-11 w-full flex-none items-center gap-3 px-4 hover:bg-surface-raised ${i === overview.data.indices.length - 1 ? "" : "border-b border-solid border-rule"}`}>
                    <div className="flex min-w-0 grow shrink basis-0 flex-col items-start">
                      <span className="truncate text-body-bold font-body-bold text-default-font">{idx.name}</span>
                      <span className="text-caption font-caption text-muted-font">{idx.venue ?? "NSE"}</span>
                    </div>
                    <div className="mobile:hidden">
                      <Sparkline values={idx.spark ?? synthSpark(idx.index_id, idx.change_5d_pct)} up={up} />
                    </div>
                    <span className="w-20 flex-none text-right text-figure font-figure text-default-font">{fmtPrice(idx.level)}</span>
                    <span className={`w-16 flex-none text-right text-figure font-figure ${up ? "text-bull-300" : "text-bear-300"}`}>{fmtPct(idx.change_1d_pct)}</span>
                  </div>
                );
              })}
            </>
          ) : null}
        </section>
      </div>

      {/* Row: sectors, breadth, volatility */}
      <div className="flex w-full items-stretch gap-4 mobile:flex-col">
        <section className="flex min-w-0 grow shrink basis-0 flex-col items-start self-stretch rounded-medium bg-surface">
          <PanelHeader
            title="Sector performance"
            meta="Size by constituent count · NSE sector indices"
            actions={<Segmented options={SECTOR_PERIODS} selected={sectorPeriod} onChange={setSectorPeriod} ariaLabel="Sector period" />}
          />
          {sectors.status === "loading" ? <PanelSkeleton lines={5} /> : null}
          {sectors.status === "error" ? <PanelError error={sectors.error} onRetry={sectors.retry} /> : null}
          {sectors.status === "ok" ? (
            <>
              <StaleBanner meta={sectors.meta} />
              <PartialNote meta={sectors.meta} />
              <SectorHeatmap sectors={sectors.data.sectors} onOpen={setOpenSector} />
              <div className="flex w-full items-center gap-1 px-4 pb-3">
                <span className="pr-2 text-caption font-caption text-muted-font">−1.5%</span>
                {["bg-bear-800", "bg-bear-900", "bg-surface-raised", "bg-bull-900", "bg-bull-800"].map((c) => (
                  <div key={c} className={`flex h-2 w-8 flex-none ${c}`} />
                ))}
                <span className="pl-2 text-caption font-caption text-muted-font">+1.5%</span>
              </div>
              <span className="px-4 pb-3 text-caption font-caption text-muted-font">
                Weights unavailable in prototype; area shows number of constituents. Click a tile to open the sector view.
              </span>
            </>
          ) : null}
        </section>

        <section className="flex w-[300px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none">
          <PanelHeader title="Market breadth" meta="Nifty 500" />
          {overview.status === "loading" ? <PanelSkeleton lines={4} /> : null}
          {overview.status === "error" ? <PanelError error={overview.error} onRetry={overview.retry} /> : null}
          {overview.status === "ok" ? (
            <>
              {overview.meta.data_status === "stale" ? <StaleBanner meta={overview.meta} /> : null}
              <div className="flex w-full flex-col items-start gap-4 px-4 py-4">
                <div className="flex w-full flex-col items-start gap-2">
                  <div className="flex h-3 w-full flex-none items-stretch gap-0.5">
                    <div className="flex basis-0 self-stretch bg-bull-500" style={{ flexGrow: overview.data.breadth.advancers }} />
                    <div className="flex basis-0 self-stretch bg-neutral-signal" style={{ flexGrow: overview.data.breadth.unchanged }} />
                    <div className="flex basis-0 self-stretch bg-bear-500" style={{ flexGrow: overview.data.breadth.decliners }} />
                  </div>
                  <div className="flex w-full items-baseline">
                    <span className="grow shrink basis-0 text-figure font-figure text-bull-300">{overview.data.breadth.advancers} up</span>
                    <span className="text-figure font-figure text-subtext-color">{overview.data.breadth.unchanged}</span>
                    <span className="grow shrink basis-0 text-right text-figure font-figure text-bear-300">{overview.data.breadth.decliners} down</span>
                  </div>
                </div>
                <div className="flex w-full flex-col items-start gap-1">
                  <span className="text-caption font-caption text-subtext-color">Advance–decline spread</span>
                  <Sparkline values={synthSpark("advdec", overview.data.breadth.advancers - overview.data.breadth.decliners, 16)} up className="h-12 w-full" width={260} height={48} />
                </div>
                <div className="flex w-full flex-col items-start border-t border-solid border-rule">
                  <StatRow label="Above 50-day avg" value={overview.data.breadth.pct_above_50dma != null ? `${Math.round(overview.data.breadth.pct_above_50dma * 100)}%` : undefined} reason={overview.data.breadth.pct_above_50dma_reason} />
                  <StatRow label="Above 200-day avg" value={overview.data.breadth.pct_above_200dma != null ? `${Math.round(overview.data.breadth.pct_above_200dma * 100)}%` : undefined} reason={overview.data.breadth.pct_above_200dma_reason} />
                </div>
              </div>
            </>
          ) : null}
        </section>

        <section className="flex w-[300px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none">
          <PanelHeader title="Volatility" meta="Nifty 500 realised" />
          {overview.status === "loading" ? <PanelSkeleton lines={4} /> : null}
          {overview.status === "error" ? <PanelError error={overview.error} onRetry={overview.retry} /> : null}
          {overview.status === "ok" ? (
            <>
              {overview.meta.data_status === "stale" ? <StaleBanner meta={overview.meta} /> : null}
              <div className="flex w-full flex-col items-start gap-4 px-4 py-4">
                <div className="flex w-full flex-col items-start gap-0.5">
                  <span className="text-figure-large font-figure-large text-default-font">
                    {overview.data.regime.components.volatility.realised_vol_20d_pct != null ? fmtPlainPct(overview.data.regime.components.volatility.realised_vol_20d_pct) : <AbsentValue reason={overview.data.regime.components.volatility.reason ?? "data_missing"} />}
                  </span>
                  <span className="text-caption font-caption text-subtext-color">
                    20-day, annualised
                    {overview.data.regime.components.volatility.percentile_3y != null ? ` · ${Math.round(overview.data.regime.components.volatility.percentile_3y * 100)}th percentile, 3 years` : ""}
                  </span>
                </div>
                <div className="flex w-full flex-col items-start gap-1">
                  <span className="text-caption font-caption text-subtext-color">Recent path (simulated)</span>
                  <Sparkline values={wavy("vol", overview.data.regime.components.volatility.realised_vol_20d_pct ?? 12)} up={false} className="h-12 w-full" width={260} height={48} />
                </div>
                <div className="flex w-full flex-col items-start border-t border-solid border-rule">
                  <StatRow label="20-day realised" value={overview.data.regime.components.volatility.realised_vol_20d_pct != null ? fmtPlainPct(overview.data.regime.components.volatility.realised_vol_20d_pct) : undefined} reason={overview.data.regime.components.volatility.reason} />
                  <StatRow label="3-year percentile" value={overview.data.regime.components.volatility.percentile_3y != null ? `${Math.round(overview.data.regime.components.volatility.percentile_3y * 100)}th` : undefined} reason={overview.data.regime.components.volatility.reason} />
                  {overview.data.india_vix.value == null ? (
                    <>
                      <div className="flex w-full items-center gap-2 py-1.5">
                        <span className="grow shrink basis-0 text-body font-body text-subtext-color">India VIX</span>
                        <SignalBadge text="Unavailable" signal="neutral" />
                      </div>
                      <span className="text-caption font-caption text-muted-font">Not available yet · {reasonText(overview.data.india_vix.reason ?? "source_not_available").toLowerCase()}</span>
                    </>
                  ) : (
                    <StatRow label="India VIX" value={overview.data.india_vix.value.toFixed(2)} />
                  )}
                </div>
              </div>
            </>
          ) : null}
        </section>
      </div>

      {/* Row: watchlist + developments */}
      <div className="flex w-full items-stretch gap-4 mobile:flex-col">
        <section className="flex min-w-0 grow shrink basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
          <PanelHeader
            title="Watchlist"
            meta={`Saved in this browser · ${symbols.length} ${symbols.length === 1 ? "name" : "names"}`}
            actions={
              <Link href="/watchlist" className="rounded-small px-2 py-1 text-caption font-caption text-subtext-color underline hover:text-default-font">
                Open watchlist
              </Link>
            }
          />
          {symbols.length === 0 ? (
            <UnavailableBox
              title="Your watchlist is empty"
              note="Open a stock page and choose Add to watchlist to save it in this browser."
              reason={null}
              className="m-4 w-auto self-stretch"
            >
              <Link href="/stocks/TCS" className="text-caption font-caption text-subtext-color underline hover:text-default-font">
                Open Stock Intelligence — TCS
              </Link>
            </UnavailableBox>
          ) : watch.status === "loading" ? (
            <PanelSkeleton lines={5} />
          ) : watch.status === "error" ? (
            <PanelError error={watch.error} onRetry={watch.retry} />
          ) : watch.status === "ok" ? (
            <>
              <StaleBanner meta={watch.meta} />
              <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2">
                <span className="min-w-0 grow shrink basis-0 text-caption font-caption text-muted-font">Name</span>
                <span className="w-20 flex-none text-right text-caption font-caption text-muted-font mobile:w-[68px]">Close ₹</span>
                <span className="w-16 flex-none text-right text-caption font-caption text-muted-font">Chg</span>
                <span className="w-16 flex-none text-caption font-caption text-muted-font mobile:hidden">5 days</span>
                <span className="w-32 flex-none text-caption font-caption text-muted-font mobile:w-16">For / against</span>
                <span className="w-44 flex-none text-caption font-caption text-muted-font mobile:hidden">Note</span>
              </div>
              {watch.data.map((s, i) => (
                <WatchRow key={s.symbol} s={s} last={i === watch.data.length - 1} />
              ))}
            </>
          ) : null}
        </section>

        <section className="flex w-[440px] flex-none flex-col items-start rounded-medium bg-surface mobile:h-auto mobile:w-full mobile:basis-auto mobile:flex-none">
          <PanelHeader title="Developments" meta="Exchange announcements" />
          {developments.status === "loading" ? <PanelSkeleton lines={2} /> : null}
          {developments.status === "error" ? <PanelError error={developments.error} onRetry={developments.retry} /> : null}
          {developments.status === "ok" ? (
            <div className="flex w-full grow basis-0 flex-col items-start justify-center gap-2 px-6 py-10 mobile:basis-auto mobile:flex-none">
              <SignalBadge text="Unavailable" signal="neutral" />
              <span className="text-body-bold font-body-bold text-default-font">Developments are not available in the prototype.</span>
              <span className="text-caption font-caption text-subtext-color">
                {developments.data.note ?? "Exchange announcement ingestion runs before the public beta. Items will be tagged with the evidence they affect."}
              </span>
            </div>
          ) : null}
        </section>
      </div>
    </AppShell>
  );
}

function StatRow({ label, value, reason }: { label: string; value?: string; reason?: string | null }) {
  return (
    <div className="flex w-full items-center py-1.5">
      <span className="grow shrink basis-0 text-body font-body text-subtext-color">{label}</span>
      {value != null ? <span className="text-figure font-figure text-default-font">{value}</span> : <AbsentValue reason={reason ?? "data_missing"} compact />}
    </div>
  );
}

function TrendChartBody({ series }: { series: BenchmarkPoint[] }) {
  if (!series.length) return <PanelSkeleton lines={4} />;
  const last = series[series.length - 1];
  const prev = series[series.length - 2];
  const chg = prev ? ((last.close - prev.close) / prev.close) * 100 : 0;
  const points = prev ? last.close - prev.close : 0;
  const lines: LineSeries[] = [
    { key: "close", label: "Close", values: series.map((p) => p.close), stroke: "rgb(231 233 235)", strokeWidth: 1.75 },
    { key: "sma50", label: "50-day", values: series.map((p) => p.sma50), stroke: "rgb(201 162 39)", strokeWidth: 1.5 },
    { key: "sma200", label: "200-day", values: series.map((p) => p.sma200), stroke: "rgb(133 141 149)", strokeWidth: 1.5 },
  ];
  const bands = regimeBands(series);
  return (
    <div className="flex w-full flex-col gap-2 px-4 pb-4 pt-3">
      <div className="flex w-full flex-wrap items-baseline gap-x-5 gap-y-1">
        <span className="text-figure-large font-figure-large text-default-font">{fmtPrice(last.close)}</span>
        <span className={`text-figure font-figure ${chg >= 0 ? "text-bull-300" : "text-bear-300"}`}>
          {chg >= 0 ? "+" : ""}
          {points.toFixed(2)} ({fmtPct(chg)})
        </span>
        <div className="flex grow shrink basis-0 flex-wrap items-center justify-end gap-4 mobile:justify-start">
          <LegendItem swatch="bg-default-font h-0.5" label="Close" />
          <LegendItem swatch="bg-[#c9a227] h-0.5" label="50-day" />
          <LegendItem swatch="bg-muted-font h-0.5" label="200-day" />
          <LegendItem swatch="bg-bull-900 h-2.5" label="Regime (rule)" />
        </div>
      </div>
      <LineChart
        dates={series.map((p) => p.trade_date)}
        series={lines}
        bands={bands}
        ariaLabel="Nifty 500 daily close with 50-day and 200-day moving averages and regime shading"
        readout={(i) => {
          const p = series[i];
          if (!p) return null;
          const pPrev = i > 0 ? series[i - 1] : null;
          const c = pPrev ? ((p.close - pPrev.close) / pPrev.close) * 100 : 0;
          return (
            <>
              <span className="text-figure font-figure text-default-font">{fmtDateShort(p.trade_date + "T10:00:00Z")}</span>
              <span className="text-figure font-figure text-subtext-color">Close {fmtPrice(p.close)}</span>
              {pPrev ? <span className={`text-figure font-figure ${c >= 0 ? "text-bull-300" : "text-bear-300"}`}>{fmtPct(c)}</span> : null}
              <span className="text-figure font-figure text-subtext-color">50D {p.sma50 != null ? fmtPrice(p.sma50) : "—"}</span>
              <span className="text-figure font-figure text-subtext-color">200D {p.sma200 != null ? fmtPrice(p.sma200) : "—"}</span>
              <span className={`grow basis-0 text-right text-caption font-caption ${p.regime_label.includes("bull") ? "text-bull-300" : p.regime_label.includes("bear") ? "text-bear-300" : "text-subtext-color"} mobile:text-left`}>
                Regime (rule): {REGIME_SHORT[p.regime_label] ?? p.regime_label}
              </span>
            </>
          );
        }}
      />
      <span className="text-caption font-caption text-muted-font">
        Simulated series. Shaded bands show the rule-based regime; overlays come from the API series and are not recomputed in the browser.
      </span>
    </div>
  );
}

function LegendItem({ swatch, label }: { swatch: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`flex w-3 flex-none ${swatch}`} />
      <span className="text-caption font-caption text-subtext-color">{label}</span>
    </div>
  );
}

function SectorHeatmap({ sectors, onOpen }: { sectors: SectorSummary[]; onOpen: (id: string) => void }) {
  const sorted = [...sectors].sort((a, b) => b.constituents_count - a.constituents_count);
  const cols: SectorSummary[][] = [[], [], [], []];
  sorted.forEach((s, i) => {
    if (i === 0) cols[0].push(s);
    else if (i < 3) cols[1].push(s);
    else if (i < 5) cols[2].push(s);
    else cols[3].push(s);
  });
  const colWidths = ["w-[27%]", "w-[21%]", "w-[21%]", "min-w-0 grow shrink basis-0"];
  const rest = cols[3];
  const halfA = rest.filter((_, i) => i % 2 === 0);
  const halfB = rest.filter((_, i) => i % 2 === 1);
  const tile = (s: SectorSummary, small = false, className = "") => {
    const ch = s.change_pct;
    return (
      <button
        key={s.sector_id}
        type="button"
        onClick={() => onOpen(s.sector_id)}
        title={`${s.name} · ${ch != null ? fmtPct(ch) : reasonText(s.change_pct_reason)} · ${s.constituents_count} constituents · advancers ${s.advancers ?? "—"} / decliners ${s.decliners ?? "—"}`}
        className={`flex w-full flex-col items-start justify-between rounded-small px-3 py-2 text-left hover:outline hover:outline-1 hover:outline-default-font ${tintForChange(ch)} ${small ? "px-2 py-1" : ""} mobile:h-14 mobile:min-h-14 mobile:w-full mobile:grow-0 mobile:basis-auto ${className}`}
      >
        <span className={`${small ? "text-caption font-caption" : "text-body-bold font-body-bold"} text-default-font`}>{s.name}</span>
        <span className={`${small ? "text-caption font-caption" : "text-figure-large font-figure-large"} text-default-font`}>
          {ch != null ? fmtPct(ch) : reasonText(s.change_pct_reason)}
        </span>
      </button>
    );
  };
  return (
    <div className="flex h-[248px] w-full flex-none items-stretch gap-0.5 px-4 py-4 mobile:h-auto mobile:flex-col">
      {cols.map((col, ci) => {
        if (!col.length) return null;
        if (ci < 3) {
          return (
            <div key={ci} className={`flex ${colWidths[ci]} flex-none flex-col gap-0.5 self-stretch mobile:w-full`}>
              {col.map((s) => (
                <div key={s.sector_id} className="flex min-h-0 grow basis-0 flex-col mobile:grow-0 mobile:basis-auto">
                  {tile(s)}
                </div>
              ))}
            </div>
          );
        }
        return (
          <div key={ci} className="flex min-w-0 grow shrink basis-0 flex-col gap-0.5 self-stretch mobile:w-full">
            <div className="flex min-h-0 grow basis-0 flex-col gap-0.5 mobile:grow-0 mobile:basis-auto">
              <div className="flex min-h-0 grow basis-0 flex-col gap-0.5 self-stretch mobile:grow-0 mobile:basis-auto">
                {halfA.map((s) => (
                  <div key={s.sector_id} className="flex min-h-0 grow basis-0 flex-col mobile:grow-0 mobile:basis-auto">
                    {tile(s, true, "grow")}
                  </div>
                ))}
              </div>
              <div className="flex min-h-0 grow basis-0 flex-col gap-0.5 self-stretch mobile:grow-0 mobile:basis-auto">
                {halfB.map((s) => (
                  <div key={s.sector_id} className="flex min-h-0 grow basis-0 flex-col mobile:grow-0 mobile:basis-auto">
                    {tile(s, true, "grow")}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WatchRow({ s, last }: { s: SummaryData; last: boolean }) {
  const close = s.price.close;
  const chg = s.price.change_1d_pct;
  const up = (chg ?? 0) >= 0;
  const t = totals(s.evidence_summary);
  const note = s.price.trade_status === "no_trade" ? `No trade on latest session · last traded ${s.price.last_traded_session ? fmtSession(s.price.last_traded_session) : "—"}` : t.pro > t.con + 2 ? "More for than against" : t.con > t.pro + 2 ? "More against than for" : "Evidence evenly split";
  const spark = synthSpark(s.symbol, s.price.change_5d_pct ?? 0, 8);
  return (
    <Link href={`/stocks/${s.symbol}`} className={`flex h-11 w-full flex-none items-center gap-3 px-4 hover:bg-surface-raised ${last ? "" : "border-b border-solid border-rule"}`}>
      <span className="min-w-0 grow shrink basis-0 truncate text-body-bold font-body-bold text-default-font">{s.symbol}</span>
      <span className="w-20 flex-none text-right text-figure font-figure text-default-font mobile:w-[68px]">{close != null ? fmtPrice(close) : "—"}</span>
      <span className={`w-16 flex-none text-right text-figure font-figure ${up ? "text-bull-300" : "text-bear-300"}`}>{fmtPct(chg)}</span>
      <div className="flex-none mobile:hidden">
        <Sparkline values={spark} up={up} />
      </div>
      <div className="flex w-32 flex-none flex-col items-start gap-1 mobile:w-16">
        <CountBar pro={t.pro} neutral={t.neutral} con={t.con} className="h-1.5 gap-px" />
        <span className="text-figure font-figure text-subtext-color">{t.pro} / {t.con}</span>
      </div>
      <span className="w-44 flex-none truncate text-caption font-caption text-subtext-color mobile:hidden">{note}</span>
    </Link>
  );
}

export default MarketOverviewPage;
