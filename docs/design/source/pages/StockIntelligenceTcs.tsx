"use client";
/*
 * Stock Intelligence — TCS — design reference exported from Subframe (page cef551a4-5abd-4eb5-8f5e-26e006274fe0).
 * Aligned with API contract v0.1 and decisions D-17..D-25: provisional evidence counts by family (no score),
 * evidence rows with direction / family / source / as-of, forecast split into probability, interval,
 * uncertainty and historical reliability, contract risk fields, log-odds explainability, rule-based invalidation.
 * Static design code: React + Tailwind using the tokens in ../../theme.css. All figures are sample data.
 * Repeated rows are factored into small helpers; classes and copy match the design.
 */

import React from "react";
import { PanelHeader } from "@/ui/components/PanelHeader";
import { SidebarItem } from "@/ui/components/SidebarItem";
import { SignalBadge } from "@/ui/components/SignalBadge";

type Signal = "bull" | "bear" | "neutral";

const TEXT: Record<Signal, string> = {
  bull: "text-bull-300",
  bear: "text-bear-300",
  neutral: "text-default-font",
};
const BAR: Record<Signal, string> = {
  bull: "bg-bull-500",
  bear: "bg-bear-500",
  neutral: "bg-subtext-color",
};

const SECTION_GROW =
  "flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:min-w-0 mobile:basis-auto";
const SECTION_SIDE =
  "flex w-[380px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none mobile:basis-auto mobile:h-auto";
const ROW = "flex w-full gap-4 items-stretch mobile:flex-col";

/* ---------- small primitives ---------- */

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

/** For / neutral / against bar. Segment widths are proportional to counts. */
function CountBar({ f, n, a, className }: { f: number; n: number; a: number; className: string }) {
  return (
    <div className={`flex gap-px items-stretch ${className}`}>
      {f > 0 && <div className="flex items-start self-stretch bg-bull-500 basis-0" style={{ flexGrow: f }} />}
      {n > 0 && <div className="flex items-start self-stretch bg-neutral-signal basis-0" style={{ flexGrow: n }} />}
      {a > 0 && <div className="flex items-start self-stretch bg-bear-500 basis-0" style={{ flexGrow: a }} />}
    </div>
  );
}

function HeaderStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-start gap-0.5 flex-none whitespace-nowrap">
      <span className="text-caption font-caption text-muted-font">{label}</span>
      <span className="text-figure font-figure text-default-font">{value}</span>
    </div>
  );
}

function OverlayChip({ label, swatch, active = true }: { label: string; swatch?: string; active?: boolean }) {
  return active ? (
    <div className="flex items-center gap-1.5 rounded-small border border-solid border-rule-strong bg-surface-raised px-2 py-0.5">
      {swatch && <div className={`flex flex-none items-start ${swatch}`} />}
      <span className="text-caption font-caption text-default-font">{label}</span>
    </div>
  ) : (
    <div className="flex items-center gap-1.5 rounded-small border border-solid border-rule px-2 py-0.5 hover:border-rule-strong">
      <span className="text-caption font-caption text-muted-font">{label}</span>
    </div>
  );
}

function Caption({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`text-caption font-caption text-muted-font ${className}`}>{children}</span>;
}

/* ---------- evidence ---------- */

function FamilyRow({ family, f, n, a }: { family: string; f: number; n: number; a: number }) {
  return (
    <div className="flex w-full items-center gap-3">
      <span className="w-24 flex-none text-body font-body text-default-font">{family}</span>
      <CountBar f={f} n={n} a={a} className="h-2 grow shrink-0 basis-0" />
      <div className="flex w-20 flex-none items-center justify-end gap-1.5">
        <span className="text-figure font-figure text-bull-300">{f}</span>
        <span className="text-figure font-figure text-muted-font">·</span>
        <span className="text-figure font-figure text-subtext-color">{n}</span>
        <span className="text-figure font-figure text-muted-font">·</span>
        <span className="text-figure font-figure text-bear-300">{a}</span>
      </div>
    </div>
  );
}

/** Evidence row: ID, claim, detail, family badge (direction via colour), source and as-of. */
function EvidenceRow(props: {
  id: string;
  title: string;
  detail: string;
  family: string;
  signal: Signal;
  source: string;
  last?: boolean;
}) {
  return (
    <div
      className={`flex w-full items-start gap-3 px-4 py-3 hover:bg-surface-raised ${
        props.last ? "" : "border-b border-solid border-rule"
      }`}
    >
      <span className="w-7 flex-none text-figure font-figure text-muted-font">{props.id}</span>
      <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1">
        <span className="text-body-bold font-body-bold text-default-font">{props.title}</span>
        <span className="text-body font-body text-subtext-color">{props.detail}</span>
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <SignalBadge text={props.family} signal={props.signal} />
          <Caption>{props.source}</Caption>
        </div>
      </div>
    </div>
  );
}

/* ---------- forecast ---------- */

function HorizonLabel({ name, sessions }: { name: string; sessions: string }) {
  return (
    <div className="flex w-24 flex-none flex-col items-start">
      <span className="text-body-bold font-body-bold text-default-font">{name}</span>
      <Caption>{sessions}</Caption>
    </div>
  );
}

function UnavailableHorizon({ name, sessions, reason }: { name: string; sessions: string; reason: string }) {
  return (
    <div className="flex w-full items-center gap-4 border-b border-solid border-rule px-4 py-3">
      <HorizonLabel name={name} sessions={sessions} />
      <div className="flex grow shrink-0 basis-0 items-center gap-2">
        <SignalBadge text="Unavailable" signal="neutral" />
        <span className="text-body font-body text-subtext-color">{reason}</span>
      </div>
    </div>
  );
}

/* ---------- risk / technical / fundamentals ---------- */

function RiskRow({ label, value, note, signal = "neutral" }: { label: string; value: string; note: string; signal?: Signal }) {
  return (
    <div className="flex w-full items-center py-1.5">
      <span className="grow shrink-0 basis-0 text-body font-body text-subtext-color">{label}</span>
      <span className={`text-figure font-figure ${TEXT[signal]}`}>{value}</span>
      <span className="w-28 flex-none text-caption font-caption text-muted-font text-right">{note}</span>
    </div>
  );
}

function GroupLabel({ children, first = false }: { children: React.ReactNode; first?: boolean }) {
  return <Caption className={first ? "pb-1 pt-2" : "pb-1 pt-3"}>{children}</Caption>;
}

function TechRow({ label, value, note, signal = "neutral", last = false }: {
  label: string; value: string; note: string; signal?: Signal; last?: boolean;
}) {
  return (
    <div className={`flex w-full items-center gap-3 py-1.5 ${last ? "" : "border-b border-solid border-rule"}`}>
      <span className="w-28 flex-none text-body font-body text-default-font">{label}</span>
      <span className={`w-24 flex-none text-figure font-figure ${TEXT[signal]}`}>{value}</span>
      <span className="grow shrink-0 basis-0 text-caption font-caption text-subtext-color">{note}</span>
    </div>
  );
}

/** Fundamentals row: value, sector percentile bar (bear colour where higher = worse), own 5-year percentile. */
function FundRow({ label, value, pct, own, signal }: {
  label: string; value: string; pct: number; own: string; signal: Signal;
}) {
  return (
    <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2.5">
      <span className="grow shrink-0 basis-0 text-body font-body text-default-font">{label}</span>
      <span className="w-14 flex-none text-figure font-figure text-default-font text-right">{value}</span>
      <div className="flex w-24 flex-none items-center gap-2">
        <div className="flex h-1.5 grow shrink-0 basis-0 items-start bg-rule-strong">
          <div className={`flex items-start h-full flex-none ${BAR[signal]}`} style={{ width: `${pct}%` }} />
        </div>
        <span className="w-8 flex-none text-caption font-caption text-subtext-color text-right">{ordinal(pct)}</span>
      </div>
      <span className="w-12 flex-none text-figure font-figure text-muted-font text-right">{own}</span>
    </div>
  );
}

function ordinal(n: number) {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${s}`;
}

function EventRow({ date, title, kind }: { date: string; title: string; kind: string }) {
  return (
    <div className="flex w-full items-start gap-3 border-b border-solid border-rule px-4 py-3">
      <span className="w-20 flex-none text-figure font-figure text-muted-font">{date}</span>
      <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1">
        <span className="text-body font-body text-default-font">{title}</span>
        <SignalBadge text={kind} signal="neutral" />
      </div>
    </div>
  );
}

/* ---------- explainability ---------- */

/** Centred log-odds bar. `width` is % of one half-axis. */
function ContributionRow({ family, value, width, signal }: {
  family: string; value: string; width: number; signal: "bull" | "bear";
}) {
  const fill = <div className={`flex items-start h-full flex-none ${BAR[signal]}`} style={{ width: `${width}%` }} />;
  return (
    <div className="flex h-7 w-full flex-none items-center gap-3">
      <span className="w-24 flex-none text-body font-body text-default-font">{family}</span>
      <div className="flex grow shrink-0 basis-0 items-center h-full">
        <div className="flex h-3 grow shrink-0 basis-0 items-start justify-end">{signal === "bear" && fill}</div>
        <div className="flex h-5 w-px flex-none items-start bg-rule-strong" />
        <div className="flex h-3 grow shrink-0 basis-0 items-start">{signal === "bull" && fill}</div>
      </div>
      <span className={`w-14 flex-none text-figure font-figure text-right ${TEXT[signal]}`}>{value}</span>
    </div>
  );
}

function FeatureRow({ label, value, signal }: { label: string; value: string; signal: "bull" | "bear" }) {
  return (
    <div className="flex w-full items-center gap-3 border-t border-solid border-rule py-1.5">
      <span className="grow shrink-0 basis-0 text-body font-body text-default-font">{label}</span>
      <span className={`text-figure font-figure ${TEXT[signal]}`}>{value}</span>
    </div>
  );
}

function InvalidationItem({ text, tag }: { text: string; tag: string }) {
  return (
    <div className="flex w-full flex-col items-start gap-1.5 rounded-small bg-surface-raised px-3 py-2.5">
      <span className="text-body font-body text-default-font">{text}</span>
      <SignalBadge text={tag} signal="neutral" />
    </div>
  );
}

/* ---------- chart (static illustration) ---------- */

const GRID_Y = [20, 70, 120, 170, 220];
const PRICE_PATH =
  "M0 145 L20 150 L40 140 L60 155 L80 165 L100 175 L120 185 L140 195 L160 210 L180 222 L200 230 L220 226 L240 215 L260 200 L280 190 L300 178 L320 168 L340 150 L360 140 L380 125 L400 118 L420 110 L440 96 L460 84 L480 70 L500 55 L520 40 L540 30 L560 17 L580 30 L600 48 L620 72 L640 96 L660 100 L680 92 L700 88 L720 100 L740 96 L760 94 L780 84 L800 74";
const SMA50_PATH = "M0 150 L80 150 L160 175 L240 205 L320 200 L400 160 L480 115 L560 70 L640 60 L720 92 L800 106";
const SMA200_PATH = "M0 140 L200 155 L400 168 L600 160 L800 150";
// Volume bars: [y, height]; bar at index 15 (x=600) is the results-day spike.
const VOLUME: [number, number][] = [
  [24, 16], [20, 20], [26, 14], [18, 22], [10, 30], [6, 34], [16, 24], [22, 18], [24, 16], [20, 20],
  [22, 18], [18, 22], [16, 24], [14, 26], [12, 28], [2, 38], [14, 26], [22, 18], [20, 20], [18, 22],
];

function PriceChart() {
  return (
    <div className="flex w-full flex-col items-start gap-1 px-4 pt-3 pb-4">
      {/* Crosshair readout for the hovered session */}
      <div className="flex w-full items-center gap-4 rounded-small bg-surface-raised px-2 py-1 mobile:flex-wrap mobile:gap-x-3">
        <span className="text-figure font-figure text-default-font">Thu 10 Dec</span>
        <span className="text-figure font-figure text-subtext-color">O 4,060</span>
        <span className="text-figure font-figure text-subtext-color">H 4,118</span>
        <span className="text-figure font-figure text-subtext-color">L 4,041</span>
        <span className="text-figure font-figure text-default-font">C 4,102.40</span>
        <span className="text-figure font-figure text-subtext-color">Vol 2.1 M</span>
      </div>
      <div className="flex w-full gap-2 items-stretch">
        <div className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-1 self-stretch">
          <svg className="h-[240px] w-full" viewBox="0 0 800 240" preserveAspectRatio="none">
            {GRID_Y.map((y) => (
              <path key={y} d={`M0 ${y} L800 ${y}`} stroke="rgb(38 42 46)" strokeWidth="1" />
            ))}
            <path d={SMA200_PATH} fill="none" stroke="rgb(133 141 149)" strokeWidth="1.5" />
            <path d={SMA50_PATH} fill="none" stroke="rgb(201 162 39)" strokeWidth="1.5" />
            <path d={PRICE_PATH} fill="none" stroke="rgb(231 233 235)" strokeWidth="1.75" />
            <path d="M760 0 L760 240" stroke="rgb(161 168 175)" strokeWidth="1" strokeDasharray="3 3" />
            <path d="M0 94 L800 94" stroke="rgb(161 168 175)" strokeWidth="1" strokeDasharray="3 3" />
            <ellipse cx="760" cy="94" rx="4" ry="4" fill="rgb(12 13 14)" stroke="rgb(231 233 235)" strokeWidth="1.5" />
            {/* Event markers: Q2 results, dividend ex-date */}
            <rect x="615" y="230" width="8" height="8" fill="rgb(161 168 175)" />
            <rect x="630" y="230" width="8" height="8" fill="rgb(161 168 175)" />
          </svg>
          <svg className="h-10 w-full" viewBox="0 0 800 40" preserveAspectRatio="none">
            {VOLUME.map(([y, h], i) => (
              <rect key={i} x={i * 40} y={y} width="30" height={h} fill={i === 15 ? "rgb(90 96 104)" : "rgb(53 58 64)"} />
            ))}
          </svg>
        </div>
        <div className="flex w-12 flex-none flex-col items-end justify-between self-stretch pt-3 pb-[52px]">
          {["4,400", "4,200", "4,000", "3,800", "3,600"].map((v) => (
            <Caption key={v}>{v}</Caption>
          ))}
        </div>
      </div>
      <div className="flex w-full items-center pr-14">
        {["Jan", "Mar", "May", "Jul", "Sep", "Nov"].map((m) => (
          <Caption key={m} className="grow shrink-0 basis-0">{m}</Caption>
        ))}
      </div>
      <div className="flex w-full flex-wrap items-center gap-4 pt-1">
        {["Q2 FY27 results, 9 Oct", "Interim dividend ex-date, 16 Oct"].map((e) => (
          <div key={e} className="flex items-center gap-1.5">
            <div className="flex h-2 w-2 flex-none items-start bg-subtext-color" />
            <span className="text-caption font-caption text-subtext-color">{e}</span>
          </div>
        ))}
        <Caption className="grow shrink-0 basis-0 text-right mobile:text-left">Source: NSE bhavcopy, end of day</Caption>
      </div>
    </div>
  );
}

/* ---------- page ---------- */

function StockIntelligenceTcs() {
  return (
    <div className="flex h-full w-full items-start bg-page-background mobile:h-auto mobile:flex-col">
      {/* Sidebar */}
      <aside className="flex w-56 flex-none flex-col items-start self-stretch border-r border-solid border-rule bg-page-background mobile:flex-row mobile:items-center mobile:w-full mobile:basis-auto mobile:h-auto mobile:border-r-0 mobile:border-b">
        <div className="flex w-full items-center gap-2 px-5 py-5 mobile:px-4 mobile:py-3 mobile:flex-none mobile:w-auto">
          <svg className="text-[18px] text-default-font" width="1em" height="1em" viewBox="0 0 24 24">
            <path d="m3 15 6-6 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M3 20h18" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span className="whitespace-nowrap text-heading-3 font-heading-3 text-default-font">Bear vs Bull</span>
        </div>
        <div className="flex w-full flex-col items-start gap-0.5 px-2 mobile:hidden">
          <Caption className="px-3 pb-1 pt-2">Navigate</Caption>
          {/* On click: go to Market Overview */}
          <SidebarItem label="Overview" meta="" />
          <SidebarItem label="Stock Intelligence" meta="" selected={true} />
          <SidebarItem label="Watchlist" meta="6" />
        </div>
      </aside>

      <main className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start self-stretch mobile:min-w-0 mobile:flex-none mobile:basis-auto">
        {/* Top bar */}
        <header className="flex h-14 w-full flex-none items-center gap-4 border-b border-solid border-rule px-6 mobile:flex-wrap mobile:px-4 mobile:py-3 mobile:h-auto">
          <div className="flex grow shrink-0 basis-0 gap-3 items-baseline mobile:flex-wrap mobile:gap-1">
            <span className="text-heading-2 font-heading-2 text-default-font">Tata Consultancy Services</span>
            <Caption>NSE: TCS · IT services · as of close, Mon 28 Dec 2026</Caption>
          </div>
          <div className="flex h-8 w-72 flex-none items-center gap-2 rounded-medium border border-solid border-rule bg-surface px-3 focus-within:border-focus mobile:w-full">
            <svg className="text-[14px] text-muted-font" width="1em" height="1em" viewBox="0 0 24 24">
              <ellipse cx="11" cy="11" rx="6.5" ry="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m16 16 5 5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            <input
              className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-muted-font"
              placeholder="Search NSE ticker or company"
              type="text"
            />
            <Caption className="rounded-small border border-solid border-rule px-1">/</Caption>
          </div>
          <div className="flex items-center gap-2 rounded-small border border-solid border-rule-strong px-2 py-1 flex-none">
            <span className="text-caption font-caption text-subtext-color">Sample data, not live</span>
          </div>
        </header>

        <div className="flex w-full flex-col items-start gap-4 px-6 py-5 mobile:px-3 mobile:py-3">
          {/* Stock overview strip */}
          <section className="flex w-full items-center gap-8 rounded-medium bg-surface px-6 py-4 mobile:flex-col mobile:items-start mobile:gap-4 mobile:px-4">
            <div className="flex flex-col items-start gap-1.5 flex-none">
              <div className="flex gap-3 items-baseline">
                <span className="text-figure-large font-figure-large text-default-font">₹4,120.50</span>
                <span className="text-figure font-figure text-bull-300">+21.30 (+0.52%)</span>
              </div>
              <div className="flex items-center gap-2">
                <Caption>Evidence:</Caption>
                <span className="text-figure font-figure text-bull-300">12 for</span>
                <span className="text-figure font-figure text-bear-300">7 against</span>
                <span className="text-figure font-figure text-subtext-color">3 neutral</span>
              </div>
              <CountBar f={12} n={3} a={7} className="h-1.5 w-44 flex-none" />
            </div>
            <div className="flex min-w-[0px] grow shrink-0 basis-0 flex-wrap items-start border-l border-solid border-rule pl-6 gap-x-6 gap-y-3 mobile:min-w-0 mobile:flex-none mobile:gap-4 mobile:px-0 mobile:py-0 mobile:basis-auto mobile:border-l-0">
              <HeaderStat label="Market cap" value="₹14.9 L cr" />
              <div className="flex w-44 flex-none flex-col items-start gap-1">
                <Caption>52-week range</Caption>
                <div className="flex h-1 w-full flex-none items-center bg-rule-strong">
                  <div className="flex h-1 items-start bg-subtext-color w-[66%] flex-none" />
                  <div className="flex h-3 w-0.5 flex-none items-start bg-default-font" />
                </div>
                <div className="flex w-full items-center">
                  <Caption className="grow shrink-0 basis-0">3,560</Caption>
                  <Caption>4,410</Caption>
                </div>
              </div>
              <HeaderStat label="Delivery" value="41%" />
              <HeaderStat label="P/E" value="31.4" />
              <HeaderStat label="Beta vs Nifty 500" value="0.86" />
              <Caption className="grow shrink-0 basis-0">Prices adjusted for dividends and splits</Caption>
            </div>
            <div className="flex items-center gap-2 flex-none">
              <span className="text-body font-body text-default-font rounded-medium border border-solid border-rule-strong px-3 py-1.5 hover:bg-surface-hover">
                Add to watchlist
              </span>
              <span className="text-body font-body text-default-font rounded-medium border border-solid border-rule-strong px-3 py-1.5 hover:bg-surface-hover">
                Compare
              </span>
            </div>
          </section>

          {/* Price chart + evidence summary */}
          <div className={ROW}>
            <section className={SECTION_GROW}>
              <PanelHeader
                title="Price"
                meta="Daily, adjusted for corporate actions"
                actions={<Segmented items={["1M", "3M", "6M", "1Y", "5Y"]} selected="1Y" />}
              />
              <div className="flex w-full flex-wrap items-center gap-2 px-4 pt-3">
                <Caption>Overlays</Caption>
                <OverlayChip label="SMA 50" swatch="h-0.5 w-3 bg-[#c9a227]" />
                <OverlayChip label="SMA 200" swatch="h-0.5 w-3 bg-muted-font" />
                <OverlayChip label="Bollinger 20, 2" active={false} />
                <OverlayChip label="Volume" swatch="h-2.5 w-1.5 bg-rule-strong" />
                <OverlayChip label="Events" swatch="h-2 w-2 bg-subtext-color" />
              </div>
              <PriceChart />
            </section>

            <section className={SECTION_SIDE}>
              <PanelHeader title="Evidence summary" meta="Provisional" />
              <div className="flex w-full flex-col items-start gap-4 px-4 py-4">
                <span className="text-body font-body text-subtext-color">
                  Evidence summary only. Numeric weighting is not validated and is not shown.
                </span>
                <div className="flex w-full items-center gap-3 border-b border-solid border-rule pb-2">
                  <Caption className="w-24 flex-none">Family</Caption>
                  <Caption className="grow shrink-0 basis-0">For · neutral · against</Caption>
                </div>
                <div className="flex w-full flex-col items-start gap-3">
                  {/* FamilyRow(f, n, a) — bar segments are drawn for / neutral / against */}
                  <FamilyRow family="Technical" f={5} n={2} a={3} />
                  <FamilyRow family="Fundamental" f={4} n={1} a={1} />
                  <FamilyRow family="Risk" f={1} n={0} a={2} />
                  <FamilyRow family="Market" f={2} n={0} a={1} />
                  <div className="flex w-full items-center gap-3">
                    <span className="w-24 flex-none text-body font-body text-muted-font">News</span>
                    <Caption className="grow shrink-0 basis-0">Not available in prototype</Caption>
                  </div>
                </div>
                {/* Risk conflict banner — from contract `risk_conflict`; shown separately from evidence */}
                <div className="flex w-full items-start gap-3 rounded-small border border-solid border-rule-strong bg-surface-raised px-3 py-2.5">
                  <div className="flex h-2 w-2 flex-none items-start bg-neutral-signal mt-1.5" />
                  <div className="flex grow shrink-0 basis-0 flex-col items-start gap-0.5">
                    <span className="text-body-bold font-body-bold text-default-font">Risk conflict: none</span>
                    <span className="text-caption font-caption text-subtext-color">
                      Strong bullish evidence with top-decile risk would show here. Shown separately from the evidence.
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Bull case vs bear case */}
          <div className={ROW}>
            <section className={SECTION_GROW}>
              <PanelHeader
                title="Bull case"
                meta="Evidence for"
                actions={<span className="text-figure font-figure text-bull-300">4 of 12 shown</span>}
              />
              <EvidenceRow id="E1" title="Margins lead the sector" signal="bull" family="Fundamental"
                detail="Operating margin 24.6%, 88th percentile among IT services peers and above its own 5-year median of 24.1%."
                source="FY26 annual report · as of 28 Dec" />
              <EvidenceRow id="E2" title="Price above both trend averages" signal="bull" family="Technical"
                detail="Close ₹4,120.50 is above the SMA 50 (₹4,088.2) and the SMA 200 (₹3,912.6)."
                source="NSE bhavcopy, adjusted · as of 28 Dec" />
              <EvidenceRow id="E3" title="High return on capital" signal="bull" family="Fundamental"
                detail="ROCE 58%, 95th percentile among IT services peers."
                source="FY26 annual report · as of 28 Dec" />
              <EvidenceRow id="E4" title="Ahead of the Nifty 500" signal="bull" family="Market"
                detail="21-session return is 0.6% above the Nifty 500."
                source="NSE bhavcopy and index file · as of 28 Dec" last />
            </section>
            <section className={SECTION_GROW}>
              <PanelHeader
                title="Bear case"
                meta="Evidence against"
                actions={<span className="text-figure font-figure text-bear-300">4 of 7 shown</span>}
              />
              <EvidenceRow id="E5" title="Valuation above its own history" signal="bear" family="Fundamental"
                detail="P/E of 31.4 is in the 82nd percentile of its own 5-year history and the 64th percentile of IT services peers."
                source="NSE bhavcopy, TTM EPS from filings · as of 28 Dec" />
              <EvidenceRow id="E6" title="Revenue growth is slowing" signal="bear" family="Fundamental"
                detail="Revenue grew 6.8% YoY, below its own 5-year median of 9.1%."
                source="FY26 annual report · as of 28 Dec" />
              <EvidenceRow id="E7" title="Short-term move is extended" signal="bear" family="Technical"
                detail="RSI(14) is 72.4, above its 70 convention. Momentum is extended by this measure."
                source="NSE bhavcopy, adjusted · as of 28 Dec" />
              <EvidenceRow id="E8" title="Tail risk above its sector" signal="bear" family="Risk"
                detail="Expected shortfall (95%, 1 day) is −3.6%, wider than the Nifty IT median."
                source="Historical simulation, 750 days · as of 28 Dec" last />
            </section>
          </div>

          {/* Forecast horizons + risk */}
          <div className={ROW}>
            <section className={SECTION_GROW}>
              <PanelHeader title="Forecast horizons" meta="After 0.25% round-trip cost threshold" />
              <div className="flex w-full items-center gap-4 border-b border-solid border-rule px-4 py-2">
                <Caption className="w-24 flex-none">Horizon</Caption>
                <Caption className="w-20 flex-none text-right">Probability</Caption>
                <Caption className="grow shrink-0 basis-0 mobile:hidden">90% interval, return</Caption>
                <Caption className="w-24 flex-none">Uncertainty</Caption>
                <Caption className="w-48 flex-none mobile:hidden">Historical reliability</Caption>
              </div>
              <UnavailableHorizon name="1 week" sessions="5 sessions" reason="Model not accepted for this horizon" />
              <div className="flex w-full items-center gap-4 border-b border-solid border-rule px-4 py-3">
                <HorizonLabel name="1 month" sessions="21 sessions" />
                {/* Probability */}
                <div className="flex w-20 flex-none flex-col items-end">
                  <span className="text-figure-large font-figure-large text-default-font">0.57</span>
                  <Caption>calibrated</Caption>
                </div>
                {/* Interval: zero line at x=150, band −6.2%..+8.4%, median tick */}
                <div className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-1 mobile:hidden">
                  <svg className="h-4 w-full" viewBox="0 0 350 16" preserveAspectRatio="none">
                    <path d="M150 0v16" stroke="rgb(161 168 175)" strokeWidth="1" />
                    <rect x="79" y="5" width="168" height="6" fill="rgb(53 58 64)" />
                    <rect x="163" y="2" width="2" height="12" fill="rgb(231 233 235)" />
                  </svg>
                  <div className="flex w-full items-center">
                    <span className="grow shrink-0 basis-0 text-figure font-figure text-bear-300">−6.2%</span>
                    <span className="text-figure font-figure text-bull-300">+8.4%</span>
                  </div>
                </div>
                {/* Uncertainty */}
                <div className="flex w-24 flex-none flex-col items-start">
                  <span className="text-body font-body text-default-font">Wide</span>
                  <Caption>14.6-point range</Caption>
                </div>
                {/* Historical reliability */}
                <span className="w-48 flex-none text-caption font-caption text-subtext-color mobile:hidden">
                  58% hit rate vs 54% base rate · n=186 · weak-bull regime
                </span>
              </div>
              <UnavailableHorizon name="3 months" sessions="63 sessions" reason="Insufficient history" />
              <div className="flex w-full flex-col items-start gap-1 px-4 py-3">
                <span className="text-caption font-caption text-subtext-color">
                  Probability is calibrated: in past tests, calls of about 57% came true about 57% of the time.
                  Uncertainty is the width of the 90% interval, not a probability.
                </span>
                <Caption>Walk-forward tests, Jun 2024–Nov 2025 · model xgb_dir_21d@1.0.0</Caption>
              </div>
            </section>

            <section className={SECTION_SIDE}>
              <PanelHeader title="Risk assessment" meta="Daily returns, adjusted" />
              <div className="flex w-full flex-col items-start gap-3 px-4 py-3">
                <div className="flex w-full flex-col items-start gap-1">
                  <div className="flex w-full items-baseline">
                    <span className="grow shrink-0 basis-0 text-caption font-caption text-subtext-color">
                      Drawdown from high, 5 years
                    </span>
                    <span className="text-figure font-figure text-bear-300">−22.6% max</span>
                  </div>
                  <svg className="h-12 w-full" viewBox="0 0 340 48" preserveAspectRatio="none">
                    <path d="M0 2h340" stroke="rgb(53 58 64)" strokeWidth="1" />
                    <path
                      d="m0 2 30 6 30-4 30 10 30-8 30 4 30-8 30 10 30 16 20 18 20-12 20-12 20-6 20-4"
                      fill="none"
                      stroke="rgb(224 72 78)"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
                <div className="flex w-full flex-col items-start border-t border-solid border-rule">
                  <RiskRow label="Volatility, annualised" value="18.4%" note="3 years" />
                  <RiskRow label="Volatility, 20 day" value="15.1%" note="annualised" />
                  <RiskRow label="Max drawdown, 5 years" value="−22.6%" note="Sep 25 to Mar 26" signal="bear" />
                  <RiskRow label="VaR 95%, 1 day" value="−2.3%" note="historical, 750 d" />
                  <RiskRow label="Expected shortfall 95%" value="−3.6%" note="CVaR, 1 day" />
                  <RiskRow label="Sharpe, 3 years" value="0.82" note="risk-free = 0" />
                  <RiskRow label="Sortino, 3 years" value="1.14" note="downside only" />
                  <RiskRow label="Beta vs Nifty 500" value="0.86" note="3 years" />
                </div>
                <Caption>
                  Historical simulation. On the worst 5% of days, losses exceeded the VaR figure. Not a worst case.
                </Caption>
              </div>
            </section>
          </div>

          {/* Technicals + fundamentals + corporate events */}
          <div className={ROW}>
            <section className={SECTION_GROW}>
              <PanelHeader title="Technical indicators" meta="Daily, as of 28 Dec close" />
              <div className="flex w-full flex-col items-start px-4 py-2">
                <GroupLabel first>Trend</GroupLabel>
                <TechRow label="SMA 50" value="₹4,088.2" note="Price above" />
                <TechRow label="SMA 200" value="₹3,912.6" note="Price above" />
                <GroupLabel>Momentum, volatility, volume</GroupLabel>
                <TechRow label="RSI(14)" value="72.4" note="Above 70 convention" />
                <TechRow label="ATR(14)" value="₹58.2" note="Typical daily range" />
                <TechRow label="Volume ratio, 20d" value="1.12×" note="Near average" />
                <GroupLabel>Position and relative</GroupLabel>
                <TechRow label="To 52-week high" value="−3.4%" note="Near the high" />
                <TechRow label="vs Nifty 500, 21d" value="+0.6%" note="Slightly ahead" signal="bull" />
                <GroupLabel>Levels</GroupLabel>
                <TechRow label="Resistance" value="₹4,210" note="Confirmed 2 Dec" />
                <TechRow label="Support" value="₹4,020" note="Confirmed 18 Nov" last />
              </div>
              <Caption className="px-4 pb-3">
                Indicators describe the current state. On their own they have shown little predictive power.
              </Caption>
            </section>

            <section className={SECTION_GROW}>
              <PanelHeader title="Fundamentals" meta="Pilot sample · consolidated" />
              <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2">
                <Caption className="grow shrink-0 basis-0">Metric</Caption>
                <Caption className="w-14 flex-none text-right">Value</Caption>
                <Caption className="w-24 flex-none">Sector pct</Caption>
                <Caption className="w-12 flex-none text-right">Own 5y</Caption>
              </div>
              <FundRow label="Return on equity" value="51.2%" pct={92} own="78th" signal="bull" />
              <FundRow label="Operating margin" value="24.6%" pct={88} own="71st" signal="bull" />
              <FundRow label="ROCE" value="58%" pct={95} own="80th" signal="bull" />
              <FundRow label="Net debt / EBITDA" value="−0.4" pct={90} own="60th" signal="bull" />
              <FundRow label="CFO / PAT" value="1.04" pct={72} own="55th" signal="neutral" />
              <FundRow label="P/E, trailing" value="31.4" pct={64} own="82nd" signal="bear" />
              <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2.5">
                <span className="grow shrink-0 basis-0 text-body font-body text-default-font">Piotroski F-score</span>
                <span className="text-figure font-figure text-default-font">7 / 9</span>
              </div>
              <div className="flex w-full flex-col items-start gap-1 px-4 py-3">
                <Caption>Sector percentile among 38 IT services peers. For P/E, higher means more expensive.</Caption>
                <Caption>FY26 annual report · announced 12 Apr 2026 · values as known at 28 Dec</Caption>
              </div>
            </section>

            <section className={SECTION_SIDE}>
              <PanelHeader title="Corporate events" meta="From NSE corporate actions" />
              <EventRow date="12 Jan 27" title="Q3 results (board meeting)" kind="Results" />
              <EventRow date="16 Oct 26" title="Interim dividend ex-date" kind="Dividend" />
              <EventRow date="9 Oct 26" title="Q2 FY27 results" kind="Results" />
              <div className="flex w-full items-start px-4 py-4">
                <div className="flex flex-col items-start gap-1.5 self-stretch rounded-small border border-solid border-rule-strong bg-surface-raised px-3 py-2.5 w-full">
                  <SignalBadge text="Unavailable" signal="neutral" />
                  <span className="text-caption font-caption text-subtext-color">
                    News and sentiment are not available in the prototype. Exchange announcements arrive before the
                    public beta.
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Explainability */}
          <section className="flex w-full flex-col items-start rounded-medium bg-surface">
            <PanelHeader
              title="Why the model leans this way"
              meta="1-month horizon · xgb_dir_21d@1.0.0 · TreeSHAP · explains the model, not the market"
            />
            <div className="flex w-full items-stretch mobile:flex-col">
              <div className="flex flex-col items-start gap-1 border-r border-solid border-rule px-4 py-4 w-[40%] flex-none self-stretch mobile:w-full mobile:basis-auto mobile:h-auto mobile:border-r-0 mobile:border-b">
                <span className="text-caption font-caption text-subtext-color pb-2">
                  Contribution by evidence family, log-odds
                </span>
                <ContributionRow family="Market" value="+0.041" width={90} signal="bull" />
                <ContributionRow family="Fundamental" value="+0.030" width={66} signal="bull" />
                <ContributionRow family="Technical" value="−0.022" width={48} signal="bear" />
                <ContributionRow family="Risk" value="−0.008" width={18} signal="bear" />
                <span className="text-caption font-caption text-subtext-color pb-1 pt-4">Top features</span>
                <FeatureRow label="21-day return vs Nifty 500 · +0.6%" value="+0.041" signal="bull" />
                <FeatureRow label="RSI(14) · 72.4" value="−0.022" signal="bear" />
              </div>
              <div className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-3 self-stretch border-r border-solid border-rule px-4 py-4 mobile:flex-none mobile:basis-auto mobile:border-r-0 mobile:border-b">
                <span className="text-heading-3 font-heading-3 text-default-font">In plain words</span>
                <span className="text-body font-body text-default-font">
                  21-session excess return vs Nifty 500 is +0.6%, a positive contributor for this horizon. [E4]
                </span>
                <span className="text-body font-body text-default-font">
                  RSI(14) is 72.4, above its 70 convention, which pulls the estimate down. [E7]
                </span>
                <span className="text-body font-body text-default-font">
                  Operating margin is in the 88th percentile of IT services peers. [E1]
                </span>
                <Caption>Fixed templates. No AI-written text. Every number is checked against the cited evidence.</Caption>
              </div>
              <div className="flex flex-col items-start gap-3 self-stretch px-4 py-4 w-[30%] flex-none mobile:w-full mobile:basis-auto mobile:h-auto">
                <span className="text-heading-3 font-heading-3 text-default-font">What would change this view</span>
                <InvalidationItem
                  text="A close below the 200-session average (₹3,912.6) would remove the trend support."
                  tag="Computed · E2"
                />
                <InvalidationItem
                  text="A negative earnings revision would weaken the fundamental support."
                  tag="Watching · no data yet"
                />
                <Caption>Rule-based conditions, not forecasts.</Caption>
              </div>
            </div>
          </section>

          <footer className="flex w-full items-center gap-4 border-t border-solid border-rule pt-3 mobile:flex-col mobile:items-start mobile:gap-1">
            <Caption className="grow shrink-0 basis-0">
              Educational research tool. Not investment advice. Not registered with SEBI. Evidence is shown as
              provisional counts; no numeric score is computed. Sample data.
            </Caption>
            <Caption>Data: NSE bhavcopy, end of day · company filings</Caption>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default StockIntelligenceTcs;
