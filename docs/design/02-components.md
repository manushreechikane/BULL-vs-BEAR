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
| Diverging evidence row | Label 136px, a bar area split by a 1px zero axis (bear grows left, bull grows right; length = score / max), signed mono score, a one-line reason. Expanded state on `surface-raised` shows source, model weight and 30-day trend | Market evidence, stock evidence families |
| Data table row | 40–44px, divider `rule`, hover `surface-raised`, figures right-aligned in mono | Indices, watchlist |
| Split bar | 8–12px stacked bar with 2px gaps, labels underneath at the ends | Regime probability, breadth |
| Regime strip | One cell per session; tint = regime (bull-800/500, rule-strong, bear-800) | Regime history |
| Crosshair readout | A `surface-raised` strip above the chart showing the hovered bar's values | Trend chart, price chart |
| Heatmap tile | Area = index weight; tint is one of 5 steps (bear-800, bear-900, surface-raised, bull-900, bull-800) with a legend | Sector performance |
| Provenance caption | caption / muted: "Source · as-of" | Every evidence item |
