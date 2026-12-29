"use client";
/*
 * Stock Intelligence — TCS — design reference exported from Subframe (page cef551a4-5abd-4eb5-8f5e-26e006274fe0).
 * Static design code: React + Tailwind using the tokens in ../../theme.css.
 * All figures are sample data. Repeated rows are factored into small helpers; classes and copy match the design.
 */

import React from "react";
import { PanelHeader } from "@/ui/components/PanelHeader";
import { SidebarItem } from "@/ui/components/SidebarItem";
import { SignalBadge } from "@/ui/components/SignalBadge";

type Signal = "bull" | "bear" | "neutral";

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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-none flex-col items-start gap-0.5 whitespace-nowrap">
      <span className="text-caption font-caption text-muted-font">{label}</span>
      <span className="text-figure font-figure text-default-font">{value}</span>
    </div>
  );
}

function Chip({ label, on, swatch }: { label: string; on: boolean; swatch?: React.ReactNode }) {
  return on ? (
    <div className="flex items-center gap-1.5 rounded-small border border-solid border-rule-strong bg-surface-raised px-2 py-0.5">
      {swatch}
      <span className="text-caption font-caption text-default-font">{label}</span>
    </div>
  ) : (
    <div className="flex items-center gap-1.5 rounded-small border border-solid border-rule px-2 py-0.5 hover:border-rule-strong">
      <span className="text-caption font-caption text-muted-font">{label}</span>
    </div>
  );
}

/** Compact diverging bar for evidence families. pct = share of the half-width. */
function FamilyBar({ label, score, pct }: { label: string; score: number; pct: number }) {
  const bull = score > 0;
  return (
    <div className="flex h-8 w-full flex-none items-center gap-3">
      <span className="w-24 flex-none text-body font-body text-default-font">{label}</span>
      <div className="flex grow shrink-0 basis-0 items-center h-full">
        <div className="flex h-1.5 grow shrink-0 basis-0 justify-end">
          {!bull && <div className="flex h-full flex-none bg-bear-500" style={{ width: `${pct}%` }} />}
        </div>
        <div className="flex h-5 w-px flex-none bg-rule-strong" />
        <div className="flex h-1.5 grow shrink-0 basis-0">
          {bull && <div className="flex h-full flex-none bg-bull-500" style={{ width: `${pct}%` }} />}
        </div>
      </div>
      <span className={`w-8 flex-none text-figure font-figure text-right ${bull ? "text-bull-300" : "text-bear-300"}`}>
        {bull ? `+${score}` : `−${Math.abs(score)}`}
      </span>
    </div>
  );
}

function EvidenceItem({ id, title, body, tag, signal, source, last = false }: {
  id: string; title: string; body: string; tag: string; signal: Signal; source: string; last?: boolean;
}) {
  return (
    <div className={`flex w-full items-start gap-3 px-4 py-3 hover:bg-surface-raised ${last ? "" : "border-b border-solid border-rule"}`}>
      <span className="w-7 flex-none text-figure font-figure text-muted-font">{id}</span>
      <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1">
        <span className="text-body-bold font-body-bold text-default-font">{title}</span>
        <span className="text-body font-body text-subtext-color">{body}</span>
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <SignalBadge text={tag} signal={signal} />
          <span className="text-caption font-caption text-muted-font">{source}</span>
        </div>
      </div>
    </div>
  );
}

/** Forecast interval bar on a 350-unit axis where x=150 is 0%. */
function HorizonRow({ name, days, p, x, w, median, lo, hi, conf, reliability }: {
  name: string; days: string; p: string; x: number; w: number; median: number; lo: string; hi: string; conf: string; reliability: string;
}) {
  return (
    <div className="flex w-full items-center gap-4 border-b border-solid border-rule px-4 py-3">
      <div className="flex w-24 flex-none flex-col items-start">
        <span className="text-body-bold font-body-bold text-default-font">{name}</span>
        <span className="text-caption font-caption text-muted-font">{days}</span>
      </div>
      <span className="w-24 flex-none text-figure-large font-figure-large text-default-font text-right">{p}</span>
      <div className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start gap-1 mobile:hidden">
        <svg className="h-4 w-full" viewBox="0 0 350 16" preserveAspectRatio="none">
          <path d="M150 0 L150 16" stroke="rgb(161 168 175)" strokeWidth="1" />
          <rect x={x} y="5" width={w} height="6" fill="rgb(53 58 64)" />
          <rect x={median} y="2" width="2" height="12" fill="rgb(231 233 235)" />
        </svg>
        <div className="flex w-full items-center">
          <span className="grow shrink-0 basis-0 text-figure font-figure text-bear-300">{lo}</span>
          <span className="text-figure font-figure text-bull-300">{hi}</span>
        </div>
      </div>
      <span className={`w-20 flex-none text-body font-body ${conf === "Low" ? "text-subtext-color" : "text-default-font"}`}>{conf}</span>
      <span className="w-48 flex-none text-caption font-caption text-subtext-color mobile:hidden">{reliability}</span>
    </div>
  );
}

function RiskRow({ label, value, note, bear = false }: { label: string; value: string; note: string; bear?: boolean }) {
  return (
    <div className="flex w-full items-center py-1.5">
      <span className="grow shrink-0 basis-0 text-body font-body text-subtext-color">{label}</span>
      <span className={`text-figure font-figure ${bear ? "text-bear-300" : "text-default-font"}`}>{value}</span>
      <span className="w-24 flex-none text-caption font-caption text-muted-font text-right">{note}</span>
    </div>
  );
}

function TechRow({ label, value, state, bull = false, last = false }: { label: string; value: string; state: string; bull?: boolean; last?: boolean }) {
  return (
    <div className={`flex w-full items-center gap-3 py-1.5 ${last ? "" : "border-b border-solid border-rule"}`}>
      <span className="w-24 flex-none text-body font-body text-default-font">{label}</span>
      <span className={`w-28 flex-none text-figure font-figure ${bull ? "text-bull-300" : "text-default-font"}`}>{value}</span>
      <span className="grow shrink-0 basis-0 text-caption font-caption text-subtext-color">{state}</span>
    </div>
  );
}

function FundRow({ label, value, pct, rank, median, bar }: { label: string; value: string; pct: number; rank: string; median: string; bar: string }) {
  return (
    <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2.5">
      <span className="grow shrink-0 basis-0 text-body font-body text-default-font">{label}</span>
      <span className="w-14 flex-none text-figure font-figure text-default-font text-right">{value}</span>
      <div className="flex w-24 flex-none items-center gap-2">
        <div className="flex h-1.5 grow shrink-0 basis-0 bg-rule-strong">
          <div className={`flex h-full flex-none ${bar}`} style={{ width: `${pct}%` }} />
        </div>
        <span className="w-8 flex-none text-caption font-caption text-subtext-color text-right">{rank}</span>
      </div>
      <span className="w-14 flex-none text-figure font-figure text-muted-font text-right">{median}</span>
    </div>
  );
}

function Headline({ date, text, tag, signal, source }: { date: string; text: string; tag: string; signal: Signal; source: string }) {
  return (
    <div className="flex w-full items-start gap-3 border-t border-solid border-rule px-4 py-2.5">
      <span className="w-12 flex-none text-figure font-figure text-muted-font">{date}</span>
      <div className="flex grow shrink-0 basis-0 flex-col items-start gap-1">
        <span className="text-body font-body text-default-font">{text}</span>
        <div className="flex items-center gap-2">
          <SignalBadge text={tag} signal={signal} />
          <span className="text-caption font-caption text-muted-font">{source}</span>
        </div>
      </div>
    </div>
  );
}

/** SHAP waterfall step: offset and width are % of the bar track (50%–62% scale). */
function Waterfall({ label, offset, width, value, tone }: { label: string; offset: number; width: number; value: string; tone: "bull" | "bear" }) {
  return (
    <div className="flex h-7 w-full flex-none items-center gap-3">
      <span className="w-28 flex-none text-body font-body text-default-font">{label}</span>
      <div className="flex grow shrink-0 basis-0 items-center h-full">
        <div className="flex flex-none" style={{ width: `${offset}%` }} />
        <div className={`flex h-3 flex-none ${tone === "bull" ? "bg-bull-500" : "bg-bear-500"}`} style={{ width: `${width}%` }} />
      </div>
      <span className={`w-14 flex-none text-figure font-figure text-right ${tone === "bull" ? "text-bull-300" : "text-bear-300"}`}>{value}</span>
    </div>
  );
}

function Counterfactual({ condition, effect }: { condition: string; effect: string }) {
  return (
    <div className="flex w-full flex-col items-start gap-1 rounded-small bg-surface-raised px-3 py-2.5">
      <span className="text-body font-body text-default-font">{condition}</span>
      <span className="text-caption font-caption text-subtext-color">{effect}</span>
    </div>
  );
}

// 30 daily sentiment bars: [height class, colour class]
const SENTIMENT: [string, string][] = [
  ["h-2","bg-rule-strong"],["h-4","bg-bull-500"],["h-2","bg-rule-strong"],["h-2","bg-rule-strong"],["h-3","bg-bear-500"],
  ["h-2","bg-rule-strong"],["h-5","bg-bull-500"],["h-2","bg-rule-strong"],["h-2","bg-rule-strong"],["h-3","bg-bull-500"],
  ["h-2","bg-rule-strong"],["h-2","bg-rule-strong"],["h-4","bg-bear-500"],["h-2","bg-rule-strong"],["h-3","bg-bull-500"],
  ["h-2","bg-rule-strong"],["h-2","bg-rule-strong"],["h-4","bg-bull-500"],["h-2","bg-rule-strong"],["h-2","bg-rule-strong"],
  ["h-3","bg-bear-500"],["h-2","bg-rule-strong"],["h-6","bg-bull-500"],["h-2","bg-rule-strong"],["h-3","bg-bull-500"],
  ["h-2","bg-rule-strong"],["h-2","bg-rule-strong"],["h-4","bg-bull-500"],["h-2","bg-rule-strong"],["h-3","bg-bull-500"],
];

// Volume bars: [x, y, height]; index 15 is the results-day spike (lighter fill).
const VOLUME: [number, number, number][] = [
  [0,24,16],[40,20,20],[80,26,14],[120,18,22],[160,10,30],[200,6,34],[240,16,24],[280,22,18],[320,24,16],[360,20,20],
  [400,22,18],[440,18,22],[480,16,24],[520,14,26],[560,12,28],[600,2,38],[640,14,26],[680,22,18],[720,20,20],[760,18,22],
];

function StockIntelligenceTcs() {
  return (
    <div className="flex h-full w-full items-start bg-page-background mobile:h-auto mobile:flex-col">
      {/* Sidebar */}
      <aside className="flex w-56 flex-none flex-col items-start self-stretch border-r border-solid border-rule bg-page-background mobile:flex-row mobile:items-center mobile:w-full mobile:basis-auto mobile:h-auto mobile:border-r-0 mobile:border-b">
        <div className="flex w-full items-center gap-2 px-5 py-5 mobile:px-4 mobile:py-3 mobile:flex-none">
          <svg className="text-[18px] text-default-font" width="1em" height="1em" viewBox="0 0 24 24">
            <path d="m3 15 6-6 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M3 20h18" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span className="whitespace-nowrap text-heading-3 font-heading-3 text-default-font">Bear vs Bull</span>
        </div>
        <div className="flex w-full flex-col items-start gap-0.5 px-2 mobile:hidden">
          <span className="text-caption font-caption text-muted-font px-3 pb-1 pt-2">Markets</span>
          {/* On click: go to Market Overview */}
          <SidebarItem label="Overview" />
          <SidebarItem label="Stock explorer" selected={true} />
          <SidebarItem label="Sectors" meta="11" />
        </div>
        <div className="flex w-full flex-col items-start gap-0.5 px-2 pt-4 mobile:hidden">
          <span className="text-caption font-caption text-muted-font px-3 pb-1 pt-2">Intelligence</span>
          <SidebarItem label="Bull vs bear" />
          <SidebarItem label="Risk centre" />
          <SidebarItem label="Model observatory" />
        </div>
        <div className="flex w-full flex-col items-start gap-0.5 px-2 pt-4 mobile:hidden">
          <span className="text-caption font-caption text-muted-font px-3 pb-1 pt-2">Watchlists</span>
          <SidebarItem label="Core holdings" meta="6" />
          <SidebarItem label="IT services" meta="9" />
          <SidebarItem label="Income" meta="12" />
        </div>
      </aside>

      <main className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch mobile:flex-none mobile:basis-auto">
        {/* Top bar */}
        <header className="flex h-14 w-full flex-none items-center gap-4 border-b border-solid border-rule px-6 mobile:flex-wrap mobile:px-4 mobile:py-3 mobile:h-auto">
          <div className="flex grow shrink-0 basis-0 gap-3 items-baseline mobile:flex-wrap mobile:gap-1">
            <span className="text-heading-2 font-heading-2 text-default-font">Tata Consultancy Services</span>
            <span className="text-caption font-caption text-muted-font">NSE: TCS · IT services · as of close, Mon 28 Dec 2026</span>
          </div>
          <div className="flex h-8 w-72 flex-none items-center gap-2 rounded-medium border border-solid border-rule bg-surface px-3 focus-within:border-focus mobile:w-full">
            <svg className="text-[14px] text-muted-font" width="1em" height="1em" viewBox="0 0 24 24">
              <ellipse cx="11" cy="11" rx="6.5" ry="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m16 16 5 5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
            <input className="grow shrink-0 basis-0 bg-transparent text-body font-body text-default-font outline-none placeholder:text-muted-font" placeholder="Search NSE ticker or company" type="text" />
            <span className="text-caption font-caption text-muted-font rounded-small border border-solid border-rule px-1">/</span>
          </div>
          <div className="flex flex-none items-center gap-2 rounded-small border border-solid border-rule-strong px-2 py-1">
            <span className="text-caption font-caption text-subtext-color">Sample data, not live</span>
          </div>
        </header>

        <div className="flex w-full flex-col items-start gap-4 px-6 py-5 mobile:px-3 mobile:py-3">
          {/* Stock header */}
          <section className="flex w-full items-center gap-8 rounded-medium bg-surface px-6 py-4 mobile:flex-col mobile:items-start mobile:gap-4 mobile:px-4">
            <div className="flex flex-none flex-col items-start gap-1.5">
              <div className="flex gap-3 items-baseline">
                <span className="text-figure-large font-figure-large text-default-font">₹4,182.50</span>
                <span className="text-figure font-figure text-bull-300">+46.30 (+1.12%)</span>
              </div>
              <SignalBadge text="Bull case stronger" signal="bull" />
            </div>
            <div className="flex min-w-0 grow shrink-0 basis-0 flex-wrap items-start border-l border-solid border-rule pl-6 gap-x-6 gap-y-3 mobile:flex-none mobile:gap-4 mobile:p-0 mobile:basis-auto mobile:border-l-0">
              <Stat label="Market cap" value="₹15.1 L cr" />
              <div className="flex w-44 flex-none flex-col items-start gap-1">
                <span className="text-caption font-caption text-muted-font">52-week range</span>
                <div className="flex h-1 w-full flex-none items-center bg-rule-strong">
                  <div className="flex h-1 w-[74%] flex-none bg-subtext-color" />
                  <div className="flex h-3 w-0.5 flex-none bg-default-font" />
                </div>
                <div className="flex w-full items-center">
                  <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font">3,560</span>
                  <span className="text-caption font-caption text-muted-font">4,410</span>
                </div>
              </div>
              <Stat label="P/E" value="31.4" />
              <Stat label="Dividend yield" value="1.4%" />
              <Stat label="Beta vs Nifty 50" value="0.72" />
              <Stat label="Avg daily value" value="₹1,240 cr" />
            </div>
            <div className="flex flex-none items-center gap-2">
              <span className="text-body font-body text-default-font rounded-medium border border-solid border-rule-strong px-3 py-1.5 hover:bg-surface-hover">Add to watchlist</span>
              <span className="text-body font-body text-default-font rounded-medium border border-solid border-rule-strong px-3 py-1.5 hover:bg-surface-hover">Compare</span>
            </div>
          </section>

          {/* Row: price chart + score */}
          <div className="flex w-full gap-4 items-stretch mobile:flex-col">
            <section className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader title="Price" meta="Daily, adjusted for corporate actions" actions={<Segmented items={["1M", "3M", "6M", "1Y", "5Y"]} selected="1Y" />} />
              <div className="flex w-full flex-wrap items-center gap-2 px-4 pt-3">
                <span className="text-caption font-caption text-muted-font">Overlays</span>
                <Chip label="SMA 50" on swatch={<div className="flex h-0.5 w-3 flex-none bg-[#c9a227]" />} />
                <Chip label="SMA 200" on swatch={<div className="flex h-0.5 w-3 flex-none bg-muted-font" />} />
                <Chip label="Bollinger 20, 2" on={false} />
                <Chip label="Volume" on swatch={<div className="flex h-2.5 w-1.5 flex-none bg-rule-strong" />} />
                <Chip label="Events" on swatch={<div className="flex h-2 w-2 flex-none bg-subtext-color" />} />
              </div>
              <div className="flex w-full flex-col items-start gap-1 px-4 pt-3 pb-4">
                <div className="flex w-full items-center gap-4 rounded-small bg-surface-raised px-2 py-1 mobile:flex-wrap mobile:gap-x-3">
                  <span className="text-figure font-figure text-default-font">Thu 10 Dec</span>
                  <span className="text-figure font-figure text-subtext-color">O 4,060</span>
                  <span className="text-figure font-figure text-subtext-color">H 4,118</span>
                  <span className="text-figure font-figure text-subtext-color">L 4,041</span>
                  <span className="text-figure font-figure text-default-font">C 4,102.40</span>
                  <span className="text-figure font-figure text-subtext-color">Vol 2.1 M</span>
                </div>
                <div className="flex w-full gap-2 items-stretch">
                  <div className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start gap-1 self-stretch">
                    <svg className="h-[240px] w-full" viewBox="0 0 800 240" preserveAspectRatio="none">
                      <path d="M0 20 L800 20 M0 70 L800 70 M0 120 L800 120 M0 170 L800 170 M0 220 L800 220" stroke="rgb(38 42 46)" strokeWidth="1" />
                      <path d="M0 140 L200 155 L400 168 L600 160 L800 150" fill="none" stroke="rgb(133 141 149)" strokeWidth="1.5" />
                      <path d="M0 150 L80 150 L160 175 L240 205 L320 200 L400 160 L480 115 L560 70 L640 60 L720 92 L800 106" fill="none" stroke="rgb(201 162 39)" strokeWidth="1.5" />
                      <path d="M0 145 L20 150 L40 140 L60 155 L80 165 L100 175 L120 185 L140 195 L160 210 L180 222 L200 230 L220 226 L240 215 L260 200 L280 190 L300 178 L320 168 L340 150 L360 140 L380 125 L400 118 L420 110 L440 96 L460 84 L480 70 L500 55 L520 40 L540 30 L560 17 L580 30 L600 48 L620 72 L640 96 L660 100 L680 92 L700 88 L720 100 L740 96 L760 94 L780 84 L800 74" fill="none" stroke="rgb(231 233 235)" strokeWidth="1.75" />
                      <path d="M760 0 L760 240 M0 94 L800 94" stroke="rgb(161 168 175)" strokeWidth="1" strokeDasharray="3 3" />
                      <ellipse cx="760" cy="94" rx="4" ry="4" fill="rgb(12 13 14)" stroke="rgb(231 233 235)" strokeWidth="1.5" />
                      {/* Event markers: Q2 results, dividend ex-date */}
                      <rect x="615" y="230" width="8" height="8" fill="rgb(161 168 175)" />
                      <rect x="630" y="230" width="8" height="8" fill="rgb(161 168 175)" />
                    </svg>
                    <svg className="h-10 w-full" viewBox="0 0 800 40" preserveAspectRatio="none">
                      {VOLUME.map(([x, y, h], i) => (
                        <rect key={x} x={x} y={y} width="30" height={h} fill={i === 15 ? "rgb(90 96 104)" : "rgb(53 58 64)"} />
                      ))}
                    </svg>
                  </div>
                  <div className="flex w-12 flex-none flex-col items-end justify-between self-stretch pt-3 pb-[52px]">
                    {["4,400", "4,200", "4,000", "3,800", "3,600"].map((v) => (
                      <span key={v} className="text-caption font-caption text-muted-font">{v}</span>
                    ))}
                  </div>
                </div>
                <div className="flex w-full items-center pr-14">
                  {["Jan", "Mar", "May", "Jul", "Sep", "Nov"].map((m) => (
                    <span key={m} className="grow shrink-0 basis-0 text-caption font-caption text-muted-font">{m}</span>
                  ))}
                </div>
                <div className="flex w-full flex-wrap items-center gap-4 pt-1">
                  <div className="flex items-center gap-1.5"><div className="flex h-2 w-2 flex-none bg-subtext-color" /><span className="text-caption font-caption text-subtext-color">Q2 FY27 results, 9 Oct</span></div>
                  <div className="flex items-center gap-1.5"><div className="flex h-2 w-2 flex-none bg-subtext-color" /><span className="text-caption font-caption text-subtext-color">Interim dividend ex-date, 16 Oct</span></div>
                  <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font text-right mobile:text-left">Source: NSE bhavcopy, end of day</span>
                </div>
              </div>
            </section>

            <section className="flex w-[380px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none mobile:basis-auto mobile:h-auto">
              <PanelHeader title="Bull vs bear score" meta="Weighted share of evidence" />
              <div className="flex w-full flex-col items-start gap-4 px-4 py-4">
                <div className="flex w-full gap-3 items-baseline">
                  <span className="text-display font-display text-bull-300">+31</span>
                  <span className="text-caption font-caption text-subtext-color">on a −100 to +100 scale</span>
                </div>
                <div className="flex w-full flex-col items-start gap-1">
                  <div className="flex h-2 w-full flex-none gap-px items-stretch">
                    {["bg-bear-800", "bg-bear-900", "bg-surface-raised", "bg-bull-900", "bg-bull-800"].map((c) => (
                      <div key={c} className={`flex self-stretch grow basis-0 ${c}`} />
                    ))}
                  </div>
                  <div className="flex w-full items-center">
                    <div className="flex w-[65%] flex-none" />
                    <div className="flex h-3 w-0.5 flex-none bg-default-font" />
                  </div>
                  <div className="flex w-full items-center">
                    <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font">−100 bear</span>
                    <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font text-center">0</span>
                    <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font text-right">bull +100</span>
                  </div>
                </div>
                <span className="text-body font-body text-subtext-color">
                  Not a probability. 7 of 11 evidence items support the bull case, weighted by reliability, freshness and materiality.
                </span>
                <div className="flex w-full flex-col items-start border-t border-solid border-rule pt-2">
                  <FamilyBar label="Fundamentals" score={14} pct={93} />
                  <FamilyBar label="Trend" score={12} pct={80} />
                  <FamilyBar label="Momentum" score={6} pct={40} />
                  <FamilyBar label="News" score={5} pct={33} />
                  <FamilyBar label="Volatility" score={3} pct={20} />
                  <FamilyBar label="Valuation" score={-9} pct={60} />
                </div>
                {/* Risk conflict flag: separate from the score by design */}
                <div className="flex w-full items-start gap-3 rounded-small border border-solid border-rule-strong bg-surface-raised px-3 py-2.5">
                  <div className="mt-1.5 flex h-2 w-2 flex-none bg-neutral-signal" />
                  <div className="flex grow shrink-0 basis-0 flex-col items-start gap-0.5">
                    <span className="text-body-bold font-body-bold text-default-font">Risk check: no conflict</span>
                    <span className="text-caption font-caption text-subtext-color">Volatility and drawdown are within their normal range for TCS. Shown separately from the score.</span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Row: bull case vs bear case */}
          <div className="flex w-full gap-4 items-stretch mobile:flex-col">
            <section className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader title="Bull case" meta="4 strongest supporting items" actions={<span className="text-figure font-figure text-bull-300">+40 weight</span>} />
              <EvidenceItem id="E1" title="Margins lead the sector" body="Operating margin 24.6%, 88th percentile among IT services peers and above its own 5-year median of 24.1%." tag="Fundamentals +9" signal="bull" source="Q2 FY27 results · filed 9 Oct 2026" />
              <EvidenceItem id="E2" title="Price above both trend averages" body="Close is 3.1% above the 50-day and 7.8% above the 200-day average. The 50-day has been above the 200-day since 21 Jul." tag="Trend +12" signal="bull" source="NSE bhavcopy · 28 Dec close" />
              <EvidenceItem id="E3" title="Strongest deal wins in six quarters" body="Total contract value of $8.6 bn reported for Q2, up from a 6-quarter average of $7.4 bn." tag="Fundamentals +5" signal="bull" source="Exchange filing · 9 Oct 2026" />
              <EvidenceItem id="E4" title="Outperforming the Nifty 50" body="Up 4.2% relative to the Nifty 50 over 3 months, measured over the same window." tag="Momentum +6" signal="bull" source="NSE bhavcopy and index file · 28 Dec" last />
            </section>
            <section className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start rounded-medium bg-surface mobile:flex-none mobile:basis-auto">
              <PanelHeader title="Bear case" meta="4 strongest counter-items" actions={<span className="text-figure font-figure text-bear-300">−13 weight</span>} />
              <EvidenceItem id="E5" title="Valuation above its own history" body="P/E of 31.4 against a 5-year median of 29.8, and in the 64th percentile of IT services peers." tag="Valuation −6" signal="bear" source="NSE bhavcopy, TTM EPS from filings · 28 Dec" />
              <EvidenceItem id="E6" title="Dollar revenue growth is slowing" body="Constant-currency USD revenue grew 3.9% YoY in Q2, down from 5.6% a year earlier." tag="Fundamentals −3" signal="bear" source="Q2 FY27 results · filed 9 Oct 2026" />
              <EvidenceItem id="E7" title="Short-term move is extended" body="RSI(14) is 64, approaching its 70 convention. This describes the current state, not a prediction." tag="Momentum −2" signal="bear" source="NSE bhavcopy · 28 Dec close" />
              <EvidenceItem id="E8" title="Rupee strength squeezes exporters" body="USD/INR fell 1.2% over the past month. IT exporters earn mostly in dollars." tag="Macro −2" signal="bear" source="RBI reference rate · 28 Dec" last />
            </section>
          </div>

          {/* Row: forecast horizons + risk */}
          <div className="flex w-full gap-4 items-stretch mobile:flex-col">
            <section className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader title="Forecast horizons" meta="Trading days, after est. 0.4% round-trip costs" />
              <div className="flex w-full items-center gap-4 border-b border-solid border-rule px-4 py-2">
                <span className="w-24 flex-none text-caption font-caption text-muted-font">Horizon</span>
                <span className="w-24 flex-none text-caption font-caption text-muted-font text-right">P(positive)</span>
                <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font mobile:hidden">90% forecast interval, return</span>
                <span className="w-20 flex-none text-caption font-caption text-muted-font">Confidence</span>
                <span className="w-48 flex-none text-caption font-caption text-muted-font mobile:hidden">Past reliability, same horizon</span>
              </div>
              <HorizonRow name="1 week" days="5 days" p="0.54" x={111} w={85} median={153} lo="−3.9%" hi="+4.6%" conf="Low" reliability="53% hit rate vs 52% base rate, n=1,204" />
              <HorizonRow name="1 month" days="21 days" p="0.58" x={82} w={160} median={160} lo="−6.8%" hi="+9.2%" conf="Medium" reliability="57% hit rate vs 53% base rate, n=412" />
              <HorizonRow name="3 months" days="63 days" p="0.61" x={41} w={277} median={175} lo="−10.9%" hi="+16.8%" conf="Medium" reliability="59% hit rate vs 55% base rate, n=138" />
              <div className="flex w-full flex-col items-start gap-1 px-4 py-3">
                <span className="text-caption font-caption text-subtext-color">
                  Calibrated: when the model said about 60% in past tests, positive returns followed about 60% of the time. That does not make a 60% call likely to be right.
                </span>
                <span className="text-caption font-caption text-muted-font">
                  Interval bar: grey range is the 90% interval, the white tick is the median, the line is 0%. Walk-forward tests, 2015–2026.
                </span>
              </div>
            </section>
            <section className="flex w-[380px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none mobile:basis-auto mobile:h-auto">
              <PanelHeader title="Risk assessment" meta="Daily returns, 3-year lookback" />
              <div className="flex w-full flex-col items-start gap-3 px-4 py-3">
                <div className="flex w-full flex-col items-start gap-1">
                  <div className="flex w-full items-baseline">
                    <span className="grow shrink-0 basis-0 text-caption font-caption text-subtext-color">Drawdown from high, 1 year</span>
                    <span className="text-figure font-figure text-bear-300">−5.2% now</span>
                  </div>
                  <svg className="h-12 w-full" viewBox="0 0 340 48" preserveAspectRatio="none">
                    <path d="M0 2 L340 2" stroke="rgb(53 58 64)" strokeWidth="1" />
                    <path d="M0 2 L20 6 L40 4 L60 12 L80 20 L100 30 L120 38 L140 46 L160 40 L180 30 L200 20 L220 10 L240 2 L260 8 L280 18 L300 16 L320 14 L340 12" fill="none" stroke="rgb(224 72 78)" strokeWidth="1.5" />
                  </svg>
                </div>
                <div className="flex w-full flex-col items-start border-t border-solid border-rule">
                  <RiskRow label="Volatility, 20 day" value="18.4%" note="42nd pct, own" />
                  <RiskRow label="Max drawdown, 1 year" value="−14.2%" note="Feb to Apr" bear />
                  <RiskRow label="VaR 95%, 1 day" value="−2.1%" note="historical" />
                  <RiskRow label="Expected shortfall 95%" value="−3.0%" note="CVaR" />
                  <RiskRow label="Beta vs Nifty 50" value="0.72" note="1 year" />
                  <RiskRow label="Next event" value="Q3 results" note="9 Jan" />
                </div>
                <span className="text-caption font-caption text-muted-font">Historical simulation. On the worst 5% of days, losses exceeded the VaR figure. Not a worst case.</span>
              </div>
            </section>
          </div>

          {/* Row: technicals, fundamentals, news */}
          <div className="flex w-full gap-4 items-stretch mobile:flex-col">
            <section className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start self-stretch rounded-medium bg-surface mobile:basis-auto">
              <PanelHeader title="Technical indicators" meta="Daily, as of 28 Dec close" />
              <div className="flex w-full flex-col items-start px-4 py-2">
                <span className="text-caption font-caption text-muted-font pb-1 pt-2">Trend</span>
                <TechRow label="SMA 50 / 200" value="4,056 / 3,879" state="Price above both" />
                <TechRow label="ADX(14)" value="23" state="Moderate trend strength" />
                <span className="text-caption font-caption text-muted-font pb-1 pt-3">Momentum</span>
                <TechRow label="RSI(14)" value="64" state="Firm, below 70 convention" />
                <TechRow label="MACD(12,26,9)" value="+18.2" state="Above signal line" bull />
                <span className="text-caption font-caption text-muted-font pb-1 pt-3">Volatility</span>
                <TechRow label="ATR(14)" value="₹62.4 · 1.5%" state="Typical daily range" />
                <TechRow label="Bollinger %B" value="0.78" state="Upper half of band" />
                <span className="text-caption font-caption text-muted-font pb-1 pt-3">Volume and relative strength</span>
                <TechRow label="Volume ratio" value="1.12×" state="Near 20-day average" />
                <TechRow label="vs Nifty 50, 3m" value="+4.2%" state="Outperforming" bull last />
              </div>
              <span className="text-caption font-caption text-muted-font px-4 pb-3">Indicators describe the current state. On their own they have shown little predictive power.</span>
            </section>

            <section className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start rounded-medium bg-surface mobile:flex-none mobile:basis-auto">
              <PanelHeader title="Fundamentals" meta="Percentile among 14 IT services peers" />
              <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2">
                <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font">Metric</span>
                <span className="w-14 flex-none text-caption font-caption text-muted-font text-right">TCS</span>
                <span className="w-24 flex-none text-caption font-caption text-muted-font">Peer rank</span>
                <span className="w-14 flex-none text-caption font-caption text-muted-font text-right">5y med.</span>
              </div>
              <FundRow label="Revenue growth YoY" value="6.8%" pct={55} rank="55th" median="9.1%" bar="bg-subtext-color" />
              <FundRow label="Operating margin" value="24.6%" pct={88} rank="88th" median="24.1%" bar="bg-bull-500" />
              <FundRow label="ROCE" value="58%" pct={95} rank="95th" median="55%" bar="bg-bull-500" />
              <FundRow label="Net debt / EBITDA" value="−0.4" pct={90} rank="90th" median="−0.5" bar="bg-bull-500" />
              <FundRow label="Cash conversion, CFO / PAT" value="1.04" pct={72} rank="72nd" median="0.98" bar="bg-subtext-color" />
              <FundRow label="P/E, trailing" value="31.4" pct={64} rank="64th" median="29.8" bar="bg-bear-500" />
              <div className="flex w-full flex-col items-start gap-1 px-4 py-3">
                <span className="text-caption font-caption text-muted-font">Consolidated · Q2 FY27 · filed 9 Oct 2026. Valuation percentile: higher means more expensive than peers.</span>
                <span className="text-caption font-caption text-muted-font">Fundamentals weigh most on the 1-month and 3-month horizons.</span>
              </div>
            </section>

            <section className="flex w-[380px] flex-none flex-col items-start rounded-medium bg-surface mobile:w-full mobile:flex-none mobile:basis-auto mobile:h-auto">
              <PanelHeader title="News sentiment" meta="Last 30 days, 27 items" />
              <div className="flex w-full flex-col items-start gap-3 px-4 py-3">
                <div className="flex h-6 w-full flex-none items-end gap-px">
                  {SENTIMENT.map(([h, c], i) => (
                    <div key={i} className={`flex grow basis-0 ${h} ${c}`} />
                  ))}
                </div>
                <div className="flex w-full items-center gap-4">
                  <span className="text-figure font-figure text-bull-300">Positive 9</span>
                  <span className="text-figure font-figure text-subtext-color">Neutral 14</span>
                  <span className="text-figure font-figure text-bear-300">Negative 4</span>
                </div>
                <div className="flex w-full flex-col items-start gap-1 rounded-small border border-solid border-rule-strong bg-surface-raised px-3 py-2.5">
                  <span className="text-body-bold font-body-bold text-default-font">Sentiment and price disagreed</span>
                  <span className="text-caption font-caption text-subtext-color">
                    Positive results headlines on 9 Oct; the stock fell 2.4% the next session. Possible reasons, not confirmed: already priced in, Nifty IT fell 1.8% that day, cautious guidance.
                  </span>
                </div>
              </div>
              <Headline date="18 Dec" text="TCS signs multi-year deal with a UK insurer" tag="Order win, positive" signal="bull" source="NSE filing" />
              <Headline date="11 Dec" text="Brokerages flag slower BFSI spending in US" tag="Sector, negative" signal="bear" source="Business Standard" />
              <Headline date="2 Dec" text="Board meeting scheduled for Q3 results on 9 Jan" tag="Board meeting, neutral" signal="neutral" source="NSE filing" />
              <span className="text-caption font-caption text-muted-font px-4 pb-3 pt-1">Sentiment model v0.4 · English headlines · exchange filings first</span>
            </section>
          </div>

          {/* Explainable AI */}
          <section className="flex w-full flex-col items-start rounded-medium bg-surface">
            <PanelHeader title="Why the model leans bullish" meta="1-month horizon · gradient-boosted trees v1.2, trained to 30 Nov 2026" />
            <div className="flex w-full items-stretch mobile:flex-col">
              <div className="flex w-[44%] flex-none flex-col items-start gap-1 self-stretch border-r border-solid border-rule px-4 py-4 mobile:w-full mobile:basis-auto mobile:h-auto mobile:border-r-0 mobile:border-b">
                <span className="text-caption font-caption text-subtext-color pb-2">Contribution by evidence family, percentage points (SHAP)</span>
                <div className="flex h-7 w-full flex-none items-center gap-3">
                  <span className="w-28 flex-none text-body-bold font-body-bold text-default-font">Base rate</span>
                  <div className="flex grow shrink-0 basis-0 items-center h-full"><div className="flex h-3 w-[16.7%] flex-none bg-rule-strong" /></div>
                  <span className="w-14 flex-none text-figure font-figure text-default-font text-right">52%</span>
                </div>
                <Waterfall label="Fundamentals" offset={16.7} width={34.2} value="+4.1" tone="bull" />
                <Waterfall label="Trend" offset={50.8} width={21.7} value="+2.6" tone="bull" />
                <Waterfall label="News" offset={72.5} width={7.5} value="+0.9" tone="bull" />
                <Waterfall label="Momentum" offset={80} width={5} value="+0.6" tone="bull" />
                <Waterfall label="Valuation" offset={70} width={15} value="−1.8" tone="bear" />
                <Waterfall label="Rates and FX" offset={66.7} width={3.3} value="−0.4" tone="bear" />
                <div className="flex h-8 w-full flex-none items-center gap-3 border-t border-solid border-rule">
                  <span className="w-28 flex-none text-body-bold font-body-bold text-default-font">Model output</span>
                  <div className="flex grow shrink-0 basis-0 items-center h-full"><div className="flex h-3 w-[66.7%] flex-none bg-default-font" /></div>
                  <span className="w-14 flex-none text-figure font-figure text-default-font text-right">58%</span>
                </div>
                <div className="flex w-full items-center pl-[124px] pr-[68px]">
                  <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font">50%</span>
                  <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font text-center">56%</span>
                  <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font text-right">62%</span>
                </div>
              </div>
              <div className="flex min-w-0 grow shrink-0 basis-0 flex-col items-start gap-3 border-r border-solid border-rule px-4 py-4 mobile:flex-none mobile:basis-auto mobile:border-r-0 mobile:border-b">
                <span className="text-heading-3 font-heading-3 text-default-font">In plain words</span>
                <span className="text-body font-body text-default-font">Margins lead the sector and deal wins are the strongest in six quarters, which adds the most to the estimate. [E1, E3]</span>
                <span className="text-body font-body text-default-font">The price trend is up: it sits above its 50-day and 200-day averages and has beaten the Nifty 50 over 3 months. [E2, E4]</span>
                <span className="text-body font-body text-default-font">A valuation above its 5-year median and slowing dollar revenue pull the estimate down. [E5, E6]</span>
                <span className="text-caption font-caption text-muted-font">Generated from a fixed template. Every number is checked against the evidence above.</span>
              </div>
              <div className="flex w-[30%] flex-none flex-col items-start gap-3 px-4 py-4 mobile:w-full mobile:basis-auto mobile:h-auto">
                <span className="text-heading-3 font-heading-3 text-default-font">What would change this view</span>
                <Counterfactual condition="A close below the 50-day average (₹4,056) with RSI under 50" effect="Model output would fall to about 51%" />
                <Counterfactual condition="Q3 constant-currency revenue growth below 2% YoY" effect="Model output would fall to about 53%" />
                <Counterfactual condition="P/E falling back to its 5-year median of 29.8" effect="Model output would rise to about 60%" />
                <span className="text-caption font-caption text-muted-font">A counterfactual is not a forecast of what will happen.</span>
              </div>
            </div>
          </section>

          <footer className="flex w-full items-center gap-4 border-t border-solid border-rule pt-3 mobile:flex-col mobile:items-start mobile:gap-1">
            <span className="grow shrink-0 basis-0 text-caption font-caption text-muted-font">
              Educational research tool. Not investment advice and not a recommendation to trade. Not registered with SEBI. All figures are sample data for design review.
            </span>
            <span className="text-caption font-caption text-muted-font">Data: NSE bhavcopy, end of day · company filings</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default StockIntelligenceTcs;
