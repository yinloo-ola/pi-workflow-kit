# Progress: 02-slice-dag-state

Design: docs/plans/2026-11-21-repo-contract-awareness-epic-slicing/02-slice-dag-state-design.md

Branch: 2026-11-21-repo-contract-awareness-epic-slicing

Setup: n/a

Started: 2026-11-21T13:02:05.000Z

Last updated: 2026-11-28T06:44:45.791Z

Feature phase: done

## Requirements
| # | Done | Requirement | Per-req ceremony | Commit |
|---|------|-------------|-----------------|--------|
| 1 | ✅ | Slice graph parser and validator | — | c7fa998 |
| 2 | ✅ | Per-slice progress helper with overview hash | — | 8588bac |
| 3 | ✅ | Worktree and git status resolver | — | bcc2aa5 |
| 4 | ✅ | pwk-status worktree overlay and self-hosted slice graph | — | 3d988d7 |

## Execution summary
| R# | Requirement | How it was built | Deviated? | Evidence |
|----|-------------|------------------|-----------|----------|
| 1 | Slice graph parser and validator | Pure importable module (parseSlices + validateGraph) with a main-guarded CLI: parses the roster and the optional ## Slice graph table, normalizes empty cells to suite, and validates duplicate/empty ids, unknown and self deps, cycles with their paths, roster membership both directions, and roster-order topology; --json emits slices, order, and a ready set that excludes done ids. The review pass removed two dead branches in the graph-section parser (c32ef64). | — | tests/slices.test.ts green (14 cases incl. every named error class and the ready-set gating); full suite green except the feature E2E, red by design until R4 |
| 2 | Per-slice progress helper with overview hash | Standalone claim/verify-hash/update-hash CLI over progress-<id>.md: claim reuses the slices parser for roster membership, seeds rows from the design headings (fence-aware), infers the start phase and Setup from the design shape, and writes the standard schema plus Slice and Overview hash lines atomically; progress.mjs keeps driving rows and phases over the file untouched. | — | tests/slice-progress.test.ts green (9 cases: schema with independently recomputed hash, the refusals, both hash contracts, progress.mjs tolerance pin with epic lines byte-identical); the review pass added the strict UTF-8 refusal case (c32ef64) |
| 3 | Worktree and git status resolver | Dependency-free resolver under skills/pwk-status/scripts: parses git worktree list --porcelain (execFileSync, no shell), counts each scannable tree dirty lines, and header-scans active docs/plans folders for topics whose leaves read Feature phase from either progress naming scheme; bare and vanished trees report without a scan, detached heads carry a null branch. | — | tests/worktree-status.test.ts green (5 cases incl. detached-at-seed, spaced paths, completed/ exclusion, bare entry, non-git exit 1); composed E2E scenario green at bcc2aa5 |
| 4 | pwk-status worktree overlay and self-hosted slice graph | Test-first lint pins (resolver wiring, render line, roll-up folding, and a corpus-wide Slice graph header-shape check that stays vacuously green after disposal), then the pwk-status overlay step and this topic own overview gaining the real three-slice graph — the sanctioned append-only deviation recorded under Deviation records. The appended overview is what the feature E2E validates. | — | skill-lint green with 1 overview carrying a pinned graph; feature E2E self-host scenario green (chain 01→02→03, all suite); git diff shows the roster byte-identical, 8 lines appended |

## Deviation records

<!-- One short paragraph per design-decision reversal -->

R4 — appended a `## Slice graph` table to this topic's own `overview.md`, departing from umbrella.md's "no skill mutates the overview before pwk-finalizing disposes it". Sanctioned at design time (human-approved): the self-host gives the validator a live fixture per the lessons rule that a format change is demonstrated by the artifact that ships it. The roster lines are byte-identical; the graph is append-only.

## Code digest

### Summary
Epic execution now has its state layer: an overview can carry a `## Slice graph` table that a dependency-free helper parses and validates (named, line-referenced errors; a `--json` ready set for gating), each slice claims a `progress-<id>.md` pinned by the SHA-256 of the overview's bytes so contract drift fails verification naming both hashes, and pwk-status resolves every sibling worktree's git state and in-flight topics in one JSON call. The standard progress helper still drives rows and phases over the epic files, and this topic's own overview self-hosts the real three-slice graph.

### Flow
- **Spine** — `node slices.mjs <overview>` -> parseSlices [R1] -> validateGraph [R1] -> silent exit 0 or line-referenced errors -> `--json --done <ids>` -> ready set (done ids never re-ready)
- **Spine** — `claim --topic-dir --id` -> roster membership [R2] -> design headings seed the tables [R2] -> sha256 over overview bytes [R2] -> atomic progress-<id>.md
- **Spine** — `worktree-status.mjs` -> porcelain worktree list [R3] -> per-tree status + header-only topic scan [R3] -> JSON -> pwk-status overlay line, sibling topics fold into the roll-up [R4]
- **Branches**
  - no `## Slice graph` section -> valid plain umbrella, empty graph [R1]
  - cycle / self-dep / unknown dep / roster mismatch either direction / roster order violates an edge -> named error [R1]
  - duplicate graph heading or wrong cell count -> parse error with the row line [R1]
  - overview byte drift -> verify-hash exit 1 printing stored and current [R2] -> update-hash re-pin (the sanctioned re-baseline) [R2]
  - bare or vanished worktree -> reported without a status scan [R3]
  - detached HEAD -> branch null [R3]
- **Side effects** — reads: overview.md, slice design docs, git worktree/status · writes: progress-<id>.md (temp file plus rename)

### Gotchas
- The repo-overview E2E scenario skips once this topic's folder is disposed — the pinned artifact is ephemeral by design, and the skip reason rides in the test name.
- Otherwise none beyond review findings.

### Key files
- `skills/pwk-executing-tasks/scripts/slices.mjs` — parser, validator, ready-set CLI (importable pure module, main-guarded wiring)
- `skills/pwk-executing-tasks/scripts/slice-progress.mjs` — claim, hash pin, verify/update contracts
- `skills/pwk-status/scripts/worktree-status.mjs` — porcelain parse plus topic scan, JSON output
- `skills/pwk-status/SKILL.md` — the worktree-overlay step rendering resolver JSON into the roll-up
- `tests/slice-dag-state.e2e.test.ts` — the composed feature gate plus the self-host acceptance
