# Design: epic execution and split finalization

## At a glance

The state layer from slice 02 becomes a workflow: a topic whose `overview.md` carries a `## Slice graph` **is** an epic — slice branches fork from and land into the epic branch `<topic>` one slice at a time, each landing chosen at that slice's ship checkpoint, and the epic branch lands on the parent once, at finalize. The loop lives in one new reference that composes the three shipped helpers plus plain git; executing, finalizing, brainstorming, and status each gain a small lint-pinned integration. No new scripts. ADR 0015 (the epic model) was offered and approved — the executor writes it to `docs/adr/` at execution start, the design phase staying gated.

**Key decisions**
- The `## Slice graph` section itself is the opt-in — no flag, no config; its absence leaves the plain one-PR umbrella untouched.
- Slice branches `<topic>-<id>` fork from and land into the epic branch; the epic branch lands on the parent once at finalize (rejected: slices forking the parent directly — nothing accumulates the epic's state and merge order rides purely on PR sequencing).
- Landing is split per-slice at each ship checkpoint; disposal stays one-folder-once (rejected: land-all-at-finalize — one stop merging N branches couples every slice's landing to the last, the opposite of conflict isolation).
- The loop lives in `references/epic.md` composing slice 02's helpers — no orchestrator script (rejected: every seam already has a tested dependency-free helper).
- Slice skip semantics stay emergent: the done-set reads the phase line only (rejected: a new slice-skip state — the phase vocabulary is a pinned contract, and a skipped slice ships through the existing flow with verdict rows).

| R# | Requirement in one line | Risk |
|----|--------------------------|------|
| 1 | `references/epic.md` owns the epic loop: detect, gate, claim-or-resume, fork, route | low |
| 2 | Verify routes, drift hard stops, and the targeted review positioning | low |
| 3 | Split finalization: graph-aware finalizing gates and per-slice landing semantics | low |
| 4 | Integrations — brainstorming epic birth, status pairing, guides — and the dogfood | low |

## Requirements

### R1: The epic loop reference
`skills/pwk-executing-tasks/references/epic.md` owns the full loop; the executing skill routes into it when the design doc sits beside a graph-bearing overview.

**Acceptance criteria**
- Given a session whose matched design doc sits beside an `overview.md` containing a `## Slice graph` section, When the executing skill routes, Then it enters the epic loop through `references/epic.md` and validates first — `slices.mjs <overview>` exiting nonzero blocks claiming with the errors surfaced verbatim.
- Given an epic topic folder whose `progress-<id>.md` files read `Feature phase: done` for a subset of graph ids, When the done-set recipe — listing the topic folder's `progress-*.md` phase lines header-only — feeds `slices.mjs <overview> --json --done <ids>`, Then the ready list names exactly the unclaimed slices whose dependencies are all done.
- Given a ready slice with no progress file, When the loop claims it, Then `slice-progress.mjs claim` runs with the topic folder and the slice id; given a ready slice with an existing progress file, Then `verify-hash` runs first and any mismatch is a hard stop presenting both hashes.
- Given a claimed slice, When the loop forks, Then the slice's design docs are committed on the epic branch first and the worktree `../<repo>-<topic>-<id>` is added on branch `<topic>-<id>`, adopting an existing worktree on that branch rather than adding a second.
- Given a landed slice, When the loop routes onward, Then the next target is the first ready slice in roster order (the human may name another), or `pwk-finalizing` when every graph id reads done.

### Checkpoints: none
### Review: skip

### R2: Verify routes, drift stops, and the targeted review
Each slice's ship gate follows its graph row's verify mode, re-verifies the contract, then runs the slice's own review — never a whole-epic one.

**Acceptance criteria**
- Given a slice whose graph row reads `verify_mode` `suite`, When its ship gate runs, Then the full check and the slice's feature-acceptance E2E are both required; given `e2e`, Then only the slice E2E; given `none`, Then no test gate runs — a docs-only slice.
- Given any verify mode, When the gate passes, Then the slice's own feature review runs per its design tag after the verify route, scoped to that slice's design and progress — the packet machinery stays per-leaf and no whole-epic review is introduced.
- Given a slice at its ship checkpoint, When landing is about to proceed, Then `verify-hash` re-runs against the current overview bytes; a mismatch hard-stops the landing with both hashes, and only the human re-baselines via `update-hash` or aborts.
- Given a dependency slice whose progress never reaches `done` (a failed requirement), When dependents are gated, Then they never appear in the ready list until the dependency ships — retried, or skipped to ship with verdict rows.

### Checkpoints: none
### Review: skip

### R3: Split finalization
`pwk-finalizing` gains the epic gates: discovery sees the inverted progress naming, the roster cross-check reads the graph, and the merge menu applies to the epic branch itself.

**Acceptance criteria**
- Given `pwk-finalizing` on an epic topic, When it lists progress files, Then `progress-<id>.md` files are discovered alongside `*-progress.md` files.
- Given the roster cross-check on an epic topic, When it applies, Then it requires one `progress-<id>.md` per graph id with every phase line reading `done`; a graph id without a progress file blocks disposal, naming the id — fail-closed, exactly as an unstarted roster leaf blocks today.
- Given the merge-strategy step on an epic topic, When it is presented, Then it applies to the epic branch itself and states that per-slice landings already happened at their ship checkpoints.
- Given slice worktrees that still exist, When cleanup runs, Then each `../<repo>-<topic>-<id>` worktree is removed from the main working tree; an absent worktree is a silent no-op.

### Checkpoints: none
### Review: skip

### R4: Integrations and the dogfood
The epic is born in brainstorming, visible in status, documented in the guides, and shipped by its own last mile.

**Acceptance criteria**
- Given `pwk-brainstorming`'s umbrella flow, When the human picks the multi-PR epic at split approval, Then the overview is written with a `## Slice graph` whose ids equal the roster slugs, whose edges respect roster order, and whose `verify_mode` defaults to `suite`; the one-PR default stays unchanged; the validator accepts the written overview before the design phase ends.
- Given `pwk-status` pairing a design doc to a phase in the current tree, When either progress naming holds the file, Then the phase line is read from `<leaf>-progress.md` or `progress-<leaf>.md` — the same both-namings rule the cross-worktree resolver already applies.
- Given the user-facing guides after the slice, When inspected, Then `docs/workflow-phases.md` and `docs/developer-usage-guide.md` each carry an epic-mode section naming the opt-in graph, per-slice branches and worktrees, the drift hard stops, and split finalization.
- Given this topic after the slice, When its own execution record is examined, Then leaf 03 shipped through the epic loop it introduces: a claimed `progress-<id>.md` with pinned hash, a branch forked from and landed back into the topic branch, and the drift stop and verify route executed — recorded as execution evidence.

### Checkpoints: none
### Review: skip

## Approaches considered

1. **Epic-branch topology (Selected):** Slice branches fork from and land into the epic branch `<topic>`, which lands on the parent once at finalize.
2. **Direct-parent forking (Rejected: no accumulating state):** Slices forking the parent directly leave merge order to PR sequencing alone and give the epic no branch of its own to land once.
3. **Land-all-at-finalize (Rejected: coupled landings):** Merging every slice branch in one final stop couples each slice's landing to the last slice — the opposite of conflict isolation; landing per-slice at each ship checkpoint keeps slices independent.
4. **Inline the loop into the executing SKILL.md (Rejected: budget):** The file sits at 2975 of its 3173-word budget; the loop is reference-shaped detail like resume and review, so it lives in `references/epic.md` with an entrypoint pointer.
5. **An orchestrator script (Rejected: re-wrapping):** Validate, ready, claim, and verify already have tested dependency-free helpers; an orchestrator would wrap them adding no new guarantee.
6. **A new slice-skip state (Rejected: contract churn):** The phase vocabulary is a pinned contract; a human unblocking dependents retries the slice or skips its rows to ship it, so gating needs only the phase line.

## Architecture & Components

- `skills/pwk-executing-tasks/references/epic.md` — the loop: detect and validate, done-set recipe, claim-or-resume, fork worktree, execute (unchanged feature-gate flow), verify route, drift re-verify, targeted review, landing menu, route out.
- `skills/pwk-executing-tasks/SKILL.md` — the detection and pointer in doc discovery; the epic variant of the after-feature-review routing.
- `skills/pwk-finalizing/SKILL.md` — inverted-naming discovery, graph-aware cross-check, epic merge note, slice-worktree cleanup.
- `skills/pwk-brainstorming/references/umbrella.md` (and its SKILL.md pointer) — the multi-PR epic variant at split approval.
- `skills/pwk-status/SKILL.md` — both-namings phase pairing in the current tree.
- `docs/workflow-phases.md`, `docs/developer-usage-guide.md` — epic-mode sections.
- Budget ratchets for every grown or added markdown file, recorded by measurement in the lint table.

## Data flow

```
overview.md (## Slice graph)
   -> slices.mjs validate ── nonzero blocks the loop
   -> done-set (progress-*.md phase lines, header-only)
   -> slices.mjs --json --done -> ready[0]
   -> verify-hash (resume) | claim (new) ── drift = hard stop
   -> commit docs on epic branch -> worktree fork <topic>-<id>
   -> feature-gate flow (progress-<id>.md + progress.mjs)
   -> verify route (suite | e2e | none)
   -> verify-hash re-run ── drift = hard stop
   -> slice feature review (per tag)
   -> landing menu -> epic branch -> worktree removed
   -> (repeat per slice) -> all done -> pwk-finalizing
      graph gates -> learning sweep -> dispose one folder -> land epic branch once
```

## Error handling & Edge cases

- An invalid graph blocks the epic loop entirely; the validator's line-referenced errors surface verbatim.
- A drift mismatch at claim-resume or at landing hard-stops with both hashes; `update-hash` is the sanctioned re-baseline and only the human invokes it.
- A slice carrying a failed requirement never reaches `done`, so its dependents stay unready until it ships (retry, or skip with verdict rows reconciled per the existing flow).
- `claim` refusing an existing progress file plus worktree adopt-if-exists closes the double-claim race; a second session finding the worktree resumes.
- Finalizing fails closed on any unstarted graph id, exactly as it does today for an unstarted roster leaf.
- Uncommitted planning docs cross the worktree boundary through the existing commit-first rule; nothing in the epic loop bypasses it.

## Testing strategy

- `tests/skill-lint.mjs`: a measured budget row for `references/epic.md` plus ratchets for the grown files; marker pins for the detection step, the ready-set routing, both drift hard stops, the three verify-route values, the landing menu at the slice ship checkpoint, the finalizing graph gate and inverted-naming discovery, the both-namings status pairing, and the brainstorming epic variant — each pin landing red before its skill-text edit.
- A fixture E2E: an epic topic folder with one slice `done` and one not yields no ready slice from the done-set recipe plus `slices.mjs --json --done`; both done yields exactly the third — the gating composition the loop routes on; the shipped-skills greps ride the same file.
- The helpers' own behavior stays covered by the slice-02 suites; this slice's new surface is skill text and docs, asserted by the lint pins.
- The dogfood (leaf 03 shipping through its own loop) is execution evidence recorded in the progress file, not a test — the E2E self-host scenario from slice 02 already validates this repo's overview, and it keeps skipping with reason after disposal.

## Feature acceptance

- Given a fixture epic topic whose first slice reads `done` and whose second does not, When the done-set recipe feeds `slices.mjs <overview> --json --done <ids>`, Then no slice is ready; given the second also `done`, Then the ready list is exactly the third slice — the gating the loop routes on.
- Given the shipped skills after the slice, When their texts are inspected, Then the epic detection step, the three verify-route values, both drift hard stops, the landing menu at the slice's ship checkpoint, the finalizing graph gate, and the brainstorming epic birth are each present and pinned.
- Given this repository after the slice, When the execution record is read, Then this leaf shipped through the epic loop it introduces — the flow's first user is the slice that ships it.

### Feature review: auto

> Design review: unavailable — no spawn capability in session (host tools: read/bash/edit/write/codemode; codemode ALL_TOOLS: read/bash/edit/write; MCP tool searches empty; no delegation provider installed, .agents/agents/ absent; kit role file present at agents/pwk-design-reviewer.md but no mechanism to spawn it)
