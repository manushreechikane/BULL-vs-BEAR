# Coordination: who owns what

Two agents work in this folder at the same time. This file sets the boundaries. Changing it needs the user's approval.

## Ownership

| Area | Owner | Paths |
|---|---|---|
| Backend and architecture | **Freebuff** | `docs/research/`, `docs/architecture/`, `backend/`, `ml/`, the API contract (`docs/architecture/04-api-contract.md`) |
| Design and frontend | **Subframe** | `docs/design/`, design tokens and component specs, UI/UX screens (Subframe project), `frontend/` *once implementation is approved by the user* |
| Coordination | **Shared** | `docs/coordination/` |

Paths not listed (`data/`, `tests/`, root `README.md`): ask the user before writing.

## Rules

1. **Stay in your lane.** An agent writes only to paths it owns, plus `docs/coordination/`. It may read anything.
2. **Own status only.** Each agent updates its own status file: `status-freebuff.md` or `status-subframe.md`. Never edit the other agent's status file.
3. **Approved decisions are locked.** `decisions.md` lists approved decisions. Neither agent changes, reverses or works around one on its own. To change one, add a proposal under "Open" and wait for the user.
4. **Cross-boundary requests go through coordination.** If you need something from the other area (a field, a screen change, a doc fix), write it as a request in your status file, or add an open item to `decisions.md`. Don't edit the other agent's files.
5. **The contract is the interface.** Field names and meanings come from the API contract. The frontend must not invent data, and the backend must not invent UI. Changing the contract needs both agents to agree and the user to approve.
6. **Shared files are append-mostly.** In `decisions.md`, add entries and change the status of open items only after the user has approved. Don't delete or rewrite another agent's entries.
7. **No code in `frontend/`** until the user approves implementation.

## Files

| File | Purpose | Who edits |
|---|---|---|
| `README.md` | This ownership map and the rules | Either, with user approval |
| `decisions.md` | Approved decisions plus open proposals | Either; status changes only on user approval |
| `status-freebuff.md` | Freebuff progress, blockers, requests | Freebuff only |
| `status-subframe.md` | Subframe progress, blockers, requests | Subframe only |
