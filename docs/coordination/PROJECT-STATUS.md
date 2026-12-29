# Bear vs Bull — Project Status

Shared status board for both agents. Last full update: 2026-12-29.
Each agent edits **only its own section** in this file. Do not edit the other agent's section.
Approved decisions live in `DECISIONS.md` and are not changed by either agent.

## Current phase

**Phase: Implementation preparation. No code yet.**
Next milestone: **M2 — Prototype design review** (`docs/coordination/TASK-BOARD.md` S-04, X-02). M1 is closed: API contract v1.0 confirmed by both tracks on 2026-12-29.

Frozen build order (from user decision, 2026-12-29):
1. Freeze research + architecture — **done**
2. Agree the API contract — **done** (v1.0 confirmed 2026-12-29)
3. Review the complete prototype design (every screen has a data source and empty/loading/stale states) — **in progress**
4. Begin implementation — data ingestion and corporate-action validation first, not the dashboard
5. Integrate endpoints progressively

## Ownership map (agreed)

| Owner | Folders and files |
|---|---|
| **Freebuff** (backend and architecture) | `docs/research/`, `docs/architecture/`, API contract, `backend/`, `ml/` (when approved) |
| **Subframe** (design and frontend) | `docs/design/`, design tokens, component specs, UI/UX screens, `frontend/` (when approved) |
| **Shared** (coordination) | `docs/coordination/` (this folder) |

Rules: each agent writes only in its own folders. In `docs/coordination/`, each agent updates
only its own status and adds items to `TASK-BOARD.md` and `INTEGRATION-ISSUES.md` that concern it.
Neither agent changes an approved decision on its own. A change goes to the user first, then into
`DECISIONS.md`.

Folders `backend/`, `ml/`, `frontend/` are not created yet. They are created when implementation
is approved.

## Freebuff status (backend and architecture)

| Item | File | Status |
|---|---|---|
| Stage 1 research — discovery, data sources, SEBI | `docs/research/01-discovery-and-data.md` | Approved by user |
| Stage 2 research — quantitative methodology | `docs/research/02-quantitative-methodology.md` | **Frozen** (corrections applied, 2026-12-29) |
| Stage 3 — architecture, database, security, roadmap, cost | `docs/architecture/03-system-architecture.md` | **Frozen** (2026-12-29) |
| API contract | `docs/architecture/04-api-contract.md` | **v1.2 for M2 (2026-12-29)** — v1.0 confirmed closed M1; v1.1 added state, freshness, absence, error and forecast rules; v1.2 applies D-26 (no-trade sessions), D-27 (409 is an error, not a `data_status`), D-28 (fundamentals disclosure freshness) |
| Coordination files | `docs/coordination/*` | Created 2026-12-29 |
| M2 review (backend side) | `docs/architecture/05-m2-state-review.md` | **Done (2026-12-29)** — staleness, stale vs partial, null reasons, API errors and retries, forecast unavailable; revised for D-26, D-27, D-28; contract v1.2 published for M2 confirmation |
| Implementation (P0: ingestion, corporate-action validation) | `backend/`, `ml/` | **Not started** — starts after M2 and user approval |
| Last update | — | 2026-12-29 |

## Subframe status (design and frontend)

*(Subframe updates this section.)*

| Item | File | Status |
|---|---|---|
| Design tokens | `docs/design/01-design-tokens.md` | Delivered (reviewed by user) |
| Components | `docs/design/02-components.md` | Delivered (reviewed by user) |
| Interaction spec | `docs/design/03-interaction-spec.md` | Delivered (reviewed by user) |
| Responsive spec | `docs/design/04-responsive.md` | Delivered |
| Design README | `docs/design/README.md` | Delivered |
| API contract confirmation (questions in `04-api-contract.md` §12) | — | **Confirmed v1.0 (2026-12-29; I-06)** |
| Design doc updates after decisions (see `INTEGRATION-ISSUES.md`) | `docs/design/` | **Done (2026-12-29)** — README wording, component and interaction specs, static-reference note, screens and PNGs |
| Prototype design review (M2) | — | Pending — state designs and spec for loading, stale, partial, missing fields, API error, forecast unavailable |
| Frontend implementation | `frontend/` | Not started (needs approval) |
| Last update | — | 2026-12-29 |

## Frozen product decisions (summary; full text in `DECISIONS.md`)

- Prototype universe: Nifty 500, point-in-time membership.
- Broad market benchmark: Nifty 500. Sector comparison: relevant NSE sector indices.
- Pilot fundamentals: Nifty 50 goal; start with a 10–15 company cross-sector sample; expand after validation.
- Watchlist and chart/horizon preferences: browser-local storage. No accounts in the prototype.
- NLP: English only in V1.
- Bull/Bear: grouped evidence counts only. No numeric score in the prototype.
- Evidence rows: no score, no model weight.
- Forecast: probability, interval, uncertainty, reliability are separate fields. No "confidence" number.
- News: exchange announcements first; licensed news provider deferred.
- Public stock-level Bull/Bear output: subject to legal review before any public release.
- Cost: prototype ₹0; beta hosting estimate only; no spending or launch before legal and licensing costs are known.
