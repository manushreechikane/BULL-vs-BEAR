/**
 * Deterministic simulated-data helpers for the mock API.
 * Nothing here is real market data. Series are generated from a seeded pseudo-random walk so the
 * same stock always shows the same simulated history.
 */

export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Trading dates (Mon–Fri) ending on endDate, oldest first. Weekends skipped; exchange holidays are not modelled in mock data. */
export function tradingDays(count: number, endDate = "2026-12-28"): string[] {
  const out: string[] = [];
  const d = new Date(`${endDate}T00:00:00Z`);
  while (out.length < count) {
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) out.push(isoDate(d));
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return out.reverse();
}

export interface SimBar {
  trade_date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface SimSeries {
  dates: string[];
  bars: SimBar[];
  closes: number[];
  volumes: number[];
  sma50: (number | null)[];
  sma200: (number | null)[];
  bbUpper: (number | null)[];
  bbLower: (number | null)[];
  rsi14: (number | null)[];
  atr14: (number | null)[];
}

export const SERIES_LEN = 1500; // ~6 years of sessions, enough for 5Y ranges + 200-day warm-up

export function generateSeries(seedKey: string, basePrice: number, opts: { drift?: number; vol?: number } = {}): SimSeries {
  const rng = mulberry32(hashSeed(seedKey));
  const dates = tradingDays(SERIES_LEN);
  const n = dates.length;
  const drift = opts.drift ?? 0.00024;
  const vol = opts.vol ?? 0.011;
  const raw: number[] = [];
  let level = 100;
  for (let i = 0; i < n; i++) {
    const shock = gaussian(rng);
    const regimeDrift = i % 260 < 180 ? drift : -drift * 0.6;
    level *= Math.exp(regimeDrift + vol * shock);
    raw.push(level);
  }
  const scale = basePrice / raw[n - 1];
  const closes = raw.map((v) => v * scale);

  const closesArr: number[] = [];
  const volumes: number[] = [];
  const bars: SimBar[] = [];
  const baseVol = seedKey.startsWith("NIFTY") || seedKey.startsWith("SECTOR") ? 0 : 900000 + (hashSeed(seedKey) % 1400000);

  for (let i = 0; i < n; i++) {
    const c = closes[i];
    const prev = i === 0 ? c : closes[i - 1];
    const gap = 1 + (rng() - 0.5) * 0.006;
    const o = prev * gap;
    const hi = Math.max(o, c) * (1 + rng() * 0.008);
    const lo = Math.min(o, c) * (1 - rng() * 0.008);
    const v = Math.round(baseVol * (0.55 + rng() * 0.9) * (1 + Math.abs(c / prev - 1) * 18));
    closesArr.push(round2(c));
    volumes.push(v);
    bars.push({
      trade_date: dates[i],
      open: round2(o),
      high: round2(hi),
      low: round2(lo),
      close: round2(c),
      volume: v,
    });
  }

  const sma50 = sma(closesArr, 50);
  const sma200 = sma(closesArr, 200);
  const { upper, lower } = bollinger(closesArr, 20, 2);
  const rsi14 = rsi(closesArr, 14);
  const atr14 = atr(bars, 14);

  return { dates, bars, closes: closesArr, volumes, sma50, sma200, bbUpper: upper, bbLower: lower, rsi14, atr14 };
}

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function sma(values: number[], window: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= window) sum -= values[i - window];
    out.push(i >= window - 1 ? sum / window : null);
  }
  return out;
}

export function bollinger(values: number[], window: number, mult: number): { upper: (number | null)[]; lower: (number | null)[] } {
  const upper: (number | null)[] = [];
  const lower: (number | null)[] = [];
  for (let i = 0; i < values.length; i++) {
    if (i < window - 1) {
      upper.push(null);
      lower.push(null);
      continue;
    }
    const slice = values.slice(i - window + 1, i + 1);
    const mean = slice.reduce((a, b) => a + b, 0) / window;
    const sd = Math.sqrt(slice.reduce((a, b) => a + (b - mean) ** 2, 0) / window);
    upper.push(mean + mult * sd);
    lower.push(mean - mult * sd);
  }
  return { upper, lower };
}

export function rsi(values: number[], window: number): (number | null)[] {
  const out: (number | null)[] = [];
  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 0; i < values.length; i++) {
    if (i === 0) {
      out.push(null);
      continue;
    }
    const change = values[i] - values[i - 1];
    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);
    if (i <= window) {
      avgGain += gain / window;
      avgLoss += loss / window;
      out.push(null);
      continue;
    }
    avgGain = (avgGain * (window - 1) + gain) / window;
    avgLoss = (avgLoss * (window - 1) + loss) / window;
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    out.push(round2(100 - 100 / (1 + rs)));
  }
  return out;
}

export function atr(bars: SimBar[], window: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const prevClose = i === 0 ? b.close : bars[i - 1].close;
    const tr = Math.max(b.high - b.low, Math.abs(b.high - prevClose), Math.abs(b.low - prevClose));
    if (i < window) {
      sum += tr;
      out.push(i === window - 1 ? sum / window : null);
    } else {
      const prevAtr = out[i - 1] as number;
      out.push((prevAtr * (window - 1) + tr) / window);
    }
  }
  return out;
}

export function pctChange(current: number, past: number): number {
  return round2(((current - past) / past) * 100);
}

export function stdev(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, values.length - 1));
}

/** Annualised realised volatility (%) from daily close-to-close returns over `window` sessions. */
export function realisedVol(closes: number[], window = 20): number {
  const start = Math.max(1, closes.length - window);
  const rets: number[] = [];
  for (let i = start; i < closes.length; i++) {
    rets.push(closes[i] / closes[i - 1] - 1);
  }
  return round2(stdev(rets) * Math.sqrt(252) * 100);
}
