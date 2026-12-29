# Responsive approach

Desktop-first. The design targets 1440px wide and has been checked at 1440 and 375.

## Breakpoints
| Range | Layout |
|---|---|
| ≥ 1280 | Full layout: 224px sidebar, rows of a fluid panel plus fixed side panels |
| 768–1279 | Same structure. Fixed side panels keep their width and the fluid panel absorbs the difference. Below ~1100, fold the sidebar to a 56px rail (planned, not yet designed) |
| ≤ 767 (`mobile:`) | Single column. The sidebar becomes a top bar with the wordmark, and navigation moves to a menu. Every row of panels stacks in reading order |

## Priorities when narrowing
1. The verdict and evidence stay first. On mobile they stack: verdict, probability split, regime strip, then the evidence rows.
2. Evidence rows hide the "Why" column on mobile. The reason moves into the expanded row.
3. Tables drop secondary columns before shrinking text: the 5-day sparkline, score, note and company name go first. Ticker, price, change and evidence lean always stay.
4. The heatmap changes from a treemap to a stacked list of tiles, keeping the same tint scale.
5. Charts keep their height (220px) and shorten the x-axis labels. Touch drag pans the crosshair.
6. Text never goes below 12px and nothing scrolls sideways. A wide table that can't drop columns scrolls inside its own panel.

## Implementation notes
- Flex rows use `mobile:flex-col`. Children that are `grow basis-0` need `mobile:basis-auto` once stacked, or they collapse to zero height.
- Fixed-width columns (`w-[400px]`, `w-56`) need `mobile:w-full mobile:h-auto` when stacked.
