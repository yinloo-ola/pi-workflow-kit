# Progress: 03-epic-execution-finalize

Design: docs/plans/2026-11-21-repo-contract-awareness-epic-slicing/03-epic-execution-finalize-design.md

Branch: —

Setup: n/a

Started: 2026-11-28T08:48:23.697Z

Last updated: 2026-11-28T09:08:06.565Z

Feature phase: done

Slice: 03-epic-execution-finalize

Overview hash: d2ade969079a81894c840dc1d8e4e543daca331bf928cd825ee6b81b03176cdc

## Requirements
| # | Done | Requirement | Per-req ceremony | Commit |
|---|------|-------------|-----------------|--------|
| 1 | ✅ | The epic loop reference | — | 1042464 |
| 2 | ✅ | Verify routes, drift stops, and the targeted review | — | 2a9b80a |
| 3 | ✅ | Split finalization | — | b212ccd |
| 4 | ✅ | Integrations and the dogfood | — | 89b6411 |

## Execution summary
| R# | Requirement | How it was built | Deviated? | Evidence |
|----|-------------|------------------|-----------|----------|
| 1 | The epic loop reference | references/epic.md owns the loop: validate-first (slices.mjs nonzero blocks claiming), the done-set recipe over progress-<id>.md phase lines, the claimable composition (helper ready set minus ids already holding a progress file), claim-or-resume with the verify-hash drift stop, the worktree fork recipe (commit on the epic branch first, worktree add -b <topic>-<id>, adopt never duplicate), and route-out; the executing skill gains the ## Slice graph detection routing and the epic variant of next-part routing. | — | skill-lint green with the new pins (routing, fork recipe, claimable composition) and the epic.md budget row (406 words, budget 447); E2E gating scenario green; the E2E greps stay red on R2-R4 surfaces as designed |
| 2 | Verify routes, drift stops, and the targeted review | epic.md gains the Ship and landing section: the three verify_mode routes (suite = full check + slice E2E, e2e, none), the verify-hash re-run before landing as a pointer to the claim-resume hard stop, review scoped to the slice per its tag and never whole-epic, and the human-picked landing into the epic branch; the executing ship checkpoint gains the epic pointer. | — | skill-lint green with four new R2 pins (routes, re-verify, review positioning, landing) and the epic.md budget ratcheted to 657 from the measured 597; full suite green except the E2E greps awaiting R3-R4 |
| 3 | Split finalization | pwk-finalizing learns the epic shape: progress-<id>.md joins the discovery, the roster cross-check goes graph-aware (one progress file per graph id, all done, unstarted blocks by name), the merge menu applies to the epic branch itself with per-slice landings noted as already happened, and cleanup removes each ../<repo>-<topic>-<id> slice worktree. | — | skill-lint green with four new R3 pins; finalizing at 1715 words under its 1806 budget; full suite green except the E2E greps awaiting R4 |
| 4 | Integrations and the dogfood | The epic is born in brainstorming (umbrella.md gains the multi-PR opt-in writing a validator-checked ## Slice graph), visible in status (both progress namings in the current-tree pairing, matching the resolver), documented in both guides, with budgets ratcheted by measurement in both checkers (skill-lint table and the slimming E2E ceilings, thirteen loadable files). The dogfood: this leaf was claimed with slice-progress.mjs (hash d2ade96...), forked onto 2026-11-21-repo-contract-awareness-epic-slicing-03-epic-execution-finalize from the topic branch, and lands back into it at its ship checkpoint after the drift re-verify and the suite verify route. | — | feature E2E fully green at 89b6411 (gating composition, shipped-skill prescriptions, dogfood scenario: claimed file, verify-hash exit 0, branch name); skill-lint green with R4 pins; full suite 396 passed |

## Deviation records

<!-- One short paragraph per design-decision reversal -->

R4 dogfood — the loop prescribes forking a worktree per slice, but this leaf's own run forks the branch and executes in the session's tree: a single session cannot hand off to a fresh worktree of itself. Sanctioned by the dogfood criterion's own wording (branch forked and landed; the worktree recipe is prescribed text, lint-pinned). The packet helper additionally learned the inverted progress naming — a gap the dogfood exposed at packet assembly, fixed with its own test (e8c8afa).

## Code digest

### Summary
The epic model is live end-to-end: brainstorming can birth a multi-PR epic (a validator-checked `## Slice graph` in the overview), pwk-executing-tasks routes graph-bearing topics into a reference-owned loop — claim the next ready slice, fork a branch and worktree per slice, gate the ship on the graph row's verify mode, hard-stop on overview-hash drift, land each slice into the epic branch — and pwk-finalizing gains graph-aware fail-closed gates with split-landing semantics. pwk-status pairs both progress namings, the guides document the mode, and the packet helper pairs the inverted naming.

### Flow
- **Spine** — detect `## Slice graph` beside the design → the epic loop → validate → done-set → claimable → claim-or-resume → fork → feature-gate flow → verify route → drift re-verify → slice review → landing menu → epic branch → route out [R1]
- **Spine** — every graph id done → pwk-finalizing: graph gates → learning sweep → dispose one folder → land the epic branch once [R3]
- **Branches**
  - a claimed-but-in-flight slice → not re-claimable; its dependents stay gated [R1]
  - `verify_mode` `e2e` or `none` → lighter or no test gate; the review still fires per the tag [R2]
  - drift at claim-resume or before landing → hard stop; the human re-baselines or aborts [R2]
  - the human picks the multi-PR shape at split approval → the graph is written and validator-checked [R4]
- **Side effects** — reads: overview, design docs, progress files, git · writes: progress-<id>.md, review packets

### Gotchas
- The dogfood's own run forks a branch but executes in the session's tree (a single session cannot hand off to a fresh worktree of itself) — a sanctioned deviation recorded above; the worktree recipe is prescribed and pinned.
- skill-lint and the slimming E2E carry paired budget constants — widened together in the same commit.

### Key files
- `skills/pwk-executing-tasks/references/epic.md` — the loop
- `skills/pwk-executing-tasks/SKILL.md` — detection routing and the ship pointer
- `skills/pwk-finalizing/SKILL.md` — graph-aware gates, split landing, slice cleanup
- `skills/pwk-brainstorming/references/umbrella.md` — epic birth
- `skills/pwk-executing-tasks/scripts/build-review-packet.mjs` — both progress namings
