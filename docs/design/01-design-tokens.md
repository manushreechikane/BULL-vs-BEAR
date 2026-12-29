# Design tokens

Source of truth: the Subframe project theme. `theme.css` in this folder is the Tailwind v4 export.
Token names are the class names used in the designs (`bg-surface`, `text-bull-300`,
`text-figure font-figure`).

## Colour

### Surfaces
| Token | Value | Use |
|---|---|---|
| `page-background` | #0c0d0e | App background, sidebar |
| `surface` | #141618 | Panels |
| `surface-raised` | #1b1e21 | Selected or expanded rows, readouts, callouts |
| `surface-hover` | #22262a | Row and control hover, selected segment |
| `rule` | #262a2e | Row dividers, panel header divider |
| `rule-strong` | #353a40 | Zero axes, control outlines, neutral history cells |

Panels sit apart because their surface tone differs from the page, not because they have borders or shadows. There are no shadows in the system.

### Text
| Token | Value | Contrast on `surface` | Use |
|---|---|---|---|
| `default-font` | #e7e9eb | ~15:1 | Primary text, figures |
| `subtext-color` | #a1a8af | ~7.6:1 | Secondary text, explanations |
| `muted-font` | #858d95 | ~5.2:1 | Column headers, timestamps, axis labels |

All three pass 4.5:1 on every surface token. Don't add a fainter text colour; make text quieter with size or weight instead.

### Signal
| Token | Use |
|---|---|
| `bull-500` / `bear-500` | Bars, chart lines, markers |
| `bull-300` / `bear-300` | Signed figures and signal text on dark surfaces |
| `bull-800` / `bear-800` | Strong heatmap tint (≥ ±0.75%) |
| `bull-900` / `bear-900` | Soft heatmap tint, badge fill, regime shading |
| `neutral-signal` | Neutral or mixed evidence, "choppy" regime |
| `focus` | Focus ring (2px outline) |

Rules:
- Signal colour is only for direction (bull/bear/neutral). It never decorates.
- Every signal colour sits next to a sign (+/−) or a word (Bullish, Risk-off), so meaning never depends on colour alone (colour-blind safe).
- One non-signal chart colour exists: the 50-day average line (#c9a227, amber). Add it as a `series-*` token before using it anywhere else.

## Typography
| Token | Family | Size / line | Weight | Use |
|---|---|---|---|---|
| `display` | Schibsted Grotesk | 40 / 44 | 600 | The verdict, once per screen |
| `heading-2` | Schibsted Grotesk | 20 / 26 | 600 | Page title |
| `heading-3` | Schibsted Grotesk | 14 / 20 | 600 | Panel titles |
| `body` | IBM Plex Sans | 13 / 19 | 400 | Text, table cells |
| `body-bold` | IBM Plex Sans | 13 / 19 | 500 | Row labels, tickers |
| `caption` | IBM Plex Sans | 12 / 16 | 400 | Metadata, provenance, axis labels |
| `figure` | IBM Plex Mono | 13 / 19 | 400 | Every number in a table or readout |
| `figure-large` | IBM Plex Mono | 24 / 30 | 500 | Headline values (index level, price, VIX) |

Why: a grotesk for headings gives the product its voice. Plex Sans keeps dense text readable. A monospaced face for figures lines up the digits in every column, so numbers can be compared down a column without tabular-figure settings. Minimum size is 12px. Copy is sentence case, with no all-caps labels.

## Shape and spacing
- Corners: `small` 2px (badges, heatmap tiles, bars), `medium` 4px (panels, inputs, segmented controls).
- Spacing uses the 4px Tailwind scale. Panel padding is 16px (`px-4`). Gaps are 16px between panels and 24px for page gutters (`px-6`). Table rows are 40–44px high.
- Layout grid: a 224px sidebar plus a fluid main column. The main column is built from flex rows: a fluid primary panel plus fixed side panels of 300 / 380 / 440px.

## Breakpoints
| Name | Range | Prefix |
|---|---|---|
| Desktop (default) | ≥ 768px | none |
| Mobile | ≤ 767px | `mobile:` |

See `04-responsive.md`.
