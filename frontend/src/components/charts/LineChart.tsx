"use client";

import { useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { fmtDateShort, fmtMonth } from "@/lib/client/format";

export interface LineSeries {
  key: string;
  label?: string;
  values: (number | null)[];
  stroke: string;
  strokeWidth?: number;
  dashed?: boolean;
}

export interface XBand {
  from: number;
  to: number;
  fill: string;
}

export interface ChartMarker {
  index: number;
  title: string;
}

const VW = 800;
const VH = 240;

/**
 * Interactive SVG chart: line series with optional regime bands, event markers, volume bars,
 * hover/touch crosshair and a readout strip. Used for the market trend chart and the stock price chart.
 */
export function LineChart({
  dates,
  series,
  bands = [],
  markers = [],
  volume,
  readout,
  yTickCount = 4,
  xTickCount = 6,
  ariaLabel,
  defaultIndex,
}: {
  dates: string[];
  series: LineSeries[];
  bands?: XBand[];
  markers?: ChartMarker[];
  volume?: number[];
  readout?: (index: number) => ReactNode;
  yTickCount?: number;
  xTickCount?: number;
  ariaLabel: string;
  defaultIndex?: number;
}) {
  const n = dates.length;
  const [hover, setHover] = useState<number | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const { min, max } = useMemo(() => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const s of series) {
      for (const v of s.values) {
        if (v == null || !Number.isFinite(v)) continue;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) return { min: 0, max: 1 };
    if (lo === hi) return { min: lo - 1, max: hi + 1 };
    const pad = (hi - lo) * 0.05;
    return { min: lo - pad, max: hi + pad };
  }, [series]);

  const xOf = (i: number) => (n <= 1 ? 0 : (i / (n - 1)) * VW);
  const yOf = (v: number) => ((max - v) / (max - min)) * VH;

  const paths = useMemo(
    () =>
      series.map((s) => {
        let d = "";
        let pen = false;
        for (let i = 0; i < n; i++) {
          const v = s.values[i];
          if (v == null || !Number.isFinite(v)) {
            pen = false;
            continue;
          }
          d += `${pen ? "L" : "M"}${xOf(i).toFixed(1)} ${yOf(v).toFixed(1)} `;
          pen = true;
        }
        return d.trim();
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [series, n, min, max]
  );

  const activeIndex = hover ?? defaultIndex ?? n - 1;
  const primaryValue = series[0]?.values[activeIndex] ?? null;

  const onPointer = (clientX: number) => {
    const el = wrapRef.current;
    if (!el || n === 0) return;
    const rect = el.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    setHover(Math.round(frac * (n - 1)));
  };

  const yTicks = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < yTickCount; i++) out.push(max - ((max - min) * i) / (yTickCount - 1));
    return out;
  }, [min, max, yTickCount]);

  const xTicks = useMemo(() => {
    const out: number[] = [];
    const count = Math.min(xTickCount, n);
    for (let i = 0; i < count; i++) out.push(Math.round((i / Math.max(1, count - 1)) * (n - 1)));
    return Array.from(new Set(out));
  }, [n, xTickCount]);

  const volumeBars = useMemo(() => {
    if (!volume || !volume.length) return [];
    const step = Math.max(1, Math.ceil(volume.length / 140));
    const maxV = Math.max(...volume);
    const bars: { x: number; w: number; h: number }[] = [];
    for (let i = 0; i < volume.length; i += step) {
      const fraction = volume[i] / (maxV || 1);
      bars.push({ x: (i / volume.length) * VW, w: (VW / volume.length) * step * 0.72, h: Math.max(1, fraction * 38) });
    }
    return bars;
  }, [volume]);

  const tickLabel = (iso: string) => (n > 70 ? fmtMonth(iso) : fmtDateShort(iso));

  return (
    <div className="flex w-full flex-col items-start gap-1">
      {readout ? (
        <div className="flex min-h-7 w-full flex-wrap items-center gap-x-4 gap-y-1 rounded-small bg-surface-raised px-2 py-1">
          {readout(activeIndex)}
        </div>
      ) : null}

      <div className="flex w-full items-stretch gap-2">
        <div className="flex min-w-0 grow shrink basis-0 flex-col gap-1">
          <div
            ref={wrapRef}
            className="relative w-full select-none"
            style={{ touchAction: "pan-y" }}
            onPointerMove={(e) => onPointer(e.clientX)}
            onPointerDown={(e) => onPointer(e.clientX)}
            onPointerLeave={() => setHover(null)}
            role="img"
            aria-label={ariaLabel}
          >
            <svg className="block h-[220px] w-full mobile:h-[180px]" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="none">
              {bands.map((b, i) => (
                <rect key={i} x={xOf(b.from)} y={0} width={Math.max(0, xOf(b.to) - xOf(b.from))} height={VH} fill={b.fill} />
              ))}
              {yTicks.map((_, i) => {
                const y = (i / (yTickCount - 1)) * VH;
                return <line key={i} x1={0} x2={VW} y1={y} y2={y} stroke="rgb(38 42 46)" strokeWidth="1" vectorEffect="non-scaling-stroke" />;
              })}
              {series.map((s, i) => (
                <path
                  key={s.key}
                  d={paths[i]}
                  fill="none"
                  stroke={s.stroke}
                  strokeWidth={s.strokeWidth ?? 1.6}
                  strokeDasharray={s.dashed ? "4 4" : undefined}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {markers.map((m, i) => (
                <rect key={i} x={xOf(m.index) - 3} y={VH - 10} width={7} height={7} fill="rgb(161 168 175)" />
              ))}
              {activeIndex >= 0 && activeIndex < n ? (
                <>
                  <line x1={xOf(activeIndex)} x2={xOf(activeIndex)} y1={0} y2={VH} stroke="rgb(161 168 175)" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                  {primaryValue != null ? (
                    <circle cx={xOf(activeIndex)} cy={yOf(primaryValue)} r="4" fill="rgb(12 13 14)" stroke="rgb(231 233 235)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                  ) : null}
                </>
              ) : null}
            </svg>
          </div>

          {volumeBars.length ? (
            <svg className="block h-9 w-full" viewBox={`0 0 ${VW} 40`} preserveAspectRatio="none" aria-hidden="true">
              {volumeBars.map((b, i) => (
                <rect key={i} x={b.x} y={40 - b.h} width={b.w} height={b.h} fill={b.x >= xOf(activeIndex) - 5 && b.x <= xOf(activeIndex) + 5 ? "rgb(90 96 104)" : "rgb(53 58 64)"} />
              ))}
            </svg>
          ) : null}

          <div className="flex w-full items-center">
            {xTicks.map((idx) => (
              <span key={idx} className="grow shrink basis-0 text-caption font-caption text-muted-font" style={{ textAlign: idx === 0 ? "left" : idx === n - 1 ? "right" : "center" }}>
                {tickLabel(dates[idx])}
              </span>
            ))}
          </div>
        </div>

        <div className="flex w-12 flex-none flex-col items-end justify-between py-1">
          {yTicks.map((v, i) => (
            <span key={i} className="text-caption font-caption text-muted-font">
              {v >= 10000 ? Math.round(v).toLocaleString("en-IN") : v >= 100 ? Math.round(v).toLocaleString("en-IN") : v.toFixed(1)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
