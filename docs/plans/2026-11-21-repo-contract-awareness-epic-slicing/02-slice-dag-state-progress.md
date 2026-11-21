# Progress: 02-slice-dag-state

Design: docs/plans/2026-11-21-repo-contract-awareness-epic-slicing/02-slice-dag-state-design.md

Branch: 2026-11-21-repo-contract-awareness-epic-slicing

Setup: n/a

Started: 2026-11-21T13:02:05.000Z

Last updated: 2026-11-21T13:11:24.115Z

Feature phase: implementing (3/4)

## Requirements
| # | Done | Requirement | Per-req ceremony | Commit |
|---|------|-------------|-----------------|--------|
| 1 | ✅ | Slice graph parser and validator | — | c7fa998 |
| 2 | ✅ | Per-slice progress helper with overview hash | — | 8588bac |
| 3 | ✅ | Worktree and git status resolver | — | bcc2aa5 |
| 4 | ⬜ | pwk-status worktree overlay and self-hosted slice graph | — | — |

## Execution summary
| R# | Requirement | How it was built | Deviated? | Evidence |
|----|-------------|------------------|-----------|----------|
| 1 | Slice graph parser and validator | Pure importable module (parseSlices + validateGraph) with a main-guarded CLI: parses the roster and the optional ## Slice graph table, normalizes empty cells to suite, and validates duplicate/empty ids, unknown and self deps, cycles with their paths, roster membership both directions, and roster-order topology; --json emits slices, order, and a ready set that excludes done ids. | — | tests/slices.test.ts green (14 cases incl. every named error class and the ready-set gating); full suite green except the feature E2E, red by design until R4 |
| 2 | Per-slice progress helper with overview hash | Standalone claim/verify-hash/update-hash CLI over progress-<id>.md: claim reuses the slices parser for roster membership, seeds rows from the design headings (fence-aware), infers the start phase and Setup from the design shape, and writes the standard schema plus Slice and Overview hash lines atomically; progress.mjs keeps driving rows and phases over the file untouched. | — | tests/slice-progress.test.ts green (8 cases: schema with independently recomputed hash, all six refusals, both hash contracts, progress.mjs tolerance pin with epic lines byte-identical) |
| 3 | Worktree and git status resolver | Dependency-free resolver under skills/pwk-status/scripts: parses git worktree list --porcelain (execFileSync, no shell), counts each scannable tree dirty lines, and header-scans active docs/plans folders for topics whose leaves read Feature phase from either progress naming scheme; bare and vanished trees report without a scan, detached heads carry a null branch. | — | tests/worktree-status.test.ts green (5 cases incl. detached-at-seed, spaced paths, completed/ exclusion, bare entry, non-git exit 1); composed E2E scenario green at bcc2aa5 |
| 4 | pwk-status worktree overlay and self-hosted slice graph | | | |

## Deviation records

<!-- One short paragraph per design-decision reversal -->

R4 — appended a `## Slice graph` table to this topic's own `overview.md`, departing from umbrella.md's "no skill mutates the overview before pwk-finalizing disposes it". Sanctioned at design time (human-approved): the self-host gives the validator a live fixture per the lessons rule that a format change is demonstrated by the artifact that ships it. The roster lines are byte-identical; the graph is append-only.

## Code digest

### Summary
### Flow
### Gotchas
### Key files
