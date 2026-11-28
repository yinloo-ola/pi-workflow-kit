# ADR 0015: The epic — an opt-in multi-PR DAG divergence from the one-PR umbrella

Date: 2026-11-21
Status: accepted

## Context

The umbrella contract ships one PR on one branch, finalized once: build order is advisory, parts execute serially, and the kit's guarantees (one folder, one disposal, one review packet per part) hang off it. Some requirements are too parallel or too conflict-prone for that shape — slices that touch disjoint files want concurrent execution, and each slice's merge wants its own reviewable PR. Slice 02 added the state layer (a `## Slice graph` table in the overview, per-slice progress files hash-pinned to it, a worktree resolver); slice 03 had to decide how execution uses it, and the one-PR default is wrong for that use.

## Decision

A topic becomes an **epic** by carrying a `## Slice graph` section in its `overview.md` — the section is the opt-in; nothing else changes for plain umbrellas. Epic execution forks one branch `<topic>-<id>` per slice from the epic branch `<topic>`, runs each slice in its own worktree, gates claiming on `depends_on` edges over the done set, hard-stops on overview-hash drift at claim-resume and before landing, and lands each slice back into the epic branch at that slice's ship checkpoint (merge menu as in finalizing). The epic branch lands on the parent once, at finalize; disposal stays the one-folder unit. Skipping a blocked dependency ships the slice through the existing flow with verdict rows — no new slice-level state.

## Why

**Isolation is the point.** Worktree-per-slice plus branch-per-slice means concurrent slices never share a checkout, and a slice's landing is reviewed and chosen alone — a failed slice blocks only its dependents, not the epic.

**The one-PR contract stays honest.** Diverging wholesale would orphan every existing guarantee; instead the epic reuses the umbrella's artifacts (roster, per-leaf design docs, progress files, packets) and adds only the graph, the fork/landing discipline, and the drift stops. A plain umbrella behaves byte-identically.

**Drift protection needs the hard stop.** The overview is now the shared contract of a parallel execution; without `verify-hash` gates at claim-resume and before landing, a mid-flight edit silently forks the epic's understanding of itself.

## Rejected alternatives

- **Slices forking the parent directly.** No accumulating epic state; merge order rides purely on PR sequencing and nothing lands "once".
- **Land every slice at finalize.** One stop merging N branches couples each slice's landing to the last slice — the opposite of isolation.
- **A slice-skip state.** The phase vocabulary is a pinned contract; the existing skip-to-ship-with-verdict-rows path already unblocks dependents.

## Consequences

- Epic landings are split across ship checkpoints; the final run only sweeps, disposes, and lands the epic branch.
- An overview edit mid-epic invalidates every claimed slice's hash by design — `update-hash` is the sanctioned, human-driven re-baseline.
- `pwk-status` and `pwk-finalizing` must know both progress namings; the epic loop is documented in `references/epic.md` and the user guides.
