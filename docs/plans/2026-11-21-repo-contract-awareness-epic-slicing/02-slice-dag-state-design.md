# Design: pwk-slices DAG state

## At a glance

Epic execution (slice 03) needs three state primitives that do not exist yet: a validated slice DAG derived from the topic's overview, per-slice progress files pinned to the overview contract by hash, and a cross-worktree status resolver. This slice delivers them as dependency-free Node helpers under the executing-tasks and pwk-status skills — pure modules with thin CLI wiring — plus the pwk-status step that renders worktree state and a self-hosted `## Slice graph` in this topic's own overview. An ADR was offered and approved for the epic-state encoding; the human records it in `docs/adr/` (the design phase stays gated).

**Key decisions**
- The slice graph lives inside `overview.md` as a `## Slice graph` table, so the SHA-256 hash stored per slice pins the entire contract — roster and graph (rejected: a separate `pwk-slices.md` manifest — two files can drift independently of the hash; the lint-pinned roster heading survives either way).
- `progress-<id>.md` files reuse the standard progress schema plus two header lines; a minimal claim/hash helper creates them and `progress.mjs` keeps row and phase updates (rejected: full command parity — roughly 120 duplicated lines of mutation logic that can drift apart).
- The resolver associates topics per worktree and emits JSON; state mapping and rendering stay in the skill (rejected: skill-side association — correlation logic belongs where it is deterministically testable).
- Graph rows are a markdown table parsed with the kit's unescaped-pipe split (rejected: YAML frontmatter — needs a mini-parser and breaks the markdown-native conventions).

| R# | Requirement in one line | Risk |
|----|--------------------------|------|
| 1 | `slices.mjs` parses and validates the overview's slice graph with named line-referenced errors and a `--json` gating output | low |
| 2 | `slice-progress.mjs` claims `progress-<id>.md` files pinned by a SHA-256 overview hash, with verify and update contracts | low |
| 3 | `worktree-status.mjs` resolves worktrees, git status, and in-flight topics as JSON | low |
| 4 | pwk-status renders the worktree overlay and this topic's overview self-hosts the real slice graph | low |

## Requirements

### R1: Slice graph parser and validator
`slices.mjs` parses an overview's roster and `## Slice graph` table, validates the DAG, and reports a machine-readable gating state.

**Acceptance criteria**
- Given an overview whose roster and graph name the same ids with resolvable `depends_on` edges and valid `verify_mode` values, When `slices.mjs <overview>` runs, Then it exits 0 and prints nothing.
- Given that overview, When `slices.mjs <overview> --json` runs, Then stdout is parseable JSON carrying one entry per slice with `id`, `dependsOn` (id list), and the effective `verifyMode`, plus the roster order and a `ready` list equal to the dependency roots.
- Given that overview with `--done <comma-separated ids>`, When `--json` runs, Then `ready` equals exactly the ids whose `dependsOn` are all within the done set.
- Given a graph row whose `depends_on` names an id absent from the graph, a row depending on itself, a duplicated id, or an empty id cell, When validation runs, Then the process exits 1 and stderr names the violated rule with the offending row's line number.
- Given a graph containing a dependency cycle, When validation runs, Then stderr names the cycle and lists the ids on the cycle path.
- Given a graph id that no roster item names, a roster slug absent from an existing graph, or a roster order where an id precedes one of its own dependencies, When validation runs, Then the process exits 1 with a message naming the violated rule.
- Given a `verify_mode` cell of `—` or empty, When parsing runs, Then the effective mode is `suite`; given any other value outside `suite | e2e | none`, Then validation exits 1 naming the cell's line.
- Given an overview with no `## Slice graph` section, When `slices.mjs` runs, Then it exits 0 and `--json` reports an empty slice list with the roster order intact.
- Given a graph row with a cell count that does not match the table header, When parsing runs, Then the process exits 1 with the row's line number.

### Checkpoints: none
### Review: skip

### R2: Per-slice progress helper with overview hash
`slice-progress.mjs` creates and hash-pins one progress file per slice, named `progress-<id>.md` in the topic folder — the inverted name deliberately escapes `*-progress.md` leaf discovery.

**Acceptance criteria**
- Given a topic folder with an `overview.md` whose roster names `<slug>` and a `<slug>-design.md` containing requirement headings, When `slice-progress.mjs claim --topic-dir <dir> --id <slug>` runs, Then `progress-<slug>.md` exists with the standard header fields (`Feature phase: e2e-written` when the design has a feature-acceptance section, else `implementing (0/N)`; `Setup: pending` when the design has a setup section, else `Setup: n/a`; ISO `Started`/`Last updated` stamps), a `Slice: <slug>` line, an `Overview hash:` line equal to the SHA-256 hex of the overview's raw bytes recomputed independently, and Requirements plus Execution-summary rows for every design requirement heading.
- Given a claim whose target file already exists, whose overview or design file is missing, whose id is not a roster slug, or whose design has zero requirement headings, When claim runs, Then it exits 1 naming the refusal and writes no file, leaving any existing file byte-identical.
- Given a claimed file whose overview is byte-identical to claim time, When `slice-progress.mjs verify-hash --file <f> --overview <o>` runs, Then it exits 0; given any overview byte changed, Then it exits 1 and prints both the stored and the current hash.
- Given a changed overview, When `slice-progress.mjs update-hash --file <f> --overview <o>` runs, Then the stored hash equals the current overview bytes and the `Last updated` stamp advances.
- Given a claimed file, When `progress.mjs set`, `set-row`, or `append-summary` runs against it, Then each succeeds and leaves the `Slice:` and `Overview hash:` lines byte-identical.

### Checkpoints: none
### Review: skip

### R3: Worktree and git status resolver
`worktree-status.mjs` enumerates git worktrees with per-worktree status and in-flight topics as one JSON document.

**Acceptance criteria**
- Given a git repository with a seeded history and a second worktree holding a dirtied file, When `worktree-status.mjs` runs from inside the repository, Then stdout is parseable JSON listing both worktrees, each with `path`, `branch`, and a `dirtyCount` that is 0 for the clean tree and at least 1 for the dirtied one.
- Given a worktree whose `docs/plans` holds an active topic folder, When the resolver runs, Then that worktree's entry carries the topic slug and each leaf's `Feature phase` header value; folders under `completed/` are excluded.
- Given a directory outside any git repository, When the resolver runs, Then it exits 1 with a stderr message naming the failure.
- Given a bare entry or a detached-HEAD worktree in the list, When the resolver runs, Then the entry reports `bare: true` without a status scan, or `branch` null, respectively; a worktree without `docs/plans` reports an empty topic list.
- Given a worktree whose path contains a space, When the resolver runs, Then that worktree is still reported — git runs without shell interpolation.

### Checkpoints: none
### Review: skip

### R4: pwk-status worktree overlay and self-hosted slice graph
The status skill renders resolver output, and this topic's own overview carries the real graph the validator proves.

**Acceptance criteria**
- Given the shipped `skills/pwk-status/SKILL.md`, When inspected, Then a worktree-overlay step invokes `scripts/worktree-status.mjs` and specifies rendering one line per worktree beyond the current one — path, branch, dirty count, topics with phases — folded into the umbrella roll-up so cross-worktree topics count toward their topic's state.
- Given this topic's `overview.md` after the slice, When `slices.mjs` runs against it, Then it exits 0 and `--json` reports the three-part chain with each part's `verifyMode` equal to `suite`.
- Given this topic's `overview.md` before and after the slice, When the roster lines are compared, Then every `## Parts (build order)` line is byte-identical — the graph is appended, the roster untouched.

### Checkpoints: none
### Review: skip

## Approaches considered

1. **Graph inside `overview.md` (Selected):** A `## Slice graph` table beside the roster keeps one contract file; the stored hash pins roster and graph together; the lint-pinned roster heading and item shape are untouched.
2. **Separate `pwk-slices.md` manifest (Rejected: drift):** A second file can change while each slice's stored hash still matches the overview, so the pin protects less than it appears to.
3. **Full-parity slice progress helper (Rejected: duplication):** Re-implementing every `progress.mjs` command for slice files duplicates mutation logic that then drifts; the standard helper already tolerates the two extra header lines, pinned by a criterion.
4. **Skill-side topic association (Rejected: untestable correlation):** Matching worktrees to topics in skill prose is exactly the kind of logic that belongs in a deterministic, fixture-tested helper.
5. **YAML frontmatter graph (Rejected: parser cost):** The kit parses markdown tables with an unescaped-pipe split everywhere; a YAML subset would add a second parsing discipline for no consumer benefit.

## Architecture & Components

- `skills/pwk-executing-tasks/scripts/slices.mjs`: importable `parseSlices(text)` (roster items, graph rows, parse errors) and `validateGraph(roster, graph)` (semantic errors); CLI wiring with `--json` and `--done`. Validation runs parse-then-validate; nothing is written.
- `skills/pwk-executing-tasks/scripts/slice-progress.mjs`: `claim` (create-only), `verify-hash`, `update-hash`. `claim` reuses `parseSlices` for roster membership, parses `<slug>-design.md` requirement headings for the seeded rows, and accepts an optional `--branch <value>` for the `Branch:` header line (default `—`). Atomic tmp-plus-rename writes; a refusal leaves the target byte-identical.
- `skills/pwk-status/scripts/worktree-status.mjs`: `execFileSync` git calls (no shell), porcelain worktree parse, header-only topic scan per worktree, JSON to stdout, human errors to stderr.
- `skills/pwk-status/SKILL.md`: the overlay step and its render contract; the existing "a worktree has its own docs/plans/" note gains the resolver pointer.
- `docs/plans/2026-11-21-repo-contract-awareness-epic-slicing/overview.md`: the appended `## Slice graph` — a sanctioned, human-approved deviation from the umbrella reference's no-mutation rule, recorded here and in the progress deviation log at execution.

## Data flow

```
overview.md ──> slices.mjs ──> validated graph ──> --json ready set (slice 03 gating)
overview.md + <slug>-design.md ──> slice-progress.mjs claim ──> progress-<slug>.md (Overview hash)
overview.md bytes drift ──> verify-hash exit 1 (both hashes) ──> slice 03 hard stop
git worktrees ──> worktree-status.mjs ──> JSON ──> pwk-status overlay rendering
```

## Error handling & Edge cases

- All helpers validate every input before mutating; writes are atomic (temp file plus rename); refusals exit 1 with a message naming the rule or refusal and the offending line where one exists.
- `claim` refuses an existing target, missing overview or design, a non-roster id, a design with zero requirement headings, and symlinked path components.
- A second `## Slice graph` heading in one overview is a parse error; a graph section with rows but missing ids is the roster-mismatch error, never silently ignored.
- The resolver treats a failed git invocation as exit 1 (non-git directory), skips the status scan for bare entries, reports detached heads with a null branch, and reports worktrees without `docs/plans` as topic-less rather than failing.
- The graph format's permanent documentation home arrives with slice 03's epic-flow skills; this design doc is the interim contract, pinned by the validator and tests.

## Testing strategy

- `tests/slices.test.ts`: each named error class against fixture overviews, plain-umbrella validity, `--json` shape, roots versus `--done` ready sets, verify-mode normalization, row-shape errors.
- `tests/slice-progress.test.ts`: claimed-file schema with the hash recomputed independently via `node:crypto`, every refusal, verify and update contracts, and the `progress.mjs` tolerance pin over a claimed file.
- `tests/worktree-status.test.ts`: git fixture seeded with an `--allow-empty` commit (history depth for worktree operations), a second worktree added and dirtied, JSON assertions, non-git exit 1, detached and bare entries, a worktree path containing a space.
- `tests/skill-lint.mjs`: pins for the pwk-status overlay step and the `## Slice graph` heading and table-header shape, added red before the skill-text edit lands green.
- Feature E2E (`tests/slice-dag-state.e2e.test.ts`): the composed temp-repo scenario plus the repo-overview acceptance, skipping with the reason in the test name once this topic's folder is disposed — the pinned artifact is ephemeral by design.
- Package integrity: the new `skills/pwk-status/scripts/` directory ships wholesale with `skills/`; any resource enumeration test that must learn the new script is updated in the same commit as the file (one green point).

## Feature acceptance

- Given a temporary git repository whose epic overview carries a roster and a two-slice graph (one root, one dependent), When `slices.mjs` validates it and runs again with `--json --done <root>`, Then the first run exits 0 and the second reports a ready set of exactly the dependent slice; When `slice-progress.mjs claim` creates the dependent's progress file and any overview byte then changes, `verify-hash` exits 1 printing both the stored and current hashes; When a second worktree is added and dirtied, `worktree-status.mjs` reports both worktrees with the topic and its phase — the complete state layer slice 03 gates on.
- Given this repository after the slice, When `slices.mjs` runs against this topic's `overview.md`, Then it exits 0 and reports the three-part chain with every `verifyMode` equal to `suite`.

### Feature review: auto

> Design review: unavailable — no spawn capability in session (host tools: read/bash/edit/write/codemode; codemode ALL_TOOLS: read/bash/edit/write; MCP tool searches empty; no delegation provider installed, .agents/agents/ absent; kit role file present at agents/pwk-design-reviewer.md but no mechanism to spawn it)
