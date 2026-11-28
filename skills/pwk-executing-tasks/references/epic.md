# Epic execution

Read when the design doc's topic folder carries an `overview.md` with a `## Slice graph` section — the section is the opt-in. A topic without it is a plain umbrella; nothing here applies. The loop composes the slice-graph helpers plus plain git and introduces no new state: validation, gating, claiming, and drift protection all ride `slices.mjs` and `slice-progress.mjs`.

## Loop

1. **Validate the graph** — run `node "<skill-dir>/scripts/slices.mjs" "<topic folder>/overview.md"` first. A nonzero exit blocks the loop: surface the line-referenced errors verbatim and stop — never claim against an invalid contract.
2. **Done set** — the topic folder's `progress-<id>.md` files, header-only: an id is done when its `Feature phase:` line reads `done` (`grep -m1 '^Feature phase:'`). A slice that never ships never reaches `done`, so its dependents stay gated until it is retried or skipped to ship with verdict rows — no new slice-level state.
3. **Claimable** — feed the done ids to `node "<skill-dir>/scripts/slices.mjs" "<overview>" --json --done <ids>`; the claimable set is the ready list minus ids that already have a `progress-<id>.md` (claimed or in flight). The next slice is the first claimable in roster order; the human may name another.
4. **Claim or resume** — no progress file: `node "<skill-dir>/scripts/slice-progress.mjs" claim --topic-dir <topic folder> --id <id> --branch <topic>-<id>` (the claim refuses existing files — the re-claim race is closed — and pins the SHA-256 of the overview bytes). Existing progress file: run `node "<skill-dir>/scripts/slice-progress.mjs" verify-hash --file <progress-<id>.md> --overview <overview.md>` first — a mismatch is a hard stop presenting both hashes; only the human re-baselines via `update-hash` or aborts. Then resume per the main skill's resume flow.
5. **Fork** — commit the slice's planning docs on the epic branch `<topic>` (the topic folder slug) first — uncommitted docs never cross a worktree boundary — then add the slice worktree: `git worktree add -b <topic>-<id> ../<repo>-<topic>-<id>`. Adopt a worktree already on that branch rather than adding a second (one worktree per branch, per the workspace reference); a session that cannot move into the worktree hands off to a new session there.
6. **Execute** — the standard feature-gate flow of the main skill, unchanged, with `progress-<id>.md` as the progress file; `progress.mjs` drives rows and phases over the epic header lines untouched.

## Ship and landing

The slice's ship checkpoint follows the graph row's `verify_mode` — the route gates tests only; the slice's own review always runs per its design tag afterward:

- `suite` — the full check **and** the slice's feature-acceptance E2E.
- `e2e` — the slice's feature-acceptance E2E alone.
- `none` — no test gate; a docs-only slice still ships through the checkpoint and its review.

Before landing proceeds, re-run `verify-hash` against the current overview bytes — the contract must not have drifted while the slice executed; on mismatch the same hard stop as claim-resume applies (re-baseline via `update-hash`, or abort the landing).

The review is the slice's own feature review per its `### Feature review` tag, scoped to that slice's design and progress, never whole-epic; the packet machinery stays per-leaf. It runs after the verify route.

At the checkpoint the human picks the landing into the epic branch `<topic>` from the menu finalizing offers (PR / rebase-ff / squash / merge-commit); parent-side commands run from the main working tree, and the slice worktree is removed after the branch lands — a branch checked out in a worktree cannot be deleted.

## Routing out

After a slice lands, loop back to step 3 for the next claimable slice. When every graph id reads `done`, suggest `/skill:pwk-finalizing` — its graph-aware gates take over from there.
