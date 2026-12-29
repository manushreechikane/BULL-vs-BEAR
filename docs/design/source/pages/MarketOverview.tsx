"use client";
/*
 * Market Overview — design reference exported from Subframe (page 34e3fbe4-cacd-416d-a837-a12d536b9d24).
 * Aligned with API contract v0.1 and decisions D-17..D-25 (provisional evidence counts, no score,
 * rule-based regime label, Nifty 500 benchmark, unavailable states).
 * Static design code: React + Tailwind using the tokens in ../../theme.css. All figures are sample data.
 * Repeated rows are factored into small helpers; classes and copy match the design.
 */

import { PanelHeader } from "@/ui/components/PanelHeader";
import { SidebarItem } from "@/ui/components/SidebarItem";
import { SignalBadge } from "@/ui/components/SignalBadge";

type Signal = "bull" | "bear" | "neutral";

// Full class names (not interpolated) so Tailwind can detect them.
const BR = "bg-bear-800", NE = "bg-rule-strong", BU = "bg-bull-800", BS = "bg-bull-500";
const REGIME_STRIP = [
  BR, BR, BR, NE, NE, BU, BU, BU, BU, BU,
  BU, BU, NE, NE, BR, BR, BR, BR, NE, NE,
  NE, NE, NE, NE, NE, NE, NE, NE, NE, NE,
  NE, NE, BU, BU, BU, BS, BS, BS, BS, BS,
];

function Segmented({ items, selected }: { items: string[]; selected: string }) {
  return (
    <div className="flex items-center rounded-medium border border-solid border-rule px-0.5 py-0.5">
      {items.map((i) => (
        <span
          key={i}
          className={
            i === selected
              ? "text-figure font-figure text-default-font rounded-small bg-surface-hover px-2 py-0.5"
              : "text-figure font-figure text-muted-font rounded-small px-2 py-0.5 hover:text-default-font"
          }
        >
          {i}
        </span>
      ))}
    </div>
  );
}

/** Stacked for / neutral / against count bar. Counts come from the API; never a score. */
function CountBar({ pro, neutral, con, className = "h-2 gap-0.5" }: { pro: number; neutral: number; con: number; className?: string }) {
  return (
    <div className={`flex w-full flex-none items-stretch ${className}`}>
      <div className="flex self-stretch basis-0 bg-bull-500" style={{ flexGrow: pro }} />
      <div className="flex self-stretch basis-0 bg-neutral-signal" style={{ flexGrow: neutral }} />
      <div className="flex self-stretch basis-0 bg-bear-500" style={{ flexGrow: con }} />
    </div>
  );
}

function RegimeComponent({ label, text, value, last = false }: { label: string; text: string; value: string; last?: boolean }) {
  return (
    <div className={`flex w-full gap-3 py-1.5 items-baseline ${last ? "" : "border-b border-solid border-rule"}`}>
      <span className="w-20 flex-none text-caption font-caption text-muted-font">{label}</span>
      <span className="grow shrink-0 basis-0 text-body font-body text-default-font">{text}</span>
      <span className="text-figure font-figure text-subtext-color">{value}</span>
    </div>
  );
}

/** Evidence item: direction, title, detail, provenance. No score, no weight (D-18). */
function EvidenceItem({ badge, signal, title, detail, source = "NSE bhavcopy · 28 Dec", last = false }: {
  badge: string; signal: Signal; title: string; detail: string; source?: string; last?: boolean;
}) {
  return (
    <div className={`flex w-full items-start gap-3 px-2 py-2 hover:bg-surface-raised ${last ? "" : "border-b border-solid border-rule"}`}>
      <div className="flex w-[72px] flex-none items-center pt-0.5"><SignalBadge text={badge} signal={signal} /></div>
      <div className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start gap-0.5">
        <span className="text-body-bold font-body-bold text-default-font">{title}</span>
        <span className="text-caption font-caption text-subtext-color">{detail}</span>
      </div>
      <span className="text-caption font-caption text-muted-font mobile:hidden">{source}</span>
    </div>
  );
}

function IndexRow({ name, venue, close, chg, d, bull, last = false }: { name: string; venue: string; close: string; chg: string; d: string; bull: boolean; last?: boolean }) {
  return (
    <div className={`flex h-11 w-full flex-none items-center gap-3 px-4 hover:bg-surface-raised ${last ? "" : "border-b border-solid border-rule"}`}>
      <div className="flex grow shrink-0 basis-0 flex-col items-start">
        <span className="text-body-bold font-body-bold text-default-font">{name}</span>
        <span className="text-caption font-caption text-muted-font">{venue}</span>
      </div>
      <svg className="h-5 w-16 flex-none" viewBox="0 0 64 20" preserveAspectRatio="none">
        <path d={d} fill="none" stroke={bull ? "rgb(47 179 122)" : "rgb(224 72 78)"} strokeWidth="1.5" />
      </svg>
      <span className="w-20 flex-none text-figure font-figure text-default-font text-right">{close}</span>
      <span className={`w-16 flex-none text-figure font-figure text-right ${bull ? "text-bull-300" : "text-bear-300"}`}>{chg}</span>
    </div>
  );
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex w-full items-center py-1.5">
      <span className="grow shrink-0 basis-0 text-body font-body text-subtext-color">{label}</span>
      <span className="text-figure font-figure text-default-font">{value}</span>
    </div>
  );
}

function Tile({ name, value, tint, className = "" }: { name: string; value: string; tint: string; className?: string }) {
  return (
    <div className={`flex w-full flex-col items-start rounded-small px-3 hover:outline hover:outline-1 hover:outline-default-font ${tint} ${className}`}>
      <span className="text-body-bold font-body-bold text-default-font">{name}</span>
      <span className="text-figure font-figure text-default-font">{value}</span>
    </div>
  );
}

function SmallTile({ name, value, tint }: { name: string; value: string; tint: string }) {
  return (
    <div className={`flex w-full flex-col items-start justify-center rounded-small px-2 grow basis-0 hover:outline hover:outline-1 hover:outline-default-font ${tint}`}>
      <span className="text-caption font-caption text-default-font">{name}</span>
      <span className="text-caption font-caption text-default-font">{value}</span>
    </div>
  );
}

function WatchRow({ ticker, close, chg, d, pro, neutral, con, note, last = false }: {
  ticker: string; close: string; chg: string; d: string; pro: number; neutral: number; con: number; note: string; last?: boolean;
}) {
  const up = !chg.startsWith("−");
  return (
    <div className={`flex h-11 w-full flex-none items-center gap-3 px-4 cursor-pointer hover:bg-surface-raised ${last ? "" : "border-b border-solid border-rule"}`}>
      <span className="min-w-0 whitespace-nowrap text-body-bold font-body-bold text-default-font grow shrink basis-0 truncate">{ticker}</span>
      <span className="w-20 flex-none text-figure font-figure text-default-font text-right mobile:w-[68px]">{close}</span>
      <span className={`w-16 flex-none text-figure font-figure text-right ${up ? "text-bull-300" : "text-bear-300"}`}>{chg}</span>
      <svg className="h-5 w-16 flex-none mobile:hidden" viewBox="0 0 64 20" preserveAspectRatio="none">
        <path d={d} fill="none" stroke={up ? "rgb(47 179 122)" : "rgb(224 72 78)"} strokeWidth="1.5" />
      </svg>
      <div className="flex w-32 flex-none flex-col items-start gap-1 mobile:w-16">
        <CountBar pro={pro} neutral={neutral} con={con} className="h-1.5 gap-px" />
        <span className="text-figure font-figure text-subtext-color">{pro} / {con}</span>
      </div>
      <span className="w-44 flex-none whitespace-nowrap text-caption font-caption text-subtext-color truncate mobile:hidden">{note}</span>
    </div>
  );
}

function MarketOverview() {
  return (
    <div className="flex h-full w-full items-start bg-page-background mobile:h-auto mobile:flex-col">
      {/* Sidebar — primary nav per D-22 (12) */}
      <aside className="flex w-56 flex-none flex-col items-start self-stretch border-r border-solid border-rule bg-page-background mobile:flex-row mobile:items-center mobile:w-full mobile:basis-auto mobile:h-auto mobile:border-r-0 mobile:border-b">
        <div className="flex w-full items-center gap-2 px-5 py-5 mobile:flex-none mobile:px-4 mobile:py-3">
          <svg className="text-[18px] text-default-font" width="1em" height="1em" viewBox="0 0 24 24">
            <path d="m3 15 6-6 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M3 20h18" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span className="whitespace-nowrap text-heading-3 font-heading-3 text-default-font">Bear vs Bull</span>
        </div>
        <div className="flex w-full flex-col items-start gap-0.5 px-2 mobile:hidden">
          <span className="text-caption font-caption text-muted-font px-3 pb-1 pt-2">Navigate</span>
          <SidebarItem label="Overview" selected={true} />
          {/* On click: go to Stock Intelligence — TCS */}
          <SidebarItem label="Stock Intelligence" />
          <SidebarItem label="Watchlist" meta="6" />
        </div>
      </aside>

      <main className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch mobile:flex-none mobile:basis-auto">
        {/* Top bar */}
        <header className="flex h-14 w-full flex-none items-center gap-4 border-b border-solid border-rule px-6 mobile:flex-wrap mobile:px-4 mobile:py-3 mobile:h-auto">
          <div className="flex grow shrink-0 basis-0 gap-3 items-baseline">
            <span className="text-heading-2 font-heading-2 text-default-font">Market overview</span>
            <span className="text-caption font-caption text-muted-font mobile:hidden">NSE · as of close, Mon 28 Dec 2026</span>
          </div>
          <div className="flex h-8 w-72 flex-none items-center gap-2 rounded-medium border border-solid border-rule bg-surface px-3 focus-within:border-focus mobile:w-full">
            <svg className="text-[14px] text-muted-font" width="1em" height="1em" viewBox="0 0 24 24">
              <ellipse cx="11" cy="11" rx="6.5" ry="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m16 16 5 5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            <input className="grow shrink-0 basis-0 bg-transparent text-body font-body text-default-font outline-none placeholder:text-muted-font" placeholder="Search ticker or company" type="text" />
            <span className="text-caption font-caption text-muted-font rounded-small border border-solid border-rule px-1">/</span>
          </div>
          <div className="flex flex-none items-center gap-2 rounded-small border border-solid border-rule-strong px-2 py-1">
            <span className="text-caption font-caption text-subtext-color">Sample data, not live</span>
          </div>
        </header>

        <div className="flex w-full flex-col items-start gap-4 px-6 py-5 mobile:px-3 mobile:py-3">
          {/* Regime + market evidence — /v1/market/overview, /v1/market/evidence */}
          <section className="flex w-full rounded-medium bg-surface items-stretch mobile:flex-col">
            <div className="flex w-[400px] flex-none flex-col items-start gap-5 self-stretch border-r border-solid border-rule px-6 py-5 mobile:px-4 mobile:w-full mobile:basis-auto mobile:h-auto mobile:border-r-0 mobile:border-b">
              <div className="flex w-full items-center gap-2">
                <span className="grow shrink-0 basis-0 text-body font-body text-subtext-color">Market regime model</span>
                <Segmented items={["1D", "5D", "1M"]} selected="5D" />
              </div>
              <div className="flex flex-col items-start gap-2">
                {/* Display label for regime.label = weak_bull */}
                <span className="text-display font-display text-default-font mobile:text-heading-2 mobile:font-heading-2">Moderately bullish</span>
                <span className="text-body font-body text-subtext-color">Rule-based regime label. Computed from data up to the 28 Dec close.</span>
              </div>
              <div className="flex w-full flex-col items-start gap-2">
                <div className="flex w-full flex-col items-start border-t border-solid border-rule">
                  <RegimeComponent label="Trend" text="Nifty 500 above its 200-day average" value="41 sessions" />
                  <RegimeComponent label="Volatility" text="20-day realised 11.8%" value="34th pct, 3y" />
                  <RegimeComponent label="Breadth" text="Nifty 500 above 50-day average" value="58%" last />
                </div>
                {/* Label-only state: regime.probabilities is null (model_not_accepted) */}
                <div className="flex w-full items-start rounded-small bg-surface-raised px-3 py-2">
                  <span className="text-caption font-caption text-subtext-color">Regime probabilities are not shown. No regime model has passed validation yet.</span>
                </div>
              </div>
              <div className="flex w-full flex-col items-start gap-2 border-t border-solid border-rule pt-4">
                <div className="flex w-full items-baseline">
                  <span className="grow shrink-0 basis-0 text-caption font-caption text-subtext-color">Regime, last 40 sessions</span>
                  <span className="text-caption font-caption text-muted-font">Bullish since 17 Dec</span>
                </div>
                <div className="flex h-5 w-full flex-none gap-px items-stretch">
                  {REGIME_STRIP.map((c, i) => (
                    <div key={i} className={`flex self-stretch grow basis-0 ${c}`} />
                  ))}
                </div>
                <div className="flex w-full items-center">
                  <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font">2 Nov</span>
                  <span className="text-caption font-caption text-muted-font">Today</span>
                </div>
              </div>
            </div>

            <div className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start px-6 py-5 mobile:flex-none mobile:px-4 mobile:basis-auto">
              <div className="flex w-full gap-3 pb-3 items-baseline mobile:flex-wrap mobile:gap-1">
                <span className="grow shrink-0 basis-0 text-heading-3 font-heading-3 text-default-font">Market evidence</span>
                <span className="text-caption font-caption text-muted-font">Provisional · counts, not a score</span>
              </div>
              <div className="flex w-full flex-col items-start gap-1.5 border-b border-solid border-rule pb-3">
                <CountBar pro={4} neutral={1} con={2} />
                <span className="text-figure font-figure text-subtext-color">4 for · 1 neutral · 2 against</span>
              </div>
              {/* Expanded evidence item */}
              <div className="flex w-full flex-col items-start gap-2 rounded-small bg-surface-raised px-2 py-2">
                <div className="flex w-full items-start gap-3">
                  <div className="flex w-[72px] flex-none items-center pt-0.5"><SignalBadge text="For" signal="bull" /></div>
                  <div className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start gap-0.5">
                    <span className="text-body-bold font-body-bold text-default-font">Breadth</span>
                    <span className="text-caption font-caption text-subtext-color">58% of Nifty 500 above 50-day average</span>
                  </div>
                  <span className="text-caption font-caption text-muted-font mobile:hidden">NSE bhavcopy · 28 Dec</span>
                </div>
                <div className="flex w-full flex-wrap items-start pl-[84px] gap-x-6 gap-y-2 mobile:p-0">
                  <div className="flex flex-col items-start gap-0.5">
                    <span className="text-caption font-caption text-muted-font">Source</span>
                    <span className="text-caption font-caption text-default-font">NSE bhavcopy, Nifty 500 point-in-time members</span>
                  </div>
                  <div className="flex flex-col items-start gap-0.5">
                    <span className="text-caption font-caption text-muted-font">As of</span>
                    <span className="text-caption font-caption text-default-font">28 Dec 2026 close</span>
                  </div>
                  <div className="flex flex-col items-start gap-0.5">
                    <span className="text-caption font-caption text-muted-font">Method</span>
                    <span className="text-caption font-caption text-default-font">Share of members with close above their 50-session average</span>
                  </div>
                  <span className="text-caption font-caption text-subtext-color underline">View formula and inputs</span>
                </div>
              </div>
              <EvidenceItem badge="For" signal="bull" title="Trend" detail="Nifty 500 above 200-day average for 41 sessions" />
              <EvidenceItem badge="For" signal="bull" title="Volatility" detail="20-day realised 11.8%, 34th percentile" />
              <EvidenceItem badge="For" signal="bull" title="Advance–decline" detail="312 advancers vs 171 decliners" />
              <EvidenceItem badge="Neutral" signal="neutral" title="Sectors" detail="7 of 11 NSE sector indices up today" />
              <EvidenceItem badge="Against" signal="bear" title="Mid and small caps lag" detail="Nifty Midcap 100 and Smallcap 100 down over 5 sessions" />
              <EvidenceItem badge="Against" signal="bear" title="Benchmark, 21 sessions" detail="Nifty 500 down 0.85% over 21 sessions" last />
            </div>
          </section>

          {/* Row: trend + indices */}
          <div className="flex w-full gap-4 items-stretch mobile:flex-col">
            <section className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch rounded-medium bg-surface">
              {/* /v1/market/benchmark/prices?index=NIFTY500 — overlays drawn from API series */}
              <PanelHeader title="Market trend" meta="Nifty 500, daily close" actions={<Segmented items={["1M", "3M", "6M", "1Y", "5Y"]} selected="6M" />} />
              <div className="flex w-full flex-wrap px-4 pt-3 items-baseline gap-x-5 gap-y-1">
                <span className="text-figure-large font-figure-large text-default-font">22,890.45</span>
                <span className="text-figure font-figure text-bull-300">+95.70 (+0.42%)</span>
                <div className="flex grow shrink-0 basis-0 items-center justify-end gap-4 mobile:justify-start">
                  <div className="flex items-center gap-1.5"><div className="flex h-0.5 w-3 flex-none bg-default-font" /><span className="text-caption font-caption text-subtext-color">Close</span></div>
                  <div className="flex items-center gap-1.5"><div className="flex h-0.5 w-3 flex-none bg-[#c9a227]" /><span className="text-caption font-caption text-subtext-color">50-day</span></div>
                  <div className="flex items-center gap-1.5"><div className="flex h-0.5 w-3 flex-none bg-muted-font" /><span className="text-caption font-caption text-subtext-color">200-day</span></div>
                  <div className="flex items-center gap-1.5"><div className="flex h-2.5 w-3 flex-none bg-bull-900" /><span className="text-caption font-caption text-subtext-color">Regime (rule)</span></div>
                </div>
              </div>
              <div className="flex w-full flex-col items-start gap-1 px-4 pt-3 pb-4">
                <div className="flex w-full flex-wrap items-center rounded-small bg-surface-raised px-2 py-1 gap-x-4 gap-y-1 mobile:gap-x-3">
                  <span className="text-figure font-figure text-default-font">Fri 18 Dec</span>
                  <span className="text-figure font-figure text-subtext-color">Close 22,740.10</span>
                  <span className="text-figure font-figure text-bull-300">+0.38%</span>
                  <span className="text-figure font-figure text-subtext-color">50D 22,415.40</span>
                  <span className="text-figure font-figure text-subtext-color">200D 21,880.75</span>
                  <span className="grow shrink-0 basis-0 text-caption font-caption text-bull-300 text-right mobile:text-left">Regime (rule): weak bull</span>
                </div>
                <div className="flex w-full gap-2 items-stretch">
                  <svg className="h-[220px] min-w-0 grow shrink-0 basis-0" viewBox="0 0 800 240" preserveAspectRatio="none">
                    <rect x="0" y="0" width="140" height="240" fill="rgb(17 38 29)" />
                    <rect x="200" y="0" width="140" height="240" fill="rgb(42 20 22)" />
                    <rect x="660" y="0" width="140" height="240" fill="rgb(17 38 29)" />
                    <path d="M0 40 L800 40 M0 90 L800 90 M0 140 L800 140 M0 190 L800 190" stroke="rgb(38 42 46)" strokeWidth="1" />
                    <path d="M0 196 L100 192 L200 188 L300 182 L400 174 L500 165 L600 156 L700 146 L800 138" fill="none" stroke="rgb(133 141 149)" strokeWidth="1.5" />
                    <path d="M0 178 L80 170 L160 166 L240 170 L320 168 L400 156 L480 140 L560 124 L640 110 L720 96 L800 88" fill="none" stroke="rgb(201 162 39)" strokeWidth="1.5" />
                    <path d="M0 170 L20 175 L40 168 L60 160 L80 165 L100 158 L120 150 L140 155 L160 162 L180 170 L200 178 L220 185 L240 180 L260 172 L280 165 L300 160 L320 152 L340 148 L360 140 L380 145 L400 138 L420 130 L440 126 L460 132 L480 124 L500 118 L520 112 L540 116 L560 108 L580 100 L600 104 L620 96 L640 90 L660 94 L680 86 L700 80 L720 84 L740 76 L760 70 L780 66 L800 62" fill="none" stroke="rgb(231 233 235)" strokeWidth="1.75" />
                    <path d="M700 0 L700 240 M0 80 L800 80" stroke="rgb(161 168 175)" strokeWidth="1" strokeDasharray="3 3" />
                    <ellipse cx="700" cy="80" rx="4" ry="4" fill="rgb(12 13 14)" stroke="rgb(231 233 235)" strokeWidth="1.5" />
                  </svg>
                  <div className="flex w-12 flex-none flex-col items-end justify-between self-stretch py-7">
                    {["23,400", "22,800", "22,200", "21,600"].map((v) => (
                      <span key={v} className="text-caption font-caption text-muted-font">{v}</span>
                    ))}
                  </div>
                </div>
                <div className="flex w-full items-center pr-14">
                  {["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m) => (
                    <span key={m} className="grow shrink-0 basis-0 text-caption font-caption text-muted-font">{m}</span>
                  ))}
                </div>
              </div>
            </section>

            <section className="flex w-[380px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none mobile:basis-auto">
              <PanelHeader title="Major indices" meta="Close, vs prior close" />
              <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2">
                <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font">Index</span>
                <span className="w-16 flex-none text-caption font-caption text-muted-font">5 days</span>
                <span className="w-20 flex-none text-caption font-caption text-muted-font text-right">Close</span>
                <span className="w-16 flex-none text-caption font-caption text-muted-font text-right">Chg</span>
              </div>
              <IndexRow name="Nifty 50" venue="NSE" close="24,812.35" chg="+0.60%" d="M0 14 L16 12 L32 13 L48 8 L64 5" bull />
              <IndexRow name="Nifty 500" venue="NSE · benchmark" close="22,890.45" chg="+0.42%" d="M0 14 L16 13 L32 12 L48 9 L64 7" bull />
              <IndexRow name="Nifty Bank" venue="NSE" close="53,920.65" chg="+0.82%" d="M0 15 L16 12 L32 13 L48 7 L64 4" bull />
              <IndexRow name="Nifty IT" venue="NSE" close="41,870.90" chg="+1.24%" d="M0 16 L16 13 L32 11 L48 8 L64 3" bull />
              <IndexRow name="Nifty Midcap 100" venue="NSE" close="57,310.40" chg="−0.28%" d="M0 7 L16 8 L32 10 L48 11 L64 13" bull={false} />
              <IndexRow name="Nifty Smallcap 100" venue="NSE" close="18,205.15" chg="−0.52%" d="M0 6 L16 8 L32 9 L48 12 L64 14" bull={false} last />
            </section>
          </div>

          {/* Row: sectors, breadth, volatility */}
          <div className="flex w-full gap-4 items-stretch mobile:flex-col">
            <section className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch rounded-medium bg-surface">
              {/* /v1/market/sectors — tile area = constituents_count while weight_pct is null */}
              <PanelHeader title="Sector performance" meta="Size by constituent count · NSE sector indices" actions={<Segmented items={["1D", "1W", "1M"]} selected="1D" />} />
              <div className="flex h-[232px] w-full flex-none gap-0.5 px-4 py-4 items-stretch mobile:h-auto mobile:flex-col">
                <div className="flex w-[27%] flex-none flex-col items-start justify-between self-stretch rounded-small bg-bull-800 px-3 py-3 hover:outline hover:outline-1 hover:outline-default-font mobile:h-20 mobile:w-full">
                  <span className="text-body-bold font-body-bold text-default-font">Nifty Financial Services</span>
                  <span className="text-figure-large font-figure-large text-default-font">+1.02%</span>
                </div>
                <div className="flex w-[21%] flex-none flex-col gap-0.5 self-stretch items-stretch mobile:w-full">
                  <Tile name="Nifty IT" value="+0.48%" tint="bg-bull-900" className="justify-between py-3 grow-[54] basis-0 mobile:h-14" />
                  <Tile name="Nifty Energy" value="−0.22%" tint="bg-bear-900" className="justify-between py-3 grow-[46] basis-0 mobile:h-14" />
                </div>
                <div className="flex w-[21%] flex-none flex-col gap-0.5 self-stretch items-stretch mobile:w-full">
                  <Tile name="Nifty Auto" value="+0.86%" tint="bg-bull-800" className="justify-between py-3 grow-[52] basis-0 mobile:h-14" />
                  <Tile name="Nifty FMCG" value="+0.34%" tint="bg-bull-900" className="justify-between py-3 grow-[48] basis-0 mobile:h-14" />
                </div>
                <div className="flex min-w-0 grow shrink-0 basis-0 flex-col gap-0.5 self-stretch items-stretch">
                  <Tile name="Nifty Infrastructure" value="+0.31%" tint="bg-bull-900" className="justify-center grow-[34] basis-0 mobile:h-14" />
                  <Tile name="Nifty Pharma" value="−0.41%" tint="bg-bear-900" className="justify-center grow-[26] basis-0 mobile:h-14" />
                  <div className="flex w-full gap-0.5 grow-[40] basis-0 items-stretch mobile:h-24">
                    <div className="flex grow shrink-0 basis-0 flex-col gap-0.5 self-stretch items-stretch">
                      <SmallTile name="Nifty Metal" value="−1.24%" tint="bg-bear-800" />
                      <SmallTile name="Nifty Realty" value="+0.05%" tint="bg-surface-raised" />
                    </div>
                    <div className="flex grow shrink-0 basis-0 flex-col gap-0.5 self-stretch items-stretch">
                      <SmallTile name="Nifty PSE" value="−0.18%" tint="bg-bear-900" />
                      <SmallTile name="Nifty Media" value="+0.22%" tint="bg-bull-900" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex w-full items-center gap-1 px-4 pb-3">
                <span className="text-caption font-caption text-muted-font pr-2">−1.5%</span>
                {["bg-bear-800", "bg-bear-900", "bg-surface-raised", "bg-bull-900", "bg-bull-800"].map((c) => (
                  <div key={c} className={`flex h-2 w-8 flex-none ${c}`} />
                ))}
                <span className="text-caption font-caption text-muted-font pl-2">+1.5%</span>
              </div>
              <span className="text-caption font-caption text-muted-font px-4 pb-3">Weights unavailable in prototype; area shows number of constituents. Click a tile to open the sector view.</span>
            </section>

            <section className="flex w-[300px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none">
              <PanelHeader title="Market breadth" meta="Nifty 500" />
              <div className="flex w-full flex-col items-start gap-4 px-4 py-4">
                <div className="flex w-full flex-col items-start gap-2">
                  <div className="flex h-3 w-full flex-none gap-0.5 items-stretch">
                    <div className="flex self-stretch bg-bull-500 grow-[312] basis-0" />
                    <div className="flex self-stretch bg-neutral-signal grow-[17] basis-0" />
                    <div className="flex self-stretch bg-bear-500 grow-[171] basis-0" />
                  </div>
                  <div className="flex w-full items-baseline">
                    <span className="grow shrink-0 basis-0 text-figure font-figure text-bull-300">312 up</span>
                    <span className="text-figure font-figure text-subtext-color">17</span>
                    <span className="grow shrink-0 basis-0 text-figure font-figure text-bear-300 text-right">171 down</span>
                  </div>
                </div>
                <div className="flex w-full flex-col items-start gap-1">
                  <span className="text-caption font-caption text-subtext-color">Advance–decline line, 30 days</span>
                  <svg className="h-12 w-full" viewBox="0 0 260 48" preserveAspectRatio="none">
                    <path d="M0 30 L260 30" stroke="rgb(53 58 64)" strokeWidth="1" strokeDasharray="2 3" />
                    <path d="M0 36 L20 38 L40 34 L60 35 L80 30 L100 32 L120 28 L140 26 L160 27 L180 22 L200 18 L220 19 L240 14 L260 10" fill="none" stroke="rgb(47 179 122)" strokeWidth="1.5" />
                  </svg>
                </div>
                <div className="flex w-full flex-col items-start border-t border-solid border-rule">
                  <StatRow label="Above 50-day avg" value="58%" />
                  <StatRow label="Above 200-day avg" value="63%" />
                  <StatRow label="52-week highs / lows" value="38 / 11" />
                </div>
              </div>
            </section>

            <section className="flex w-[300px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none">
              <PanelHeader title="Volatility" meta="Nifty 500 realised" />
              <div className="flex w-full flex-col items-start gap-4 px-4 py-4">
                <div className="flex w-full flex-col items-start gap-0.5">
                  <span className="text-figure-large font-figure-large text-default-font">11.8%</span>
                  <span className="text-caption font-caption text-subtext-color">20-day, annualised · 34th percentile, 3 years</span>
                </div>
                <div className="flex w-full flex-col items-start gap-1">
                  <span className="text-caption font-caption text-subtext-color">1 year, shaded band is the middle 50% of 3-year range</span>
                  <svg className="h-12 w-full" viewBox="0 0 260 48" preserveAspectRatio="none">
                    <rect x="0" y="20" width="260" height="18" fill="rgb(27 30 33)" />
                    <path d="M0 30 L20 28 L40 32 L60 26 L80 10 L90 4 L100 14 L120 22 L140 27 L160 24 L180 30 L200 22 L220 26 L240 29 L260 31" fill="none" stroke="rgb(231 233 235)" strokeWidth="1.5" />
                  </svg>
                </div>
                <div className="flex w-full flex-col items-start border-t border-solid border-rule">
                  <StatRow label="20-day realised" value="11.8%" />
                  <StatRow label="3-year percentile" value="34th" />
                  {/* Partial state: india_vix is null (source_not_available) */}
                  <div className="flex w-full items-center gap-2 py-1.5">
                    <span className="grow shrink-0 basis-0 text-body font-body text-subtext-color">India VIX</span>
                    <SignalBadge text="Unavailable" signal="neutral" />
                  </div>
                  <span className="text-caption font-caption text-muted-font">Not available yet · source not verified</span>
                </div>
              </div>
            </section>
          </div>

          {/* Row: watchlist + developments */}
          <div className="flex w-full gap-4 items-stretch mobile:flex-col">
            <section className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              {/* Browser storage bvb.watchlist.v1; counts from /v1/stocks/{symbol}/summary */}
              <PanelHeader
                title="Watchlist"
                meta="Saved in this browser · 6 names"
                actions={<span className="text-caption font-caption text-subtext-color underline rounded-small px-2 py-1 hover:text-default-font">Open watchlist</span>}
              />
              <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2">
                <span className="min-w-0 text-caption font-caption text-muted-font grow shrink basis-0">Name</span>
                <span className="w-20 flex-none text-caption font-caption text-muted-font text-right mobile:w-[68px]">Close ₹</span>
                <span className="w-16 flex-none text-caption font-caption text-muted-font text-right">Chg</span>
                <span className="w-16 flex-none text-caption font-caption text-muted-font mobile:hidden">5 days</span>
                <span className="w-32 flex-none text-caption font-caption text-muted-font mobile:w-16">For / against</span>
                <span className="w-44 flex-none text-caption font-caption text-muted-font mobile:hidden">Note</span>
              </div>
              {/* On click: go to Stock Intelligence — TCS */}
              <WatchRow ticker="TCS" close="4,120.50" chg="+0.52%" d="M0 15 L16 13 L32 12 L48 8 L64 5" pro={12} neutral={3} con={7} note="Q3 results 9 Jan" />
              <WatchRow ticker="RELIANCE" close="1,312.40" chg="+0.38%" d="M0 10 L16 12 L32 9 L48 11 L64 9" pro={8} neutral={4} con={8} note="Evidence evenly split" />
              <WatchRow ticker="HDFCBANK" close="1,846.75" chg="+0.94%" d="M0 14 L16 11 L32 12 L48 9 L64 7" pro={10} neutral={2} con={5} note="Deposit growth steady" />
              <WatchRow ticker="INFY" close="1,968.20" chg="+1.36%" d="M0 15 L16 14 L32 10 L48 8 L64 4" pro={9} neutral={3} con={6} note="Q3 results 15 Jan" />
              <WatchRow ticker="ITC" close="452.85" chg="−1.08%" d="M0 5 L16 7 L32 9 L48 12 L64 15" pro={5} neutral={2} con={10} note="More against than for since 24 Dec" />
              <WatchRow ticker="SUNPHARMA" close="1,792.30" chg="−0.44%" d="M0 9 L16 8 L32 11 L48 10 L64 12" pro={4} neutral={6} con={5} note="Fundamentals not in pilot" last />
            </section>

            <section className="flex w-[440px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none mobile:basis-auto mobile:h-auto">
              {/* /v1/market/developments returns not_available_in_prototype */}
              <PanelHeader title="Developments" meta="Exchange announcements" />
              <div className="flex w-full grow shrink-0 basis-0 flex-col items-start justify-center gap-2 px-6 py-10 mobile:flex-none mobile:basis-auto">
                <SignalBadge text="Unavailable" signal="neutral" />
                <span className="text-body-bold font-body-bold text-default-font">Developments are not available in the prototype.</span>
                <span className="text-caption font-caption text-subtext-color">Exchange announcement ingestion runs before the public beta. Items will be tagged with the evidence they affect.</span>
              </div>
            </section>
          </div>

          <footer className="flex w-full items-start gap-4 border-t border-solid border-rule pt-3 mobile:flex-col mobile:gap-1">
            <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font mobile:basis-auto">
              Sample data for design review. Educational research tool, not investment advice. Not registered with SEBI. Evidence is shown as provisional counts; no numeric score is computed.
            </span>
            <span className="text-caption font-caption text-muted-font">Data: NSE bhavcopy, end of day · Regime rule v1</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default MarketOverview;
