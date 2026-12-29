"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useApi } from "@/lib/client/useApi";
import { fmtPct, fmtPrice, fmtSession } from "@/lib/client/format";
import { PanelError, PanelSkeleton, PartialNote, StaleBanner, UnavailableBox } from "@/components/ui/PanelStates";
import { CountBar } from "@/components/ui/CountBar";
import { SignalBadge } from "@/components/ui/SignalBadge";

/** Sector view opened from a heatmap tile. A view inside Overview, not a primary nav item (D-20/D-22). */
export function SectorView({ sectorId, onClose }: { sectorId: string; onClose: () => void }) {
  const state = useApi(`sector:${sectorId}`, (api) => api.getSector(sectorId));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex h-full w-[540px] max-w-full flex-col overflow-auto border-l border-solid border-rule-strong bg-page-background" role="dialog" aria-modal="true" aria-label="Sector view">
        <div className="flex items-center gap-3 border-b border-solid border-rule px-4 py-3">
          <div className="flex min-w-0 grow shrink basis-0 flex-col">
            <span className="text-heading-3 font-heading-3 text-default-font">{state.status === "ok" ? state.data.name : sectorId}</span>
            <span className="text-caption font-caption text-muted-font">
              {state.status === "ok" ? `${state.data.index_symbol} · Sector view` : "Sector view"}
            </span>
          </div>
          <button type="button" onClick={onClose} className="rounded-medium border border-solid border-rule-strong px-3 py-1 text-body font-body text-default-font hover:bg-surface-hover">
            Close
          </button>
        </div>

        {state.status === "loading" ? <PanelSkeleton lines={6} /> : null}
        {state.status === "error" ? <PanelError error={state.error} onRetry={state.retry} /> : null}
        {state.status === "ok" ? (
          <div className="flex flex-col gap-4 p-4">
            <StaleBanner meta={state.meta} />
            <PartialNote meta={state.meta} />

            <div className="grid grid-cols-2 gap-3 mobile:grid-cols-1">
              <div className="rounded-medium bg-surface px-4 py-3">
                <div className="text-caption font-caption text-muted-font">Sector index</div>
                <div className="text-figure-large font-figure-large text-default-font">{fmtPrice(state.data.index.level)}</div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-figure font-figure">
                  <span className={state.data.index.change_1d_pct >= 0 ? "text-bull-300" : "text-bear-300"}>1D {fmtPct(state.data.index.change_1d_pct)}</span>
                  <span className="text-subtext-color">5D {fmtPct(state.data.index.change_5d_pct)}</span>
                  <span className="text-subtext-color">21D {fmtPct(state.data.index.change_21d_pct)}</span>
                </div>
              </div>
              <div className="rounded-medium bg-surface px-4 py-3">
                <div className="text-caption font-caption text-muted-font">Breadth · constituents in view</div>
                <div className="text-figure-large font-figure-large text-default-font">{state.data.breadth.advancers} up · {state.data.breadth.decliners} down</div>
                <div className="text-caption font-caption text-subtext-color">{state.data.breadth.constituents_count} Nifty 500 members in this sector</div>
              </div>
            </div>

            <section className="rounded-medium bg-surface">
              <div className="flex items-baseline gap-2 border-b border-solid border-rule px-4 py-3">
                <span className="text-heading-3 font-heading-3 text-default-font">Top movers</span>
                <span className="text-caption font-caption text-muted-font">Ranked by 1-day change while weights are unavailable</span>
              </div>
              <div className="grid grid-cols-2 gap-4 px-4 py-3 mobile:grid-cols-1">
                <div>
                  <div className="pb-1 text-caption font-caption text-bull-300">Up most</div>
                  {state.data.top_contributors.map((m) => (
                    <Link key={m.symbol} href={`/stocks/${m.symbol}`} className="flex items-center justify-between rounded-small px-1 py-1 hover:bg-surface-raised">
                      <span className="text-body font-body text-default-font">{m.symbol}</span>
                      <span className="text-figure font-figure text-bull-300">{fmtPct(m.change_1d_pct)}</span>
                    </Link>
                  ))}
                </div>
                <div>
                  <div className="pb-1 text-caption font-caption text-bear-300">Down most</div>
                  {state.data.top_detractors.map((m) => (
                    <Link key={m.symbol} href={`/stocks/${m.symbol}`} className="flex items-center justify-between rounded-small px-1 py-1 hover:bg-surface-raised">
                      <span className="text-body font-body text-default-font">{m.symbol}</span>
                      <span className="text-figure font-figure text-bear-300">{fmtPct(m.change_1d_pct)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </section>

            <section className="rounded-medium bg-surface">
              <div className="flex items-baseline justify-between gap-2 border-b border-solid border-rule px-4 py-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-heading-3 font-heading-3 text-default-font">Constituents</span>
                  <span className="text-caption font-caption text-muted-font">Provisional counts, not a score</span>
                </div>
              </div>
              {state.data.constituents.length === 0 ? (
                <UnavailableBox reason="data_missing" title="No constituent rows in the simulated set" className="m-4" />
              ) : (
                <div className="flex flex-col">
                  <div className="flex items-center gap-3 border-b border-solid border-rule px-4 py-2 text-caption font-caption text-muted-font">
                    <span className="grow shrink basis-0">Symbol</span>
                    <span className="w-20 flex-none text-right">Close</span>
                    <span className="w-16 flex-none text-right">Chg</span>
                    <span className="w-28 flex-none">For / against</span>
                  </div>
                  {state.data.constituents.map((c) => (
                    <Link key={c.symbol} href={`/stocks/${c.symbol}`} className="flex items-center gap-3 border-b border-solid border-rule px-4 py-2 hover:bg-surface-raised">
                      <div className="flex min-w-0 grow shrink basis-0 flex-col">
                        <span className="text-body-bold font-body-bold text-default-font">{c.symbol}</span>
                        <span className="truncate text-caption font-caption text-muted-font">{c.name}</span>
                      </div>
                      <span className="w-20 flex-none text-right text-figure font-figure text-default-font">{fmtPrice(c.close)}</span>
                      <span className={`w-16 flex-none text-right text-figure font-figure ${c.change_1d_pct >= 0 ? "text-bull-300" : "text-bear-300"}`}>{fmtPct(c.change_1d_pct)}</span>
                      <div className="flex w-28 flex-none flex-col gap-1">
                        <CountBar pro={c.pro_count} neutral={c.neutral_count} con={c.con_count} className="h-1.5 gap-px" />
                        <span className="text-caption font-caption text-muted-font">{c.pro_count} / {c.con_count}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <div className="flex items-center gap-2 text-caption font-caption text-muted-font">
              <SignalBadge text="Simulated" signal="neutral" />
              <span>Simulated sector data as of {fmtSession(state.data.as_of.slice(0, 10))}. Weight in Nifty 500 is unavailable in the prototype.</span>
            </div>
            <div className="text-caption font-caption text-muted-font">Sector evidence summary (provisional):</div>
            <div className="flex flex-wrap gap-2">
              {state.data.evidence_summary.map((e) => (
                <span key={e.family} className="flex items-center gap-2 rounded-small bg-surface-raised px-2 py-1">
                  <span className="text-caption font-caption text-subtext-color">{e.family}</span>
                  <span className="text-figure font-figure text-bull-300">{e.pro_count}</span>
                  <span className="text-figure font-figure text-muted-font">·</span>
                  <span className="text-figure font-figure text-subtext-color">{e.neutral_count}</span>
                  <span className="text-figure font-figure text-muted-font">·</span>
                  <span className="text-figure font-figure text-bear-300">{e.con_count}</span>
                </span>
              ))}
            </div>
            <div className="text-caption font-caption text-muted-font">All figures in this sector view are simulated.</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
