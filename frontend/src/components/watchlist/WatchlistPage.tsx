"use client";

import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { CountBar } from "@/components/ui/CountBar";
import { PanelError, PanelSkeleton, StaleBanner, UnavailableBox } from "@/components/ui/PanelStates";
import { PanelHeader } from "@/components/ui/PanelHeader";
import { SignalBadge } from "@/components/ui/SignalBadge";
import type { Envelope, SummaryData } from "@/lib/api/types";
import { useApi } from "@/lib/client/useApi";
import { useWatchlist } from "@/lib/client/storage";
import { fmtPct, fmtPrice, fmtSession, reasonText } from "@/lib/client/format";

function totals(s: SummaryData) {
  return s.evidence_summary.reduce(
    (acc, c) => ({ pro: acc.pro + c.pro_count, neutral: acc.neutral + c.neutral_count, con: acc.con + c.con_count }),
    { pro: 0, neutral: 0, con: 0 }
  );
}

export function WatchlistPage() {
  const { symbols, remove, storageNote } = useWatchlist();
  const watch = useApi(symbols.length ? `watchlist-page:${symbols.join(",")}` : null, async (api) => {
    const settled = await Promise.allSettled(symbols.map((s) => api.getSummary(s)));
    const ok = settled.filter((r): r is PromiseFulfilledResult<Envelope<SummaryData>> => r.status === "fulfilled");
    if (ok.length === 0) throw (settled[0] as PromiseRejectedResult).reason;
    return { meta: ok[0].value.meta, data: ok.map((r) => r.value.data) };
  });

  const meta = watch.status === "ok" ? watch.meta : null;

  return (
    <AppShell title="Watchlist" subtitle={`Saved in this browser (${symbols.length}) · simulated data`} meta={meta}>
      {storageNote ? (
        <div className="w-full rounded-small border border-solid border-rule-strong bg-surface-raised px-3 py-2 text-caption font-caption text-subtext-color">{storageNote}</div>
      ) : null}

      <section className="flex w-full flex-col items-start rounded-medium bg-surface">
        <PanelHeader title="Saved names" meta="Stored in this browser only (bvb.watchlist.v1) · no account, no server" />
        {symbols.length === 0 ? (
          <div className="w-full p-4">
            <UnavailableBox reason={null} title="Your watchlist is empty" note="Open a stock page and choose Add to watchlist. Names are saved in this browser only." className="w-full">
              <Link href="/stocks/TCS" className="text-caption font-caption text-subtext-color underline hover:text-default-font">
                Open Stock Intelligence — TCS
              </Link>
            </UnavailableBox>
          </div>
        ) : watch.status === "loading" ? (
          <PanelSkeleton lines={5} />
        ) : watch.status === "error" ? (
          <PanelError error={watch.error} onRetry={watch.retry} />
        ) : watch.status === "ok" ? (
          <>
            <StaleBanner meta={watch.meta} />
            <div className="flex w-full flex-wrap items-center gap-2 border-b border-solid border-rule bg-surface px-4 py-2">
              <SignalBadge text="Simulated data" signal="neutral" />
              <span className="text-caption font-caption text-muted-font">Counts are provisional; no numeric score is computed. Click a row to open Stock Intelligence.</span>
            </div>
            <div className="flex w-full items-center gap-3 border-b border-solid border-rule px-4 py-2">
              <span className="min-w-0 grow shrink basis-0 text-caption font-caption text-muted-font">Name</span>
              <span className="w-20 flex-none text-right text-caption font-caption text-muted-font">Close ₹</span>
              <span className="w-16 flex-none text-right text-caption font-caption text-muted-font">1D</span>
              <span className="w-32 flex-none text-caption font-caption text-muted-font mobile:hidden">For / against</span>
              <span className="w-28 flex-none text-caption font-caption text-muted-font mobile:hidden">State</span>
              <span className="w-16 flex-none text-right text-caption font-caption text-muted-font">Remove</span>
            </div>
            {watch.data.map((s) => {
              const t = totals(s);
              const chg = s.price.change_1d_pct;
              return (
                <div key={s.symbol} className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-rule px-4 py-2.5 last:border-b-0 hover:bg-surface-raised">
                  <Link href={`/stocks/${s.symbol}`} className="flex min-w-0 grow shrink basis-0 flex-col">
                    <span className="text-body-bold font-body-bold text-default-font">{s.symbol}</span>
                    <span className="truncate text-caption font-caption text-muted-font">{s.name}</span>
                  </Link>
                  <span className="w-20 flex-none text-right text-figure font-figure text-default-font">
                    {s.price.close != null ? fmtPrice(s.price.close) : reasonText(s.price.price_reason ?? "data_missing")}
                  </span>
                  <span className={`w-16 flex-none text-right text-figure font-figure ${(chg ?? 0) >= 0 ? "text-bull-300" : "text-bear-300"}`}>
                    {chg != null ? fmtPct(chg) : reasonText(s.price.price_reason ?? "data_missing")}
                  </span>
                  <div className="flex w-32 flex-none flex-col items-start gap-1 mobile:hidden">
                    <CountBar pro={t.pro} neutral={t.neutral} con={t.con} className="h-1.5 gap-px" />
                    <span className="text-figure font-figure text-subtext-color">
                      {t.pro} / {t.con} · provisional
                    </span>
                  </div>
                  <div className="w-28 flex-none mobile:hidden">
                    {s.price.trade_status === "no_trade" ? (
                      <SignalBadge text={`No trade · ${s.price.last_traded_session ? fmtSession(s.price.last_traded_session) : "—"}`} signal="neutral" />
                    ) : (
                      <SignalBadge text="Traded" signal="neutral" />
                    )}
                  </div>
                  <div className="flex w-16 flex-none justify-end">
                    <button
                      type="button"
                      onClick={() => remove(s.symbol)}
                      className="rounded-small border border-solid border-rule px-2 py-1 text-caption font-caption text-subtext-color hover:border-rule-strong hover:text-default-font"
                      aria-label={`Remove ${s.symbol} from watchlist`}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
            <div className="w-full px-4 py-3 text-caption font-caption text-muted-font">
              Watchlist rows come from the simulated data layer. Removing a name updates browser storage immediately.
            </div>
          </>
        ) : null}
      </section>

      <div className="text-caption font-caption text-muted-font">
        No accounts exist in the prototype. Watchlist and preferences live only in this browser (contract §7).
      </div>
    </AppShell>
  );
}
