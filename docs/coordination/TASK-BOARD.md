# Bear vs Bull — Task Board

Shared task board. Status values: `TODO` · `IN PROGRESS` · `WAITING` · `BLOCKED` · `DONE`.
Each agent moves only its own tasks. Add a task; do not delete another agent's task.
Last update: 2026-12-29.

## Milestones

| ID | Milestone | Status |
|---|---|---|
| M0 | Stage 1 + Stage 2 frozen | **DONE** |
| M0 | Stage 3 frozen | **DONE** |
| M1 | API contract agreed by both agents | **DONE** (2026-12-29) |
| M2 | Prototype design review: every screen has a data source and empty/loading/stale states | **IN PROGRESS** |
| M3 | Phase P0: NSE ingestion + corporate-action validation passes | TODO (after M1, M2) |
| M4 | Prototype definition of done (Stage 3 §9) | TODO |

## Freebuff tasks (backend and architecture)

| ID | Task | Status | Notes |
|---|---|---|---|
| F-01 | Stage 1 research | DONE | `docs/research/01-discovery-and-data.md` |
| F-02 | Stage 2 methodology + corrections | DONE | Frozen; `docs/research/02-quantitative-methodology.md` |
| F-03 | Stage 3 architecture | DONE | Frozen; `docs/architecture/03-system-architecture.md` |
| F-04 | API contract v0.1 | DONE | `docs/architecture/04-api-contract.md` (v0.2, then v1.0) |
| F-05 | Coordination files | DONE | `docs/coordination/*` |
| F-06 | Answer Subframe's questions on the contract; update contract to v1.0 after agreement | DONE | v1.0 published 2026-12-29 (D-22) and confirmed by Subframe the same day (I-06); M1 closed |
| F-07 | P0: NSE bhavcopy, master, corporate actions, index ingestion for Nifty 500 (PIT membership) | TODO | Starts after M1 + M2 |
| F-08 | P0: adjustment engine + validation tests (Bajaj Finance 16 Jun 2025, Nestlé India 5 Jan 2024) | TODO | — |
| F-09 | P1: features, labels, walk-forward harness, model ladder, calibration, conformal | TODO | — |
| F-10 | P1: pilot fundamentals (10–15 Nifty 50 companies, point-in-time) | TODO | — |
| F-11 | P3–P5: risk, evidence, provisional Bull/Bear, API, SHAP, gold set | TODO | — |

## Subframe tasks (design and frontend)

| ID | Task | Status | Notes |
|---|---|---|---|
| S-01 | Design tokens, components, interaction spec, responsive spec | DONE | `docs/design/*` |
| S-02 | Read `04-api-contract.md` and answer the 12 questions in §12 | **DONE** | Answers approved by user, D-22 |
| S-03 | Update design docs after decisions: remove numeric Bull/Bear score, no score/model weight in evidence rows, no "confidence" number, persistence browser-local (not per user), Sectors/Developments as views | **DONE** | Docs and both Subframe screens updated; see INTEGRATION-ISSUES "Subframe update". Design index statuses closed 29 Dec |
| S-06 | Re-export `docs/design/source/` code and PNGs from the updated screens | **DONE** | Both `source/pages/*.tsx` match the screens. All four PNGs are in `docs/design/screens/`. The two stock PNGs must be replaced with the 29 Dec re-export (header changed after confirming v1.0) |
| S-07 | Confirm contract v1.0 against both screens | **DONE** | Confirmed 29 Dec. Removed 3 stock-header/event items with no contract field; no contract changes requested (I-06) |
| S-04 | Prototype design review (M2): map each screen element to an endpoint + empty/loading/stale state | TODO | Next; M1 closed from the design side |
| S-05 | Frontend implementation | TODO | Only after M2 + approval |

## Shared tasks (both agents)

| ID | Task | Status | Notes |
|---|---|---|---|
| X-01 | Agree API contract v1.0 (M1) | **DONE** | Freebuff published v1.0; Subframe confirmed 29 Dec (I-06). Freebuff to close M1 in its own rows |
| X-02 | Prototype design review (M2): every screen element has a data source, and empty/loading/stale states are defined | TODO | Needs M1 first |
| X-03 | Keep `INTEGRATION-ISSUES.md` current when a mismatch is found or closed | OPEN | Both agents |

## Next up (in order)

1. Both: prototype design review (X-02, S-04, M2) — state behaviour per panel: loading, stale data,
   missing fields, API failure, forecast unavailable.
2. After M2 and user approval: Freebuff starts P0 — ingestion and corporate-action validation
   (F-07, F-08). No implementation before that.
