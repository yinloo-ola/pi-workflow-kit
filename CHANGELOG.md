# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [2.14.0] - 2026-11-27

### Added

- **Repo contracts reach fresh-context reviewers.** A dependency-free helper (`repo-rules.mjs`) extracts a bounded digest of `docs/lessons.md` bullets and `AGENTS.md` contract blocks (comment markers, or `## Contracts` / `## Invariants` / `## Engineering Rules` headings; 120-line/4096-byte cap with a truncation notice), and `build-review-packet.mjs` embeds it as a `## Repo Rules Digest` immediately before the diff. The design, spec, and hazard reviewer roles audit against it, and brainstorming treats repo-required persistence and external contracts (SQL DDL, index tables, payload schemas, state machines) as design-doc "what" while internal recipes, helper signatures, and test lists stay excluded.
- **The epic: opt-in multi-PR DAG execution with worktree conflict isolation** (ADRs 0014/0015). A `## Slice graph` table in the topic overview — ids, `depends_on` edges, `verify_mode` — opts a topic into epic mode: `slices.mjs` parses and validates the graph (named, line-referenced errors) and reports a ready set over a done set; `slice-progress.mjs` claims `progress-<id>.md` files pinned by the SHA-256 of the overview bytes (`verify-hash` hard-stops on drift, `update-hash` is the sanctioned re-baseline); `worktree-status.mjs` resolves every sibling worktree's git state and in-flight topics as JSON, feeding a new pwk-status overlay; `references/epic.md` owns the loop — claim the next ready slice, fork a branch and worktree per slice, gate the ship on the graph row's verify mode, re-verify the hash before landing, land each slice into the epic branch at its ship checkpoint. `pwk-finalizing` gains graph-aware fail-closed gates and split finalization, brainstorming can birth epics at split approval, `pwk-status` pairs both progress namings, and the review-packet helper accepts either naming.

## [2.13.0] - 2026-11-27

### Changed

- **The smell review runs on a thermo-nuclear maintainability standard.** The `pwk-smell-reviewer` checklist is replaced by a compressed structural-simplification standard — code-judo restructurings, the 1,000-line threshold, spaghetti-growth and boundary policing, abstractions not earning their keep, few high-conviction findings over nit lists — replacing the shallow-modules/duplication/seams/naming bullets. The inline `pwk-code-review` smell step mirrors the same bullets, and skill-lint pins the five shared sentences (plus the retired ones, against reintroduction) line-completely across both files. The role ships `thinking: medium` (hazard stays `low`); its name, review tag, and the `--fast-model` wiring are unchanged.
- **The packet fixture isolates its git config.** `tests/node-helpers.test.ts` builds its reproducible fixture repo with `GIT_CONFIG_GLOBAL`/`GIT_CONFIG_SYSTEM` pointed at `/dev/null`, so a contributor's global gitconfig (signing, trailers) can no longer change the fixture hashes and break the byte-identical golden comparison.

## [2.12.0] - 2026-11-01

### Added

- **Fresh-context design review closes brainstorm (step 8).** Non-trivial designs get one review of the written design doc by a new canonical role, `pwk-design-reviewer` — six checks (probe-ability, unstated assumptions, missing edge/error cases, internal consistency, code grounding, slicing), numbered findings with a `blocker | gap | note` severity. Findings resolve with the human — fix (edit + re-validate), reject (`(rejected: …)` in Key decisions), defer (human-set tags only); one round, re-review on request; the approval gate closes the phase. Umbrella leaves are reviewed when written, so later slices are checked against implemented predecessors.
- **Spawn-or-skip delegation for the design review** (ADR 0013): the ladder is a compatible provider with the installed role, then any generic subagent capability framing the role file (installed copy, else the packaged one), then a recorded `Design review: unavailable` with the enumeration result — never an inline pass. A failed, empty, or truncated report is a failed spawn (retry once). The provider contract documents the deliberate divergence from the execute-time inline fallback.

### Changed

- **`/pwk-setup` installs six canonical roles**; `--all-roles` covers all five reviewers, the count now derived from the role list. The design reviewer ships at judgment tier (`max_turns: 40`, no `thinking`) and is not a fast-tier role; bare `--fast-model` still hints only smell/hazard.

## [2.11.1] - 2026-10-15

### Fixed

- **The review fallback no longer fires on a hidden tool.** Under a tool-hiding executor (pi 1.2.0 with `codemode` in `only` mode) the spawn tool is callable but absent from the model's visible tool list; `pwk-executing-tasks` read that absence as "no delegation capability" and ran the four reviewer roles inline. The review mechanics now gate the inline fallback on an enumeration (`Array.from(ALL_TOOLS)`), the entrypoint points at the rule, the recon step names the trap, the provider contract defines absence as an enumeration result, and `skill-lint` gained a check that holds the rule.

## [2.11.0] - 2026-10-15

### Added

- **Deterministic helpers replace the workflow's hand-edited steps.** `progress.mjs` is the only writer of the progress file's structural slots — phase, setup, a requirement row's done cell and commit, execution-summary content — and refuses anything it cannot validate, leaving the file byte-identical. `ref.mjs` prints one anchored section of a reference file, so a step loads the section it needs instead of the whole document. `stage-check.mjs` fails when the tree holds uncommitted or untracked paths outside `docs/plans/`, which keeps the reviewed diff and the shipped diff the same.
- **Two new `skill-lint` checks.** Every reference pointer must resolve — the file exists, and the anchor matches a heading under the slug rule — and the recon step must enumerate the session's capabilities before it reports one missing.
- **The pin checker takes a revision and gates on it.** `tests/tools/pins-lost.mjs` gained `--against <rev>` and a non-zero exit that names every lost phrase.

### Changed

- **One runtime: the two Python helpers became dependency-free Node scripts** (ADR 0011). `validate-design.py` and `build-review-packet.py` are ported and proven against goldens recorded from the originals while both existed — the validator matches exit codes and diagnostics case by case across nine fixtures, and the packet builder produces a byte-identical packet. The Python 3.9+ prerequisite retires from the skills, `AGENTS.md`, and the guides.
- **Guards fail closed and carry no bypass** (ADR 0012). No `--force` and no warn-and-continue: every refusal names the file, path, or value at fault, and the human's `git` is the visible override.

## [2.10.0] - 2026-10-14

### Added

- **The word-budget ratchet.** `skill-lint` holds a per-file budget (measured count plus 10% headroom, rounded up) and a corpus ceiling, and fails by file name and count when either is exceeded; budgets ratchet from achieved counts rather than a target percentage (ADR 0010). The five skill-text editorial rules are recorded in `AGENTS.md` as `E1`–`E5`.
- **A fidelity/cost probe kit** — `tests/evals/skill-slimming/`: protocol, fixture task, usage parser, validator, fixtures, and one recorded run in `runs/2026-10-14/` with its transcripts, recomputed usage lines, and transcript hashes.

### Changed

- **Skill text is 16.3% smaller: 15,360 → 12,857 words across the eleven markdown files a host loads**, with every pinned phrase, command recipe, and contract line intact. Cut per file: `umbrella.md` 31.6%, `resume.md` 30.5%, `executing-tasks/SKILL.md` 26.8%, `review.md` 24.5%, `progress-format.md` 22.4%, `design-format.md` 12.7%, `finalizing/SKILL.md` 10.2%, `brainstorming/SKILL.md` 7.8%, `code-review/SKILL.md` 4.5%, `status/SKILL.md` 3.0%.
- **The probe validator reports the cost direction instead of requiring it** (ADR 0009). Six authorized sessions — baseline 2.9.0 versus the slimmed kit, three trials each — held every behavior assessment with no regression, and the candidate median came in 1.3% higher, inside the run-to-run spread. Smaller corpus and cheaper sessions are reported as two separate facts.

## [2.9.0] - 2026-10-14

### Added

- **PRD brief**: brainstorming opens with a cited, zero-context brief (background / current situation / the delta) when source material exists; the human corrects it before any requirement is written.
- **Decide-by-experiment tier**: frontier questions answerable by running something settle by bounded sketches (`(settled by sketch: …)` proof clause; `INCONCLUSIVE` returns the question with context).
- **Probe test**: a criterion is ready only when its `Then` names an outcome a command can observe.
- **Evidence rows**: the execution summary gains an `Evidence` column — plain words plus pointer (commit, `file:line`, command + observed line, or the single probe test); no requirement is ✅ without one; the ship digest quotes them.

### Changed

- The shipped "no test names" execution-summary rule is amended: one probe test may be named inside `Evidence`, never a list.

## [2.8.1] - 2026-10-02

### Added

- **The kit prefers sandboxed batch executors where the host grants them.** The canonical tool-freedom clause in all six skills names pi's `codemode` (pi ≥ 1.0.0) as the framed instance of the "sandboxed batch executor" archetype, and the four discovery-sweep sites (status, brainstorming, executing, finalizing) demonstrate the batched shape with a byte-pinned canonical script — one executor call lists in-flight designs and extracts every topic's phase header-only, with the pinned `grep -m1` recipe embedded verbatim. The prescription sweep now reads `javascript`/`js` fences (keyed `command:` literals and first-positional `tools.*()` strings classified like inline bash), so prescriptions cannot hide inside codeme-shaped blocks; the developer guide carries a dated known-instances table (pi `codemode`, opencode v2 `execute`, Claude API Programmatic Tool Calling, Claude Code CLI REPL mode experimental, zcode/commandcode absent); and the guard announces codemode once per session when the tool is active and the guard is not pinned off.

## [2.8.0] - 2026-09-29

### Changed

- **Tool prescriptions in kit prose are now invariants with canonical examples.** All six `SKILL.md` carry one byte-identical tool-freedom clause after their intro paragraph: when the host grants a better tool for an operation (a sandboxed batch executor, a structured file API), the better tool wins and every shown recipe is a fallback — the kit's own `scripts/` helpers and plain `git` invocations are the exact exceptions, where deterministic output is the point. `pwk-finalizing`'s two disposal blocks each state the disposal invariant (folder unit, whole-move verification) immediately before their bash examples, commands unchanged and still byte-pinned. All five `agents/pwk-*.md` role contracts now read their `tools:` frontmatter as a minimum grant requested of the provider, not a prescription; the four reviewers keep their byte-identical shared conduct block.

### Added

- **A prescription sweep in skill-lint keeps prescriptions from coming back.** Every inline-code command and fenced bash block in a skill's contract content (`SKILL.md` + `references/` + `scripts/`, the set skill-lint already concatenates) must be sanctioned — `git`/`gh`, kit `scripts/` helpers, `npm run check|test`, the pinned disposal commands, and the deliberate pins reconciled on first run (python3 interpreter probes, the `grep -m1 '^Feature phase:'` header-extraction recipe, `ls docs/plans/` verification) — or sit in a sentence framed as one example (`e.g.`, `equivalent`, `one example`, `whatever`, `your harness`). Violations fail naming the file and the command; the shared rule lives in `tests/prescription-sweep.mjs` (unit-tested) and is exercised end-to-end by the feature E2E, which copies the kit, injects a bare `rm foo.txt` prescription into each skill, and asserts skill-lint fails naming file and command.

## [2.7.0] - 2026-09-23

### Changed

- **Progress and review-packet headers render one field per line.** The progress-file template, the create-progress skill skeleton, and the packet's `Base:`/`Head:` pair now separate every header field with a blank line — CommonMark was merging the consecutive plain lines into one run-on paragraph in every preview (GitHub, VS Code). Extraction is unchanged: every consumer still matches fields at line start (`grep -m1 '^…'`, `startswith('Design: ')`, `^Design: …$`), so old compact progress files and new blank-line files both parse with no migration; the packet-builder suite now carries fixtures for both shapes.

## [2.6.0] - 2026-09-18

### Changed

- **Structured digest sections render as markdown lists.** The code digest's `### Flow` is now a bullet list — bold `Spine`/`Branches`/`Side effects` labels, one bullet per arrow-chain hop line, nested bullets per branch, `· `-separated reads/writes — instead of bare label lines with 2-space indents, which every CommonMark renderer collapses into one run-on paragraph (lazy continuation). `### Gotchas` and `### Key files` prescribe one bullet per item, and `pwk-walkthrough`'s Key flows prescribe one flow per bullet line. All Flow content rules (symbol-labelled hops, `[R#]` tags, `was:` clauses, honest-optional sections, ~15-line cap) are unchanged. The new template claims are pinned test-first, and an independent property check fails on any non-list content line in the Flow template span.

## [2.5.0] - 2026-09-17

### Changed

- **Phase skills are slimmed into skill-local contracts and deterministic helpers.** `pwk-brainstorming` and `pwk-executing-tasks` now keep their detailed contracts in `references/` (`design-format.md`, `umbrella.md`; `progress-format.md`, `resume.md`, `review.md`) loaded at their decision points, with compact contract indexes left in the entrypoints. Structural design validation and review-packet assembly moved from prose recipes to read-only, stdlib-only Python 3.9+ helpers (`scripts/validate-design.py`, `scripts/build-review-packet.py`) — **Python 3 is now a declared prerequisite for those two steps** (reported as a blocker when absent; no auto-install, no fallback). Packet bounds stay explicit and immutable (Commit-column parents; no merge-base guessing), packet writes are atomic, and no packet byte passes through model output. Behavioral fidelity and complete-run token savings were established by the recorded baseline/candidate evaluation (`tests/evals/simplify-workflow-skills/`, env-gated via `PWK_EVAL_REPORT` — no paid runs inside `npm test`).

## [2.4.0] - 2026-09-14

### Removed

- **Legacy 1.x support is dropped (breaking)** — the kit no longer routes or disposes pre-2.0 artifacts, and no migration is provided. Discovery covers `*-design.md` only (no `*-implementation.md` stem-matching), the `feature-spec-paused` / `feature-complete-paused` phase values are gone from the executing resume map, status mappings, and the finalizing gate, and the flat per-file disposal globs (`-design/-implementation/-progress/-review-packet/-notes`) are retired — the topic folder `docs/plans/<date>-<topic>/` is the only disposal unit. A legacy `spec` checkpoint value no longer resolves silently; the tag enum is `none | full`.
- The dead `⏸ tests` per-req ceremony cell is gone — no `### Checkpoints` tag produces it (`full` fires the two stops).
- **`pwk-diagnose` is gone (breaking)** — the skill directory and its guard unlock entry are deleted, so `/skill:pwk-diagnose` no longer resolves and no longer exits the gated phase. The kit never used it; any open-source debugging skill covers the need. `UNLOCK_SKILLS` is now `pwk-executing-tasks`, `pwk-finalizing`, `pwk-code-review`, `pwk-walkthrough`.

### Fixed

- **Skill coherence sweep** across all six skills:
  - The trivial fast-path design doc now explicitly omits `## Feature acceptance` (the full existing suite is its ship gate), and `pwk-executing-tasks` handles its absence at every point — first run (skip E2E + notice), resume (no E2E write), and the ship gate — instead of the audit unconditionally demanding the section.
  - The requirement row's `✅` has one owner: `pwk-code-review` reports findings and never edits the progress file; the executing loop flips `🔄`→`✅` (and writes the execution-summary row in the same step) only after a per-requirement review returns clean. Previously the executing loop marked `✅` at commit while the review contract expected the row to still be `🔄`.
  - The per-requirement review is sequenced into the implement loop (commit → review → mark ✅) instead of running after the row was already marked `✅`.
  - `pwk-walkthrough`'s contract no longer claims finalize suggests it — the offer lives at the ship checkpoint when the digest's Flow outgrows its cap, as `pwk-executing-tasks` already stated.
  - The ADR path names its real mechanism: the human writes the approved ADR or briefly runs `/pwk-guard off`; the design phase never unlocks `docs/adr/`. The single-decision approval is an "ADR offer", not an "unlock".
  - Brainstorming now uses the `<date>-<topic>` placeholder and the `<leaf>-review-packet*.md` glob consistently (was `<date>-<umbrella>` and `*-review-packet.md`), and the ship-checkpoint heading drops the retired `feature-complete` name.
  - `pwk-finalizing` verifies the repo root before running the suite, and its stale `-notes.md` disposal glob (no skill ever created one) is gone.
  - The spec-reviewer role contract keys its coverage table to the design doc's `### R<n>:` headings as carried verbatim in the packet's `## Acceptance criteria` section (was `## Requirement N` — a heading shape the packet has never carried), and the tracing role traces against the acceptance criteria and the feature-acceptance E2E scenarios (was "the integration tests", the stale term the inline path already routed around). Both test pins re-anchored; skill-lint now bans the retired terms in the role contracts too.
  - A trivial design doc's feature review is explicit: its missing `### Feature review` tag defaults to `auto` and runs at the ship checkpoint (typically one inline pass) — "always present, never per requirement" previously left the trivial path ambiguous.
  - The umbrella next-leaf suggestion distinguishes unstarted (no progress file → `/skill:pwk-brainstorming`) from mid-flight (progress file not `done` → resume `/skill:pwk-executing-tasks`) leaves instead of always proposing a brainstorm.
  - `pwk-code-review`'s per-requirement scope names the real invocation paths — `Review: inline`, or inline-completing a missing delegated role when the tag is `parallel` (four roles, not this skill, run that review).
  - `pwk-finalizing`'s pre-check item 4 (roster cross-check) is a list item again — it was glued to the end of item 3.
  - The inventory docs name walkthrough wherever the unrestricted-phase list appears (oversight-model, developer-usage-guide), and oversight-model's recon-fallback wording matches the skill (the same five-section recon inline, not "the role inline").
- **Second coherence pass** (re-review after the sweep above):
  - The trivial fast-path no longer claims to "skip steps 3–7" — step 7 writes the design doc the same bullet mandates. It skips steps 3–6 (the dialogue, recon, and approach rounds) and compresses step 7 into the one-turn minimal doc.
  - The umbrella next-leaf suggestion now keys brainstorm-vs-execute on the leaf's design doc, not the progress file alone: a designed-but-never-executed leaf (design doc, no progress file) routes to `/skill:pwk-executing-tasks` — the same state `pwk-status` renders as `design` — instead of being bounced back to a brainstorm that would re-design an approved doc.
  - `pwk-status`'s `N/N` tally is scoped to the Requirements table (`sed` range past `## Execution summary`): the Execution summary rows share the same `| <n> |` row shape, so the bare grep double-counted every requirement (verified: 6 for a 3-requirement file). `pwk-finalizing`'s ❌/⏭ verdict greps are likewise scoped to Requirements-table rows, matching their own "verdict rows in the Requirements table" claim.
  - `pwk-code-review` works from the review packet the executing skill already assembled (feature or `-r<N>` per-requirement) instead of re-deriving the span it names as the scope of record.
  - The ship gate's coverage-table validity rule names the spec-reviewer report — only that role owes the table; demanding it of every reviewer contradicted the tracing/smell/hazard role contracts.
  - The inline Flow truth-check acknowledges the inline pass itself performs code tracing (was "there is no tracing report", contradicting `pwk-code-review`'s tracing step).
  - The implement loop checks `docs/lessons.md` per requirement, making the skill match lessons.md's own header ("read this during … executing-tasks (per requirement)").
  - Both `Checkpoints: full` stops are pinned before the slice's commit, which the checkpoint rule forbids before approval; `auto` is stated to read the underlying risk content (section + notes), never the display-only Risk column; the learning sweep notes a trivial doc has no `## At a glance`/`Approaches considered` to harvest; workflow-phases' roll-up names status's real buckets (done / in-flight / not-started, was "shipped"); README's "Why?" drops the stale "one checkpoint" claim (two stops when `## Setup` exists).
  - `tests/skill-lint.mjs` gains a "flow coherence" check (12 assertions) pinning each of these hand-offs, and `STATUS_STATE_MARKERS.tallyGrep` pins the scoped count.
  - README's lessons-read diagram no longer lists the removed `plan` phase; `docs/lessons.md`'s scratch-artifact lesson describes the current topic-folder disposal instead of the retired flat globs.
  - Inventory docs no longer advertise the removed skill — the roster tables, skill trees, unlock prose, ASCII diagram, and count claims in `README.md`, `docs/workflow-phases.md`, `docs/developer-usage-guide.md`, and `docs/oversight-model.md` were swept to the real roster (4 pipeline + 2 utility skills).
- **Third coherence pass** (re-review after the second):
  - `pwk-finalizing`'s ship gate is scoped to the topic being finalized — pre-check 3 asks which in-flight topic this finalize ships when several are in flight, and the ❌/⏭/`done` gates apply to that topic's files only. The gate previously read "in every progress file" repo-wide, so a finished topic A could not ship while an unrelated topic B sat mid-flight — contradicting the skill's own "Ambiguous with several designs in flight? Ask.", the dispose-only-this-topic principle, and the parallel-topic model `pwk-status` exists for.
  - The progress-file template gains a `## Deviation records` slot (between the Execution summary and the Code digest): deviation decision-records were mandated "written into the progress file" and the resume text named a deviation-records section, but the template defined no such home, so a fresh session had nowhere canonical to write them and finalize's sweep had nothing defined to harvest. The resume's post-summary section list also drops "review reports" — a section no skill creates.
  - The topic commits stop prescribing the bare `git add docs/plans/` that `docs/lessons.md` forbids (it sweeps unrelated in-flight topics' drafts into the commit): the design-doc commit scopes to `docs/plans/<date>-<topic>/`, and both disposal commits scope to the topic pathspec (the archive add covers both sides of the move). Verified: staged deletions and renames while an unrelated topic's dirty draft stayed unstaged.
  - `pwk-executing-tasks`' pre-flight reuses only **this topic's** feature branch (was: any non-`main` branch) — running it for topic B while on topic A's branch now creates or switches to B's own branch instead of silently hosting B's commits on A's PR.
  - The per-requirement review states both paths' division of labor: the four delegated roles — or the one `pwk-code-review` pass on `inline` — report findings, and you apply the smell fixes yourself (was "`pwk-code-review` reports findings and applies smell fixes", which is false in `parallel` mode where that skill does not run).
  - `pwk-code-review` defines its standalone invocation — the docs advertise an ad-hoc review of any diff, but the skill only scoped the two pipeline contexts. Standalone reviews take the span the user names; spec alignment says plainly it has no acceptance criteria to key on instead of manufacturing a coverage table.
  - The finalize learning sweep reads each leaf's design doc, progress file, and code digest for an umbrella (was singular "the design doc"), matching its own multi-leaf discovery.
  - The `Setup:` header slot is stated to be the pre-E2E signal (the phase line stays `e2e-written` through the setup stop, and the E2E is written after setup) — previously the header claimed `e2e-written` while the E2E did not yet exist and nothing explained the slot's role.
  - Umbrella later-parts reporting covers a prior leaf with no progress file (`not started`) instead of leaving the header-only grep to fail silently.
  - `pwk-walkthrough`'s generated stamp uses the same `<merge-base>...<HEAD>` range operator as its contract (was `..` in one and `...` in the other).
  - Doc wording: workflow-phases' feature-acceptance description composes requirements into "the feature" (was "the PRD's behavior" — the kit has no PRD); oversight-model's code-review bullet starts "Successful" mid-bullet.
- **Fourth coherence pass** (re-review after the third):
  - `pwk-executing-tasks`' tags-reference table escapes its in-cell pipes (`none \| full`, `skip \| parallel \| inline`, `auto \| parallel \| inline`) — GFM splits table cells on unescaped `|` even inside code spans, so all three rows rendered as six broken columns. `tests/markers.mjs`' `checkpointsEnumRow` re-anchored to the escaped form, and skill-lint's vocabulary parser tolerates `\|`.
  - The ship presentation's coverage-table bullet names its source per mode — the spec-reviewer report in `parallel`, the inline pass's spec alignment in `inline` (was unconditionally "from the spec-reviewer report", which has no referent when the feature review runs as one `pwk-code-review` pass).
  - The ship checkpoint's trivial path is now stated at its remaining mentions: the green-gates line presents the suite line alone (a trivial doc has no E2E), and the feature review's re-green gate is the full suite only.
  - The post-review presentation block routes the next part per the routing paragraph's own rule — brainstorm for an unstarted leaf, executing-tasks for a designed or mid-flight one (was a hardcoded `(<next topic>)` brainstorm suggestion, which contradicted the routing and implied a new topic folder inside an existing umbrella).
  - `pwk-finalizing`'s merge and cleanup steps are followable from the worktree-resident session `pwk-executing-tasks` can hand off: parent-side commands (merge onto parent, push parent, branch deletion) run from the main working tree via `git -C` — the topic worktree holds the feature-branch checkout, so the parent cannot be checked out there; the worktree removal precedes the branch deletion (a branch checked out in a worktree cannot be deleted); and `git worktree remove` is driven from the main side because git refuses to remove the tree the session stands in.
  - `pwk-brainstorming` pins the literal `## Approaches considered` heading — finalizing's learning sweep reads that section by name, but brainstorming only listed "approaches considered" in lowercase prose, so a template-conformant doc could silently starve the sweep.
- **Fifth coherence pass** (re-review after the fourth):
  - README's guard table granted the Status row "✅ Full access" while the same file (and the guard's `UNLOCK_SKILLS`, oversight-model, and workflow-phases) states `pwk-status` never exits the gate — during a gated phase nothing is relaxed when status runs. The row now says the active phase's enforcement is unchanged.
  - `pwk-status`'s ❌/⏭ glyph counts claimed "table rows only … do not inflate the count" but ran an unscoped `grep -c` over the whole progress file — the Execution summary rows share the same `| <n> |` row shape, the exact double-count the `N/N` tally's `sed` scoping guards against. Both glyph counts now run over the same scoped range as the tally.
  - `pwk-finalizing`'s verdict greps made the same claim ("Requirements-table rows only") without the scoping the prose described (and the second pass' changelog entry already promised); they are sed-scoped identically now.
  - `pwk-executing-tasks`' resume read rule ("the sections after `## Execution summary` carry nothing the resume needs") contradicted its own `ship-paused` route, whose re-presented ship checkpoint includes the `## Code digest` written below that point. The rule now carves out the digest read, and the `ship-paused` bullet says where its content comes from — including re-running the feature review when a fresh session no longer holds the reviewer reports, since the checkpoint is never presented without coverage.
  - The tags-reference table called `### Feature review` "always present" while the trivial path deliberately omits the tag (a missing tag resolves to `auto`); the cell now says "always run, never per requirement" and names the trivial doc's missing tag. Test pin re-anchored.
  - `pwk-code-review`'s terminal-row parenthetical ("in the feature-gate flow every row is already terminal") was false for the per-requirement review, which also runs in that flow with its row at `🔄` — it now scopes the note to the feature-level review. Its tracing step also acknowledges a trivial design doc has no feature E2E to trace against.
  - The worktree hand-off lost the design doc: brainstorm leaves the topic folder uncommitted, and uncommitted files do not cross `git worktree add` — the new session found no doc and bounced to brainstorming. The hand-off now commits the topic folder on the branch, switches this tree back to the branch it came from (git refuses to `worktree add` a branch that is still checked out here — the pre-existing command sequence could not succeed), then runs `git worktree add` and hands off (the new session's First-run commit then records only its progress file); the adopt path copies + verifies the folder when the branch is checked out elsewhere.
  - `pwk-status`'s `awaiting setup` rule cross-checked "`## Setup` in the design doc", implying a design-doc read that the same skill's extraction discipline forbids; the header slot alone decides (`Setup: pending` is only ever written when `## Setup` exists).
  - AGENTS.md's claim that "the legacy `pi-subagents` package manifest is retained" pointed at a file the repo no longer contains; it now states the kit installs no delegation provider itself.
  - `tests/skill-lint.mjs` gains a "flow coherence (pass 5)" group pinning each of these hand-offs.

### Changed

- **One folder per topic — a single-part topic and an umbrella now share one shape (breaking for docs in flight).** Every topic's planning docs live in `docs/plans/<date>-<topic>/` rather than as flat dated files beside each other: `<leaf>-design.md`, `<leaf>-progress.md`, `<leaf>-review-packet*.md`, plus `overview.md` only when the folder holds more than one leaf. "Umbrella" is now a property (leaf count), not a second layout. The folder is the unit of creation, discovery, and disposal — `pwk-finalizing` disposes one folder whether the topic has a single leaf or many, and the per-file flat globs now run only for a pre-change (legacy) flat topic, so a leaf slug can no longer collide with an unrelated flat topic's slug. Existing flat topics stay readable, resumable, and shippable; they are never newly written. No migration is required and none is provided.
- **Both flows share one identity model.** `pwk-finalizing` no longer identifies a multi-leaf topic by a repo-wide `docs/plans/**/overview.md` search — it reads the `overview.md` beside the design doc, the rule `pwk-executing-tasks` already stated, so an unrelated sibling topic can never route another topic's finalize. `<topic>` means the folder slug in both skills (the branch and worktree convention included), so the worktree probe no longer targets a leaf. The next-part suggestion is the first roster part with no `done` progress file rather than the roster successor, since build order is advisory. The `## Parts (build order)` roster heading and item shape are lint-pinned because two skills read them.
- **`pwk-code-review` checklists aligned with the four role contracts** — steps 2–5 now carry the `Your checklist` sections from `agents/pwk-{tracing,spec,smell,hazard}-reviewer.md` (the smell list keeps its unlocked apply-fixes behavior). Three deliberate divergences, all forced by the skill's unlocked/design-doc context: the coverage table is keyed on the design doc's `### R<n>:` headings rather than packet headings, the reporting-contract lines (`file:line` evidence, the `No findings` requirement) are not ported, and the tracing line reads "the acceptance criteria and the feature E2E" because "integration tests" is stale terminology this repo bans in that file. Process and reporting sections are unchanged. The alignment is no longer on the honour system: `tests/skill-lint.mjs` pins all twelve checklist items line-complete in both the skill and the role contracts, and fails when an item is edited, deleted, or appended to on either side.
- **Prose-only simplification pass across the six surviving skills** — the cross-skill root-check/discovery boilerplate is now verbatim-identical and lint-pinned, the code-digest explanation in `pwk-executing-tasks` collapses to one canonical layer with pointers, and `## Tags reference` is a table.

## [2.3.0] - 2026-09-11

### Fixed

- **Workflow-consistency audit batch (F1–F15)** — closes all 15 defects found at the end of `leaner-execution-gates`:
  - **Terminal-state ship gate (F1, F13)** — `Feature phase: done` now means every requirement row is resolved (`✅`/`❌`/`⏭`), not all-`✅`. pwk-finalizing's `❌`-block / `⏭`-warn / `--force-failed` branches become reachable as written; the ship digest lists every failed/skipped row with its reason; resume skips past terminal rows; `pwk-status` renders `done` with verdict counts. Marking a row terminal reconciles its test coverage in the same step. Recorded in ADR 0007.
  - **One row-state and ceremony vocabulary (F4)** — `pwk-executing-tasks` canonically defines the Done glyphs and ceremony echo values; `pwk-code-review` only ever flips `🔄`→`✅` (the phantom `🔎 review` value is gone).
  - **Setup checkpoint made implementable (F2, F3)** — the progress file is created before the checkpoint with a `Setup:` header slot (`pending | done | n/a`); approval flips it to `done`; a crash-resume re-verifies on `pending`. `pwk-status` renders `awaiting setup`. Checkpoint-count claims reworded conditionally.
  - **Derived At-a-glance Risk column (F5)** — `⚠ production-risk` iff the block carries non-empty `### Production-risk notes`, else `—`; display-only, never normative; `auto` still reads notes only.
  - **Feature-acceptance template renders its review tag (F6)** — the brainstorming template's FA block carries its `### Feature review` line, pinned by skill-lint.
  - **Inventory doc parity sweep (F7–F11)** — `pwk-walkthrough` in all four inventory docs and all three unlock-prose sites; guard table corrected; plan-phase vocabulary to design/execute/finalize; `pwk-code-review` plan remnants repaired. Finalizing's disposal globs learn `-notes.md`.
  - **Doc-inventory parity lint (F14)** — new skill-lint section asserts the skill roster, unlock prose, and count claims against the real `skills/` tree; drift fails CI in both directions.
  - **Packet base from the Commit column (F12)** — step 6 records the commit hash; the feature packet bases on the parent of the first recorded commit; per-requirement spans chain previous-last to this-last. The bare `<merge-base>` placeholder leaves the recipe.
  - **Diagnose ↔ execution recording hook (F15)** — mid-execution fixes are mandatory execution-summary content; `pwk-diagnose` records the fix in the progress file.

## [2.2.0] - 2026-09-11

### Changed

- **Per-requirement review auto-tag removed** — `pwk-brainstorming` no longer tags a requirement `### Review: parallel` merely because it carries `### Production-risk notes`. `### Review` defaults to `skip` everywhere and **only the human tags** a slice; the feature review already covers the whole diff, including risk requirements. The removed rule was the source of reviewer-role multiplication: a part with four risk-tagged requirements paid four roles per requirement *plus* four at the ship checkpoint.
- **One risk-scaled feature review** — the feature-level tag becomes `### Feature review: auto | parallel | inline` (default `auto`). `auto` resolves on the design's own production-risk content: `parallel` (four fresh-context roles) when the design has a non-empty `## Production-risk areas` section or any requirement has non-empty `### Production-risk notes`, `inline` (one `pwk-code-review` pass) otherwise. An explicit `parallel`/`inline` is used as written and always wins over `auto`.
- **Feature-spec checkpoint becomes a notice** — the feature-acceptance E2E is still written first (red) and is still the primary enforced gate at the ship checkpoint, but it is now *reported* with its failing output instead of pausing execution: its text was already approved as `## Feature acceptance` during brainstorm. Mandatory human stops per feature drop to one (ship). `pwk-status` renders `e2e-written` as `execute 0/N` and the `feature-spec` display state is retired.
- **`spec` removed from the per-requirement Checkpoints enum** — `### Checkpoints` accepts `none | full` (default `none`). The retired value was a stop on acceptance criteria the human had already approved at design time; the paired "`spec` requires at least `inline` review" rule went with it.
- **Enriched Code digest `### Flow`** — the ship digest's flow section becomes a navigable map: a `Spine` of `[R<n>]`-tagged hops named by symbol or module (no line numbers, no file paths), a `Branches` list giving every alternative and error path as `condition -> outcome`, `was: …` clauses where behavior changed, worked values inline, and a `Side effects` line when the feature performs I/O. Capped at roughly 15 lines; beyond that the ship checkpoint offers `/skill:pwk-walkthrough` as the deep read instead of growing the digest. Symbol labels rather than `file:line` anchors are deliberate: a line number rots the moment anything above it is edited, and a commit SHA is one `git log` away — symbol names survive both and stay greppable, while `pwk-walkthrough` is the artifact that carries exact `file:line` references when depth is wanted.

### Added

- **Flow-truth rule** — the digest's `### Flow` is written from reviewed reality: in `parallel` mode every hop must correspond to a path the tracing reviewer's report names, and in `inline` mode it is checked against that pass's spec-coverage result. A discrepancy that cannot be resolved is surfaced to the human at the ship checkpoint rather than smoothed over.

### Migration

- In-flight design docs tagged with the retired `spec` checkpoint value resolve to `none` — no stop, no error.
- Legacy progress files at `Feature phase: feature-spec-paused` resume into the implement phase and render as `execute 0/N` in `pwk-status`.
- A missing `### Feature review` tag now means `auto` (risk-scaled), not unconditional `parallel`; a design that wants the previous always-four-roles behavior writes `### Feature review: parallel`.

## [2.1.2] - 2026-09-10

### Changed

- **Discovery wording trimmed** — the harness tool enumeration (`find`, `fffind`, file search) is dropped from all four planning skills; the invariant ("use whatever recurses in your harness") plus the single `find` example carries the contract with less surface to age.

## [2.1.1] - 2026-09-10

### Changed

- **Extract-never-ingest for the finalizing gate and the executing resume** — `pwk-finalizing` pre-check 2 matches the `Feature phase:` line and reads only the matching ❌/⏭ verdict rows in the Requirements table; the `pwk-executing-tasks` resume reads the phase line, the Requirements table (first Done cell ≠ `✅` routes), and the Execution summary rows, stopping before the optional sections. The design doc stays a full read everywhere — it is the executor's input, not history.
- **Invariant-not-tool wording for discovery and extraction** — example commands are one way to meet each invariant; any harness-native equivalent (`fffind`, ripgrep, Grep tools) is equally compliant. The invariant is the contract, the command is the fallback.

## [2.1.0] - 2026-09-10

### Changed

- **Phase-driven `pwk-status`** — per-topic state now comes from the progress file's `Feature phase:` header line: `done` is a terminal state (with `N/N` tally), `implementing (k/N)` renders `execute k/N`, and `reviewing` / `ship-paused` / `feature-spec` render honestly; design-only parts show `design`. Umbrella roll-ups count done separately (`n done · n in-flight · n not-started`) and hint `/skill:pwk-finalizing` when every part is done. Status extracts, never ingests — header-only reads and counts, not content; a finished umbrella costs ~300 tokens instead of ~20k.
- **Invariant-based discovery in all four planning skills** (status, brainstorming, executing-tasks, finalizing): recursively list `docs/plans` reaching the nested umbrella folders and skipping `completed/`, letting the search tool do the recursing — glob patterns like `**` don't recurse in non-interactive shells (globstar off). One example command per site; platform-neutral by construction.
- **Repo-root check, step 0, in all four sites** — a session started outside the repo root reports both paths and stops instead of silently finding nothing.

### Added

- `STATUS_STATE_MARKERS` in `tests/markers.mjs` and the `tests/pwk-status.test.ts` contract E2E (phase→state mapping, done terminal, roll-up, discovery invariant, root checks); the `recursiveGlob` marker is retired.

## [2.0.0] - 2026-09-08

### Breaking / migration

**The plan phase is gone — the design doc is the single buildable artifact.** The kit's flow is now **design → execute → finalize**; `/skill:pwk-writing-plans` no longer ships. **Migration for in-flight features**: a stem-matched legacy `*-implementation.md` still routes the old flow (executing/status/finalize glob both suffixes), so 1.x work in progress can finish; new features brainstorm straight into the buildable doc. The guard's phase map reduces to `brainstorm | null` — the two phases were already behaviorally identical (`docs/plans/`-only writes).

### Added

- **Merged design doc (ADR 0004)** — `pwk-brainstorming` now ends with one buildable doc: each requirement is an `### R<n>:` block carrying its one-line behavior, Given/When/Then acceptance criteria (edge/error cases included), and `### Checkpoints` / `### Review` tags; the Feature-acceptance E2E carries the feature-level `### Feature review` tag. **No test-name lists and no crosswalk** — the block structure is the map; the executor writes and names tests red-green from the criteria. The auto-tag rule's single source of truth moves here from the removed skill.
- **Decisions-first At a glance** — the human digest is now summary → **Key decisions** (decision + why; a `(rejected: …)` clause only when the fork was real — never manufactured) → R#/risk table. `## Production-risk areas` sits immediately after the last requirement block, inside the packet span, so reviewers see it verbatim.
- **Finalize learning sweep** — before any disposal command, finalize harvests the design doc's decision bullets + `Approaches considered`, the progress file's `Deviated?` entries (including new deviation decision-records: architectural departures get a what/why/rejected paragraph written at deviation time), and the Code digest's `[ALERT]`s into ADR offers (3-gate test, informed by how decisions played out) and generic `docs/lessons.md` rules; honest-empty when nothing qualifies; asks the human rather than fabricating thin context.
- **`pwk-walkthrough` skill** — standalone, on demand, exits the gate: given a topic or branch, derives from the diff + code and writes `docs/walkthroughs/<topic>.md` — Summary / How it works / Key flows / Gotchas & invariants / Change map — every claim anchored to `file:line`, stamped with the commit range, regenerated wholesale, never hand-edited, never disposed.

### Changed

- Executing's pre-flight creates the feature branch (moved from the removed skill); it parses `### R<n>` blocks, routes legacy stem-matched `-implementation.md` docs through the old flow, and seds the review packet's criteria from the design doc (`### R1` → `## Feature acceptance`); the packet's notes span stops at the next `### R<n>` block (no cross-block duplication).
- Guard reminder wording: **DESIGN phase**; `UNLOCK_SKILLS` gains `pwk-walkthrough`.
- README + user docs + AGENTS rethreaded to the three-skill pipeline.

## [1.8.0] - 2026-09-07

### Added

- **Code digest at part completion** — after the feature review passes, `pwk-executing-tasks` writes a plain-language `## Code digest` (Summary / Flow / Gotchas / Key files) into the progress file, derived from the review packet (Commits / Changed files / Diff), and presents it at the ship checkpoint between the execution summary and the coverage table. Fill rules: plain language, arrow-chain flows, `[ALERT]` only for reviewer-confirmed risks (honest empty when none), key files capped at 5, no test names. Rides the existing disposal globs; written once per feature, never a shipping gate.
- **Frontier-round brainstorming** — `pwk-brainstorming` replaces one-question-at-a-time with dependency-ordered **frontier rounds**: numbered questions each carrying a recommended answer, a six-dimension seed checklist (*Goal & scope · Data & state · Behavior & edge cases · Errors & failure · Integration · Non-functional*) with a visible `— nothing to ask` for empty groups, a facts rule (codebase/docs/tool facts are looked up — recon scout or inline — never asked of the human; pending lookups hold only downstream questions), an **assumption gate** (`Assumptions to confirm`) sweeping the drafted design before it is presented, and a frontier-empty stop rule (nothing left silently assumed). Unwritable feature-acceptance scenario steps bounce back through the gate; `pwk-writing-plans` bounces requirements whose testable acceptance criteria cannot be derived without inventing behavior back to brainstorm, naming the gap.

### Fixed

- **`/pwk-setup` fast-model picker rendered `[object Object]`** — `promptFastModelChoice` violated pi's extension API contract twice: it passed `{ value, label, description }` objects to `ctx.ui.select`, which only accepts plain strings (every option rendered as `[object Object]` and a selection would write garbage into role frontmatter), and it read `ctx.scopedModels[].model` as a string although pi supplies `Model` objects (`{ id, name, provider, … }`), so the model list was always empty. The picker now offers bare model ids (deduped) plus `skip`, extracts ids from `Model` objects, and silently skips the dialog when no scoped models exist (consistent with headless behavior). Tests updated to the real contract.
- **Archived plan docs no longer resurface as active** — every recursive `docs/plans/**` discovery glob (`pwk-status` artifact globs, `pwk-brainstorming` discovery, `pwk-writing-plans` find-the-design + umbrella check, `pwk-executing-tasks` find-the-plan + post-review routing, `pwk-finalizing` umbrella detection + progress reads) now excludes `docs/plans/completed/`. Closes a 1.7.0 regression in which an archived umbrella's `overview.md` could invert finalize's umbrella branch (the anchored `rm -rf` targeting the archive) and misroute standalone post-review routing. Finalize disposal commands are byte-unchanged and regression-guarded by tests.

## [1.7.0] - 2026-09-05

### Added

- **Human review digests** — the human reads digests, not full artifacts, with one R# scheme threaded from design to review:
  - Design docs open with `## At a glance` (plain-language summary + `| R# | Requirement in one line | Risk |` table); trivial docs get an `In short:` line.
  - Plans carry a `## Crosswalk` (R# → section → tests) placed strictly before `## Requirement 1` (review-packet sed spans unaffected); the plan presentation is a one-line confirmation instead of the full plan.
  - Progress files gain an `## Execution summary` (how each requirement was built, deviations logged as they happen; plain words, no test names).
  - Spec-reviewer reports open with a per-requirement coverage table (`covered | gap | scope-creep` + file:line evidence).
  - Umbrella docs live in their own `docs/plans/<date>-<umbrella>/` folder, discovered via recursive globs and disposed as one unit; standalone topics stay flat.
  - Finalizing gates on `Feature phase: done` — in-flight features bounce back to executing-tasks.

### Changed

- **Ship gate (ADR 0003):** the feature-complete checkpoint and the post-approval feature review merge into one **ship checkpoint** — the review runs *before* the single final approval, which now presents green gates + execution summary + coverage table + findings status, with the raw diff on request (previously "you review the whole diff"). Phase enum: `ship-paused` replaces `feature-complete-paused` (legacy progress files resume as `reviewing`).

### Fixed

- Umbrella disposal: the `rm -rf` folder path is anchored verbatim to the discovery glob, and the archive move is verified (`ls docs/plans/completed/<date>-<umbrella>/`) before committing.
- Post-review umbrella routing uses the recursive `docs/plans/**/overview.md` glob (an umbrella part can no longer be misrouted to finalize as its own PR); `Feature phase: reviewing` is set before the feature review runs so mid-review resumes route correctly.

## [1.6.1] - 2026-09-05

### Fixed

- Per-requirement review packets write to a requirement-suffixed stem (`<dated-stem>-review-packet-r<N>.md`) instead of overwriting the feature packet at the shared `review-packet.md` path; `pwk-finalizing` disposal glob loosened to `-review-packet*.md` so both forms are disposed.

## [1.6.0] - 2026-09-05

### Added

- **Review packet**: the feature review assembles `docs/plans/<dated-stem>-review-packet.md` by fixed shell commands (commits, changed files, acceptance criteria verbatim, feature acceptance, risk notes, raw diff); reviewers spawn with one-liner pointers — packet bytes never pass through spawn arguments. Per-requirement reviews use the same recipe scoped to the requirement.
- **Tiered reviewers**: smell/hazard roles ship `thinking: low`, `max_turns: 20`, and a commented `# model:` placeholder; spec/tracing ship `max_turns: 40`. Bodies share a byte-identical conduct block (read-only reporter, authority boundary, reporting contract, packet discipline with cited excursions and early-wrap disclosure) with role checklists last.
- **`/pwk-setup --fast-model <model> [--all-roles]`**: interactive picker (`ctx.scopedModels`, UI-gated, asks only while no hint is installed) or arg form personalizes the fast tier; `applyFastModelHint` is an exported pure helper; installs are substitution-aware (bare runs re-apply the recorded choice, hint-only deltas auto-update, other edits keep conflict/`--force` rules).
- **Advisory resource hints** in the provider delegation contract: `model`/`thinking`/`max_turns` are advisory per-role; unresolvable models fall back to the host default and must not fail the review.
- `pwk-finalizing` disposes `-review-packet.md` with the plan docs in both delete and archive paths.

## [1.5.0] - 2026-09-02

### Added

- **Harness-neutral delegation.** The workflow skills now express recon and review as logical roles and capabilities (`codebase-recon`, `parallel-review`) instead of a literal `subagent` tool payload, so they can run on Claude Code or any host with a compatible agent mechanism. Role instructions gained explicit authority boundaries, evidence/no-findings reporting rules, and host-neutral wording. Unavailable or unsafe delegation falls back inline (`Scout: unavailable` for recon; retained-successful + retry/inline-completion for review) and never silently omits a required role.
- **`/pwk-setup` slash command** (Pi-only, registered by the workflow-guard extension). Installs the five canonical role definitions (`pwk-recon-scout` + four reviewers) into the project's `.agents/agents/` so compatible delegation extensions — `@tintinweb/pi-subagents` is one — discover them without pre-creating running subagents. Idempotent; differing files are conflicts preserved unless `/pwk-setup --force`; symlink destinations rejected; refused during brainstorm/plan phases even with `/pwk-guard off` **and under the `/pwk-guard on` read-only lock**; never installs a provider or reloads the session.
- **`docs/provider-delegation-contract.md`** — the provider-neutral capability/outcome contract (request shape, capability list, normalized `completed|failed|timed-out|skipped` results, deterministic selection, inline fallback protocol) for future host adapters. Shipped in the tarball.
- **Delegation contract test suite** — role-contract, skill-wording, provider-contract, fallback-behavior, integration-guidance, package-integrity, and a feature E2E; plus a pure `assessDelegationCoverage` helper exported from the guard.

### Changed

- **Docs rewritten for cross-host use** (README, developer-usage-guide, workflow-phases, oversight-model): portable semantics vs. Pi-specific enforcement are now separated; `@tintinweb/pi-subagents` is documented as one compatible Pi mapping (roles via `.agents/agents/`, recon optionally via its read-only `Explore`); other Pi extensions need the documented capabilities or a separate adapter — arbitrary extensions are not automatically compatible.
- **Legacy `pi-subagents` manifest retained as compatibility-only** (optional peer + `pi-subagents.agents` key); it is no longer presented as the portable delegation contract.

## [1.4.0] - 2026-09-01

### Added

- **pwk-recon-scout package agent** — a new read-only worker that maps how a repo handles a topic before design, dispatched from a new step 4 in `pwk-brainstorming` (between Understand-the-idea and Explore-approaches). Produces a 5-section codebase map (Relevant files, Existing patterns, Call sites, Test layout, Gotchas) with `file:line` citations per claim; observations only, no design recommendations. Trivial changes skip the dispatch. Falls back gracefully when `pi-subagents` is not installed — the design doc gets a literal `Scout: unavailable (pi-subagents not installed) — inline recon used.` line. The main agent reads the report into its context instead of loading the files inline, keeping the brainstorm discussion lean.
- **skill-lint Check 10 (parallelize-workflow)** — 20 assertions covering the scout (frontmatter, read-only tools, 5-section shape, file:line citations, observations-only), the auto-tag rule (production-risk notes ⇒ `### Review: parallel`, `skip` default preserved, editable, single-source-of-truth), and the cross-skill links. A negative-case assertion guards the `non-empty` qualifier so a future edit cannot silently broaden the auto-tag.

### Changed

- **`pwk-writing-plans` auto-tags `### Review: parallel`** for any requirement that carries a non-empty `### Production-risk notes` section. The default `### Review: skip` is preserved for requirements without risk notes. The tag is silently applied; the human can override or downgrade it to `inline` or `skip` during plan review before approval, and `pwk-executing-tasks` honors the edited value. The rule is the single source of truth — `pwk-executing-tasks` and the docs (`README.md`, `docs/workflow-phases.md`, `docs/developer-usage-guide.md`) link to it rather than restate it.
- **`pwk-brainstorming` step numbering** — step 4 (Codebase recon) inserted between Understand-the-idea and Explore-approaches; the subsequent steps renumber to 5, 6, 7. The trivial-skip clause now correctly says `Skip steps 3–7`.
- **New lesson in `docs/lessons.md`**: "Keep one commit per topic in `docs/plans/`." When more than one in-flight brainstorm has artifacts under `docs/plans/`, the plan-phase `git add docs/plans/` would otherwise sweep unrelated drafts into the topic PR. The discipline mirrors `pwk-finalizing`'s `????-??-??-<topic>-*` glob.

## [1.3.0] - 2026-08-12

### Added

- **Feature-gate execution model (default).** The feature-acceptance E2E test is now the primary enforced gate. `pwk-executing-tasks` runs one always-on flow: write the feature E2E (red) → **checkpoint: feature-spec** (human confirms the E2E proves the feature) → implement the requirements back-to-back → **checkpoint: feature-complete** (full suite + feature E2E green) → one **feature-level review** over the whole diff. The old per-requirement loop and separate integration gate fold into `feature-complete`. See ADR-0002.
- **Meaningful-test rules** mirrored across `pwk-writing-plans`, `pwk-executing-tasks`, and `docs/lessons.md`: test observable behavior (assert on what the feature produces or changes through its public interface); write a per-slice test only when the slice has its own observable behavior.
- **skill-lint Check 9 (feature-gate model)** — asserts the new tag defaults, the feature-spec/feature-complete checkpoints, opt-in per-requirement ceremony, and the meaningful-test rules.

### Changed

- **Per-requirement tag defaults flipped**: `### Checkpoints: none` (was `full`), `### Review: skip` (was `parallel`); a feature-level `### Feature review: parallel | inline` (always on, default `parallel`) is added. Per-requirement ceremony is now opt-in — the plan tags only requirements with complex logic / the main part of the feature (checkpoint) or production-risk (review). Existing in-flight plans are unaffected (they carry explicit tags). `spec` still requires at least `inline` review.
- **`## Feature acceptance` is the primary enforced spec** in `pwk-writing-plans` and `pwk-brainstorming` — the test the executor gates on first.
- Docs (`workflow-phases.md`, `developer-usage-guide.md`, `oversight-model.md`, `README.md`) updated to describe the feature-gate flow.

### Fixed

- **`docs/lessons.md` no longer ships in the npm tarball.** It held kit-development lessons (skill-lint, skill-markdown editing) irrelevant to users; the skills read the user's project `docs/lessons.md` (creating it on first use), never the package copy. Removed from `package.json` `files`; corrected the README claim that it "ships with starter rules".

## [1.2.0] - 2026-08-01

### Added

- **Umbrella: multi-design-doc requirements ship as one PR.** A requirement too big for one design doc is an *umbrella*: `pwk-brainstorming` proposes the split and writes a **status-free** `docs/plans/YYYY-MM-DD-<umbrella>-overview.md` (roster of parts + build order) plus the **first** part's design doc; later parts are brainstormed one by one against the overview + implemented predecessors (no special "read predecessors" step). The umbrella lives on one branch — `pwk-writing-plans` creates it on the first part and reuses it for later parts; `pwk-executing-tasks` suggests the next part (or finalize after the last); `pwk-finalizing` disposes the overview + every part's docs and ships **one PR**. `pwk-status` rolls an umbrella's parts up under its overview. Replaces the earlier 'one brainstorm writes every sub-design, each its own PR' model.

### Changed

- **`pwk-finalizing` offers archive-or-delete for consumed plan docs** — instead of always deleting, it now asks the human: **delete** (default — code + tests are the source of truth; avoids stale plan docs misleading future sessions) or **archive** to `docs/plans/completed/` (keep planning history). Re-introduces the archive path removed in `de8ee16`, now as a human-chosen option alongside delete. ADRs, `docs/lessons.md`, `CHANGELOG.md`, and `README.md` are never touched either way.
- **`pwk-status` is scoped to the current working tree** (a worktree has its own `docs/plans/`) and no longer overclaims cross-worktree visibility; it now groups an umbrella's parts under their overview.
- **`pwk-executing-tasks` progress file** is now named `YYYY-MM-DD-<topic>-progress.md` explicitly (was the undefined `<plan-name>` token), matching `pwk-finalizing`'s dated glob.

## [1.1.0] - 2026-07-31

### Added

- **`/pwk-guard` command** — manual override of the workflow guard: `on` forces a read-only lock, `off` disables the guard entirely, `auto` (default) returns to skill-driven phases. Subcommands autocomplete. Mirrors the `/fog` escape hatch in pi-wayfinder.
- **skill-lint check 6 `phase unlock list`** — verifies the guard's unlock list (which `/skill:` commands exit a gated phase) against every skill's own claims, both directions: unlocking skills must document it, `pwk-status` must assert it does *not* unlock, and the exported `UNLOCK_SKILLS` const must match the input handler. Prevents a "read-only" skill from silently dropping the write boundary.

### Changed

- **`pwk-status` no longer exits the gated phase** — it is read-only orientation and previously unlocked the write boundary as a hidden side effect. `pwk-diagnose` and `pwk-code-review` still exit (they legitimately write source) and now say so in their SKILL.md and in `docs/workflow-phases.md` / `docs/oversight-model.md` / `README.md` / `docs/developer-usage-guide.md`.
- **`pwk-executing-tasks` no longer inlines the four reviewer checklists** in its `subagent` task template (~450 tokens saved per execute). The checklists live only in `agents/pwk-*-reviewer.md`, now the single source of truth.
- **Skills de-verbosified** (`pwk-brainstorming`, `pwk-writing-plans`, `pwk-executing-tasks`, `pwk-finalizing`) — ~100 lines trimmed across the four, with zero behavior change: every gate rule (proportionality tags, spec+inline constraint, integration gate, finalizing's failed/skipped blocks) is retained, and the wording now states the why once instead of repeating it per step.

### Added

- **Parallel specialized sub-agents** for per-requirement code-review (`ab5eba8`). Four dedicated agents — spec, tracing, smell, hazard — each reviewing from a different dimension via the `subagent` tool's parallel mode. Each gets a fresh context window (zero pollution from prior requirements). The agents ship as **package agents** (`agents/pwk-*.md`, declared via the `pi-subagents.agents` manifest key) discovered natively by the optional **`pi-subagents`** package — no copy step, clean upgrades. When `pi-subagents` is not installed, flow falls back to inline `/skill:pwk-code-review`.
- **Reviewers gained frontmatter** (`name`/`description`/`tools`/`systemPromptMode`). The previous `.pi/agents/pwk-*.md` files had no frontmatter, so agent loaders (which require `name` + `description`) silently skipped them — the parallel path never actually ran, even in-repo. Moved to `agents/` and removed `.pi/`.
- **`agentScope` set to `"both"`** in `pwk-executing-tasks` so package + user + project agents are all reachable (package agents are scope-independent in `pi-subagents`, but `both` is the safe default).
- **Sub-agents set to read-only reporters** (`16ee0a2`). Review agents report findings only; they do not edit files or produce commits. Enforced via `tools: read, grep, find, ls, bash` (no `write`/`edit`). The main agent collects all results, applies smell fixes itself, runs the full test suite, and commits — eliminating concurrent write races between parallel subprocesses.

### Changed

- **Phase transitions are skill-only.** Removed the `approve`/`accept`/`lgtm`/`ship it` message-keyword that ended the gated plan phase — it was a false-positive footgun ("I approve of approach A" unlocked writes mid-discussion). Run `/skill:pwk-executing-tasks` (or any non-gated skill) to leave the plan phase.

### Added

- **Proportional workflow** — right-size the pipeline per change and cut human iterations, without restoring the old complexity.
  - **Trivial fast-path** in `pwk-brainstorming`: classify trivial vs non-trivial at the start; trivial changes (typo, obvious fix, config bump) compress brainstorm to one turn with a minimal design doc. The guard still enforces read-only — the phase isn't skipped, just compressed.
  - **Batched design presentation** in `pwk-brainstorming`: the whole design is presented in one pass (organized into sections); the human comments on any section and only revised sections are re-presented. One-to-two stops instead of one-stop-per-section.
  - **Per-requirement tags at plan time** in `pwk-writing-plans`: `### Checkpoints` (`full` default | `spec` tests-stop only | `none` no stops) and `### Review` (`parallel` default | `inline` | `skip`). Defaults preserve 1.0.0 behavior; the human opts in to lighter levels at plan approval. `spec` keeps the cheap spec-correctness gate and drops the complete checkpoint (covered by review) — the lowest-iteration option that doesn't sacrifice quality — but requires at least `inline` review (never combine `spec` with `skip`). Test-first is preserved regardless — even `none` writes tests first (red) and implements to green; only the human *stops* are optional.
  - **`pwk-executing-tasks` honors the tags**: `full` runs both checkpoints, `spec` runs the tests checkpoint only, `none` runs none; review dispatch follows `parallel`/`inline`/`skip`. Stops and asks the human if a plan combines `spec` with `skip`.
  - **Composition check after each commit** in `pwk-executing-tasks`: when a requirement touches shared code (modules imported by other requirements), the executor runs the full suite now and fixes cross-requirement regressions immediately, instead of discovering them only at the integration gate.
  - Skill-text only — no extension or runtime changes; the guard is untouched.
- **Feature acceptance contract** — the integration gate previously asked "do the requirements compose?" with no designed artifact to check against, so per-requirement tests passing together was the only signal (the PRD's end-to-end claim went unverified). Now the PRD claim is a designed, written, run test:
  - `pwk-brainstorming` ends the design doc with a `## Feature acceptance` section — end-to-end `Given/When/Then` scenarios that prove the requirements compose into the PRD's behavior. The human approves these as the feature's definition-of-done. If you can't write one, the requirements don't yet compose — keep designing.
  - `pwk-writing-plans` derives a `## Feature acceptance` section in the plan — a feature-level integration test (distinct from per-requirement tests). Stops and asks the human if the design has none.
  - `pwk-executing-tasks` integration gate now runs the feature-acceptance test (not just the full suite) before allowing finalize.
  - The skill-lint verifies the `Feature acceptance` section name is consistent across all three skills (the contract is followable).
- **Static skill-lint** (`tests/skill-lint.mjs`, wired into `npm run check`): verifies skill frontmatter, tag-vocabulary consistency across the pipeline skills (`full`/`spec`/`none`, `parallel`/`inline`/`skip`), that the plan template emits what the executor parses, the `spec`+`inline` guard is documented, and the `Feature acceptance` contract spans brainstorm→plan→execute. Catches the class of skill-content drift that previously went uncaught (the vitest suite only covers the guard's pure functions).

## [1.0.0] - 2026-07-30

### Changed (breaking)

- **Design-doc-per-pipeline** — removed the `## Features` status table and the per-feature plan→execute loop. Each design doc runs its own plan → execute → finalize pipeline. A large issue may split into multiple design docs (human-approved).
- **Plans are behavioral specs, not implementation recipes** — `pwk-writing-plans` now produces acceptance criteria + integration-test cases per requirement (no exact code, no micro-tasks). The executor implements with full autonomy.
- **Test-first, two mandatory checkpoints per requirement** — `pwk-executing-tasks` writes integration tests (red) → checkpoint: tests → implement (green) → checkpoint: complete → code-review, per requirement.
- **Guard: simple common-blacklist + phase reminder** — `isSafeCommand` is now `!DESTRUCTIVE` (the `SAFE_PATTERNS` allowlist is removed; fewer false positives). A short phase reminder is shown once when the gated phase begins (cache-safe). Added destructive patterns for edit-via-bash vectors (`sed -i`, `perl -i`, `awk -i inplace`, `git apply`, `patch`, `find -delete`).
- **ADRs are permanent** — moved from `docs/plans/adr/` to `docs/adr/`; no longer archived during finalizing.
- **Finalize is per-topic** — archives only the active design's artifacts, not all plan docs.

### Added

- **`pwk-code-review`** — per requirement, after completion: code tracing, spec alignment (vs acceptance criteria), code smells (applies fixes), production hazard check. Unlocked.

### Removed

- **`pwk-design-review`** — superseded by per-requirement `pwk-code-review`.
- **`pwk-verify`** — superseded by per-requirement `pwk-code-review`.

### Notes

- **Continuity** — a new session resumes by invoking the phase skill; it globs `docs/plans/` and reports what it found. The `<topic>` slug in filenames is the identity; no registry file.
- **No backward compatibility** for the old Features table — existing design docs remain readable prose; their status columns are no longer parsed.

## [0.18.0] - 2026-06-09

### Added

- **Feature-based planning** — design docs now include a `## Features` table that tracks each feature's status (`⬜ pending` → `🔄 planned` → `✅ done`). Skills plan and execute one feature at a time, looping back for the next.
- **`pwk-` skill namespace** — all 7 skills renamed with `pwk-` prefix for namespace clarity (e.g., `/skill:brainstorming` → `/skill:pwk-brainstorming`). Old skill names in `docs/plans/completed/` are preserved as historical records.
- **Design review repositioned** — `/skill:pwk-design-review` now runs after `/skill:pwk-writing-plans` (not after brainstorming). Per-feature scope: review findings append to the plan doc, not the design doc. Concrete code in plans makes hazard checks more meaningful.
- **Verify phase in workflow-guard** — `pwk-verify` now enforces read-only (same as brainstorm/plan). `Phase` type extended to include `"verify"`.
- **TypeScript project config** — added `tsconfig.json` and `@types/node` for IDE type resolution in the extension.

### Changed

- **Plan doc naming** — per-feature plans use `YYYY-MM-DD-<topic>-<feature-name>-implementation.md` with `Design:` and `Feature:` metadata header. Backward compatible: plans without a Features table use the original naming.
- **Design review reads both docs** — reads the plan doc for concrete code context alongside the design doc for architectural context.
- **Hazard check ordering** — writing-plans now identifies the feature before evaluating the hazard checklist, so "This feature involves..." is accurate.
- **Executing-tasks feature loop** — marks features `✅ done` in the design doc's Features table when all tasks complete, then suggests planning the next feature or verifying.
- **Finalizing guards** — warns before archiving if the design doc has unstarted features. Archives verification reports alongside plan docs.

## [0.17.0] - 2026-06-03

### Added

- **Verify skill** — new `/skill:verify` for post-implementation code verification. Runs three sequential expert review passes (security, optimization, traceability) over implemented code. Catches issues that pass tests but break in production — based on the 'last prompt' pattern. Outputs a structured report with categorized findings and actionable remediation task list.
- **Verify in workflow pipeline** — `verify` now sits between `execute` and `finalize` in the workflow: `brainstorm → design-review → plan → execute → verify → finalize`. Optional — trivial changes can skip it.

## [0.16.0] - 2026-05-25

### Added

- **Design review skill** — new `/skill:design-review` for auditing design docs against 6 architectural pillars, 8 high-risk production hazards, and 3 Socratic risk heuristics. Runs between brainstorming and planning for non-trivial designs. Trivial changes skip it automatically.
- **Acceptance criteria in planning** — every task in the implementation plan now requires `Given/When/Then` behavioral acceptance criteria (happy path + edge cases) under a QA Engineer Hat.
- **Plan acceptance audit** — writing-plans now runs a 5-point audit (vertical slices, sizing, QA coverage, checkpoint alignment, risk enforcement) before presenting the plan.
- **Design-review safety net** — writing-plans checks whether the design doc has an Architectural Review section and prompts the user to run design-review if missing for non-trivial designs.

### Changed

- **Brainstorming focused** — brainstorming now ends with a trivial/non-trivial gate and hands off to design-review for non-trivial changes, instead of inline security review.
- **Cognitive persona shifts in execution** — executing-tasks now applies three frames: QA Test (translate acceptance criteria, verify sandbox), Pragmatic Developer (simplest green), Senior Refactoring (craftsmanship). Refactoring step merged into the frame rather than a separate step.
- **Lessons curation upgraded** — finalizing now uses an Agile Scrum Master Hat to de-duplicate, categorize (under structured headers like `## Tool Usage`, `## Testing Patterns`), and retire stale rules. New rules append to `## Rules` during execution; categorization happens during finalizing.
- **Trigger list alignment** — brainstorming and writing-plans now check for the same 6 production-risk categories (database schema, auth, external APIs, concurrency, file uploads, Redis/caching).
- **Language-agnostic QA guidance** — executing-tasks QA frame now uses `NODE_ENV=test` as an example alongside other language equivalents.
- **Deduplicated test coverage** — writing-plans task format no longer has overlapping test coverage bullets (Acceptance Criteria covers happy path + edge cases).

### Fixed

- **Biome lint and format errors** — fixed unused imports and string concatenation lint in workflow-guard, tabs→spaces formatting.

## [0.15.0] - 2026-05-20

### Changed

- **Generic lessons enforcement** — `executing-tasks` now requires a generalization test before writing to `docs/lessons.md`: rules must apply to any domain or feature in the repo, not just the current one. Includes a bad/good example in the skill text. `finalizing` now audits `docs/lessons.md` for domain-specific rules and rewrites or removes them. Both skills' `docs/lessons.md` format template comments updated to reinforce the constraint.

## [0.14.0] - 2026-05-09

### Changed

- **Writing-plans concrete code guidance** — added "Level of detail" section requiring plans to include copy-pasteable code (SQL schemas, type definitions, function bodies, test assertions) instead of vague summaries like "implement bookmark model".
- **Writing-plans checkpoint gates** — rewrote checkpoint handling with explicit rules: checkpoints must fire BEFORE any `git add`/`git commit`, code stays uncommitted until human approval, and `checkpoint: done` now uses `git diff` (not `git diff --cached`) since nothing should be staged.
- **Executing-tasks simplified** — replaced the complex multi-step executor with a straightforward plan-following runner with status-driven flow. Removed redundant verification and review steps in favor of a cleaner loop.
- **Skill trigger clarifications** — updated brainstorming and diagnose skill descriptions for more accurate auto-triggering.

## [0.13.0] - 2026-05-08

### Added

- Lessons learned: persistent rules file (`docs/lessons.md`) read at every workflow phase and written to when the agent catches repeat mistakes. Survives `/new` sessions.

## [0.13.2] - 2026-05-08

### Changed

- **Migrated to @earendil-works** — peer dependencies updated from `@mariozechner/*` to `@earendil-works/pi-coding-agent`. Dropped unused `@mariozechner/pi-ai` and `@mariozechner/pi-tui` peer deps. Added `@earendil-works/pi-coding-agent` as devDependency for IDE type resolution.
- **Executing-tasks worktree handoff** — when the user chooses worktree isolation, the agent now moves plan docs into the worktree, commits the removal on the current branch, and stops with a handoff message instead of continuing execution in the wrong directory.

## [0.11.0] - 2026-05-04

### Changed

- **Brainstorming convergence** — agent now self-assesses after each question and presents a summary when it can articulate what, why, and constraints. Human decides when to move on (no fixed question limit).
- **Brainstorming codebase exploration** — step now includes grepping for related functionality, checking dependencies and module structure, with explicit guidance to read only what's necessary.
- **Brainstorming design presentation** — sections are now "one screen of reading" instead of 200-300 words. Agent must present each section for human approval before continuing, and incorporate feedback before re-presenting.
- **Brainstorming doc commit** — branch creation, committing, and workspace setup now fully delegated to executing-tasks.
- **Writing-plans task sizing** — "2-5 minutes of work" replaced with "one committed, testable change" since agents can't measure wall-clock time.
- **Writing-plans read-only header** — replaced misleading "read-only exploration" with explicit "you may only create or edit files under docs/plans/."
- **Writing-plans scope flagging** — large designs (~15+ tasks) now flagged to human with option to reduce scope or proceed (no longer assumes reduction).
- **Writing-plans ordering** — vertical slice ordering now explicitly prohibits separate infrastructure tasks; shared infrastructure must be included in the first slice that needs it.
- **Executing-tasks plan reading** — "read only the relevant task" replaced with selective reading: overview section + all task headings + current task body.
- **Executing-tasks workspace isolation** — reordered to happen before progress file creation so the branch field is accurate.
- **Executing-tasks checkpoint review** — split into two distinct templates: checkpoint: test shows test code with expected behavior; checkpoint: done shows implementation diff. Both show next task for context.
- **Finalizing archive** — `mv` commands now gracefully handle missing files with `2>/dev/null || true`.

### Added

- **Writing-plans plan review** — new step 3: present complete plan to human and wait for approval before suggesting execution.
- **Writing-plans incomplete design handling** — agent now fills gaps in incomplete design docs by asking the human.
- **Writing-plans test scope** — tasks now require tests covering happy path and at least one edge case or error path.
- **Writing-plans cross-task dependencies** — tasks can reference types from earlier tasks (e.g., `import { User } from Task 2`) instead of requiring complete code.
- **Executing-tasks plan-not-found** — explicit error message when no implementation plan exists, directing user to writing-plans.
- **Executing-tasks task verification** — new step 8: re-read task from plan and verify implementation satisfies every requirement before proceeding.
- **Executing-tasks next-task preview** — checkpoint reviews now show the next task so humans can evaluate whether current approach scales.

## [0.10.0] - 2026-05-02

### Added

- **Diagnose skill** — standalone 6-phase debugging loop (build feedback loop → reproduce → minimize → hypothesise → instrument → fix → cleanup). Invoked on demand with `/skill:diagnose`.
- **Design-it-twice in brainstorming** — approaches now include concrete interface sketches (types, method signatures, caller code) for grounded comparison.
- **ADRs in brainstorming** — lightweight architecture decision records written to `docs/plans/adr/` for hard-to-reverse, surprising, trade-off decisions. Archived during finalizing.
- **Vertical slices in planning** — guidance for end-to-end task structure with horizontal slicing called out as an anti-pattern.
- **Refactoring checklist in executing-tasks** — post-test-pass checks for shallow modules, deletion test, duplication, and seam discipline using depth/seam/locality vocabulary.
- **ADR archival in finalizing** — finalizing now archives `docs/plans/adr/` to `docs/plans/completed/adr/` alongside design docs.

## [0.9.0] - 2026-04-30

### Added

- **Safe commands expansion** — allowlisted `cd`, GitHub CLI read-only subcommands (`gh pr view/list/diff/checks/status`, `gh issue view/list`, `gh repo view/fork/list`, `gh release view/list/download`, `gh run view/list`), and git read-only subcommands (`blame`, `shortlog`, `stash list`, `tag -l/--list`, `describe`).
- **Harmless redirect stripping** — `2>/dev/null` and `2>&1` are stripped before pattern matching, fixing false blocks on common stderr suppression.
- **Extracted `shouldBlockFilePath()`** — file-path blocking logic extracted into a testable pure function.
- **4 `shouldBlockFilePath` tests** — validates that only `docs/plans/` subtree is writable during brainstorm/plan, blocks directory itself and absolute paths.

### Fixed

- **`git stash list` and `git tag -l` falsely blocked** — destructive pattern now uses negative lookaheads to allow read-only variants while still blocking mutations.

## [0.8.3] - 2026-04-22

### Added

- **Go read-only commands** — `go doc`, `go list`, `go version`, and `go env` are now allowlisted during brainstorm and plan phases.

## [0.7.0] - 2026-04-11

### Added

- **Checkpoint review gates** — optional `checkpoint: test` and `checkpoint: done` labels on tasks in the implementation plan. The agent pauses at checkpoints for human review before proceeding. The agent assigns checkpoints based on complexity; the user can adjust when reviewing the plan.
- **Workspace setup in brainstorming** — brainstorming now creates the feature branch (or worktree) before committing the design doc, keeping `main` clean.
- **Merge strategy options in finalizing** — finalizing skill offers merge strategy choices (merge commit, squash, rebase) when completing a PR.

## [0.6.0] - 2026-04-10

### Changed

- **Complete rewrite**: replaced 25 extension files (~4,400 lines), 8 skills (~1,530 lines), 4 agent definitions, 3 custom tools, 2 custom commands, and complex session-based state persistence with 1 extension file (67 lines) and 4 skills (146 lines).

### Removed

- **Workflow monitor extension** (workflow-monitor.ts + 15-module workflow-monitor/ directory) — phase tracking, TDD warnings, debug enforcement, verification gating, branch safety, skip-confirmation gates, boundary prompts, and all session-based state persistence.
- **Plan tracker extension** (plan-tracker.ts) — per-task progress tool with TUI widget.
- **Subagent extension** (subagent/ directory, 7 files) — child process spawning for isolated implementation/review.
- **4 agent definitions** (implementer, worker, code-reviewer, spec-reviewer).
- **3 custom tools** (`plan_tracker`, `workflow_reference`, `subagent`).
- **2 custom commands** (`/workflow-next`, `/workflow-reset`).
- **4 supporting skills**: `test-driven-development`, `systematic-debugging`, `using-git-worktrees`, `receiving-code-review`, `dispatching-parallel-agents`.
- All 434 existing tests.

### Added

- **workflow-guard extension** (67 lines) — hard-blocks `write`/`edit` outside `docs/plans/` during brainstorm and plan phases. No state persistence. No custom tools.
- **4 simplified skills**:
  - `brainstorming` — explore, design, write design doc
  - `writing-plans` — break design into tasks with TDD scenarios, set up branch/worktree
  - `executing-tasks` — implement tasks with TDD discipline, handle code review
  - `finalizing` — archive docs, update changelog, create PR
- TDD three-scenario guidance merged into `writing-plans` and `executing-tasks` skills.
- Code review handling guidance merged into `executing-tasks` skill.
- Git worktree setup guidance merged into `writing-plans` skill.
- 6 unit tests for the workflow-guard extension.

### Design decisions

- Skills teach the agent *what* to do. The extension enforces *one* rule: no source writes during thinking phases.
- You control phases explicitly via `/skill:` commands. No auto-detection, no auto-advancing.
- `bash` stays available during brainstorm/plan for investigation commands. The theoretical bash-write loophole is accepted.
- No state persistence — phase resets on reload, you invoke the skill again.

## [0.8.1] - 2026-04-20

### Changed

- **Bash guard supports compound commands** — `&&`, `||`, `;` chains are now split and each sub-command is individually checked against the safe/destructive lists. Pipes (`|`) remain unsplit to allow `git log | head`-style usage.

### Fixed

- **Workflow guard write-blocking bug** — the tool_call handler returned `{ blocked: true }` instead of `{ block: true }`, so writes were never actually blocked during brainstorm/plan phases.
- **Skill matching was unanchored** — `/skill:finalizing` incorrectly matched `/skill:finalizing-extra` patterns; now requires `\b` word boundary.

## [0.8.0] - 2026-04-18

### Added

- **Bash guard during brainstorm/plan** — `bash` tool calls are restricted to a read-only allowlist (grep, find, cat, git status/log/diff, etc.). Destructive commands (rm, mv, install, git mutations, sudo, editors) are hard-blocked.

[Unreleased]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.12.0...HEAD
[2.12.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.11.1...v2.12.0
[2.11.1]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.11.0...v2.11.1
[2.11.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.10.0...v2.11.0
[2.10.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.9.0...v2.10.0
[2.9.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.8.1...v2.9.0
[2.8.1]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.8.0...v2.8.1
[2.8.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.7.0...v2.8.0
[2.7.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.6.0...v2.7.0
[2.6.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.5.0...v2.6.0
[2.5.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.3.0...v2.4.0
[2.3.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.1.2...v2.2.0
[2.1.2]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.1.1...v2.1.2
[2.1.1]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.8.0...v2.0.0
[1.8.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.6.1...v1.7.0
[1.6.1]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.5.0...v1.6.0
[1.5.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.18.0...v1.0.0
[0.18.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.13.2...v0.14.0
[0.13.2]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.13.1...v0.13.2
[0.13.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.12.0...v0.13.0
[0.11.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.8.4...v0.9.0
[0.8.3]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.8.2...v0.8.3
[0.8.1]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.7.1...v0.8.0
[0.7.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/yinloo-ola/pi-workflow-kit/compare/v0.5.3...v0.6.0
