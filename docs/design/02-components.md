# Components

These are reusable Subframe components. Each exports as React + Tailwind. Props listed here are the full public API.

## SignalBadge
A compact label for direction. Use it for the evidence lean in tables, sentiment on headlines, and factor tags on developments.

| Prop | Type | Default |
|---|---|---|
| `text` | string | "Bullish" |
| `signal` | `"bull" \| "bear" \| "neutral"` | "bull" |

- Anatomy: a 6px square marker, then the label, on a soft tint with a 1px border in the same hue.
- The label must say what is bullish or bearish when that isn't obvious from the column ("Rates, bearish").
- Never use it for buy/sell/hold, or for a word that reads as an instruction (see compliance in `03-interaction-spec.md`).

## SidebarItem
One navigation row.

| Prop | Type | Default |
|---|---|---|
| `label` | string | "Overview" |
| `meta` | string | "" (count or badge, right-aligned, mono) |
| `selected` | boolean | false |

- States: default (subtext colour), hover (`surface-hover`, default-font), selected (`surface-raised`, body-bold).
- Height 32px, radius 4px. Group items under a sentence-case caption ("Markets", "Intelligence", "Watchlists").

## PanelHeader
The header row of every panel.

| Prop | Type | Default |
|---|---|---|
| `title` | string | "Major indices" |
| `meta` | string | "Close vs prior" (scope of the data) |
| `actions` | slot | none (segmented control, text link) |

- `meta` should state what the numbers cover (index, window, comparison), so the panel explains itself.
- Divider below uses `rule`.

## Patterns (inline, not components yet)
These repeat across both screens. Promote them to components once engineering starts.

| Pattern | Spec | Where |
|---|---|---|
| Segmented control | Bordered (`rule`), 2px inner padding, mono labels; selected segment `surface-hover` | Horizon 1D/5D/1M, chart ranges, sector period |
| Evidence item | Direction badge (For / Against / Neutral, mapped from `direction` pro/con/neutral), title, one-line `detail`, and a provenance caption (`source.name` · `as_of`). The expanded state on `surface-raised` shows source, as-of, method (`transformation`) and a "View formula and inputs" link. **No score, no weight, no score-length bar** (D-18) | Market evidence, bull case, bear case |
| Evidence count bar | A stacked bar 6–8px tall, with segments sized by `pro_count` / `neutral_count` / `con_count` (bull-500 / neutral-signal / bear-500), plus figures "5 · 2 · 3" in for/neutral/against order. Always labelled "provisional" at panel level (D-17) | Evidence summary, watchlist, market evidence |
| Unavailable state | A muted line, or a `surface-raised` box with one sentence saying what is missing and why (from `reason`), plus a neutral "Unavailable" badge. Never a placeholder number | India VIX, regime probabilities, Developments, news, forecast horizons |
| Data table row | 40–44px, divider `rule`, hover `surface-raised`, figures right-aligned in mono | Indices, watchlist |
| Split bar | 8–12px stacked bar with 2px gaps, labels underneath at the ends | Regime probability, breadth |
| Regime strip | One cell per session; tint = regime (bull-800/500, rule-strong, bear-800) | Regime history |
| Crosshair readout | A `surface-raised` strip above the chart showing the hovered bar's values | Trend chart, price chart |
| Heatmap tile | Area = `weight_pct` when available, otherwise `constituents_count` (prototype). Tint is one of 5 steps (bear-800, bear-900, surface-raised, bull-900, bull-800) with a legend. Labels are NSE sector index names | Sector performance |
| Provenance caption | caption / muted: "Source · as-of" | Every evidence item |
