# Design: fresh-context design review + resolve loop

## At a glance

The design doc is the contract every downstream check verifies against, but its only critics today are the agent that wrote it (assumption gate) and the human; the kit's four fresh reviewers never see it — they review code diffs at execute time only. This feature adds one fresh-context review round of the written design doc inside `pwk-brainstorming`, plus an explicit resolve loop that turns each finding into a doc edit, a recorded rejection, or a human-set deferral. It lands as a sixth canonical role (`pwk-design-reviewer`), one new reference contract, and a new step 8 in the brainstorm flow; the execute-time review, the guard's enforcement, and the tag vocabulary are untouched. The review is spawn-or-skip: the agent must try every subagent mechanism available and never reviews the doc inline.

**Key decisions**

- Fresh eyes on the written doc, not the conversation draft — the doc is a pointable file, so no packet builder is needed. (rejected: EGM's separate brief/draft sidecar files — violates the no-sidecar-file rule and the single-buildable-artifact principle)
- One new canonical role, self-contained — providers spawn it without the skill loaded. (rejected: a design-doc mode bolted onto the four code reviewers — they are contracts for code per the human's steer; their cross-role conduct block is byte-pinned and per-contract edits create upgrade friction via install-conflict rules)
- Judgment-tier resources for the reviewer (`max_turns: 40`, no `thinking`) — semantic depth is the point. (rejected: fast tier — the review's value is the judgment)
- Spawn-or-skip fallback ladder: enumerate first, compatible provider, any generic spawn tool with the role file as framing, record unavailable — never inline. (rejected: an inline adversarial self-review — fresh context cannot be faked, so an inline pass defeats the feature's point)
- Always-on for non-trivial designs; no new tag. (rejected: a `### Design review:` tag — one bit of state is not worth validator `TAG_VALUES` + lint vocabulary + mirror sweep)
- One review round; re-review only when the human asks. (rejected: an automatic loop-until-clean — violates proportionality; the human approval gate is the backstop)
- Dispositions land in the doc itself: fixes are edits, rejections become `(rejected: …)` Key-decisions clauses, deferrals are human-set tags. (rejected: a persisted `<leaf>-design-review.md` findings leaf — collides with no-sidecar-file and needs filename registration across ~15 sites)

| R# | Requirement in one line | Risk |
|---|---|---|
| R1 | Self-contained `pwk-design-reviewer` role contract (sixth role) | |
| R2 | `design-review.md` reference: fallback ladder + resolve protocol | |
| R3 | Brainstorm step 7/8 split: review + resolve before approval | |
| R4 | Sixth role wired into setup and guard, not fast-tier | |
| R5 | Docs and provider contract state the new roster and tier | |

## Requirements

### R1: Design-reviewer role contract

`agents/pwk-design-reviewer.md` exists as the kit's sixth canonical role: a fresh-context, read-only, bounded reviewer of a written design doc, self-sufficient at spawn time.

**Acceptance criteria**

- Given the repo tree, When `agents/` is listed, Then `pwk-design-reviewer.md` exists with YAML frontmatter (`name`, `description`, `tools`, `systemPromptMode: replace`) declaring read-only tools.
- Given the role file body, When it is read, Then it states the six check areas — criteria probe-ability, unstated assumptions, missing edge/error cases, internal consistency (At a glance ↔ R# blocks ↔ Feature acceptance ↔ tags/risk notes), code-grounding of current-behavior claims, requirement slicing — and requires file-cited evidence for every finding.
- Given the role file body, When it is read, Then findings are numbered, each shaped `severity | location (R# or section) | issue | recommendation` with severity limited to `blocker | gap | note`, and the file states the reviewer reports only and never edits.
- Given the role file alone with no skill files present, When a provider spawns it, Then every reviewer-facing instruction resolves within the file; its only required external inputs are the design-doc path and repo root. (edge: a provider that discovers roles cannot be required to load skill context)
- Given the reviewer discipline portion shared across the four code-reviewer contracts (body-start through `## Working from the packet`, exclusive), When the new file is compared, Then it carries that portion byte-identical and its packet-equivalent section names the design-doc path and repo root as inputs. (edge: byte-identity deliberately covers the discipline portion only — the per-role packet paragraph is sanctioned to differ, and the four existing files stay byte-unchanged)
- Given the severity enum, When findings are checked, Then it is exactly `blocker | gap | note` — no fourth severity appears. (edge)
- Given the role file's declared resources, When it is read, Then it states judgment-tier limits — `max_turns: 40`, no `thinking` field — matching the spec/tracing reviewers.

### Checkpoints: none
### Review: skip

### R2: Design-review reference protocol

`skills/pwk-brainstorming/references/design-review.md` owns the main-agent-side protocol: the spawn ladder, the resolve loop, and the no-inline rule.

**Acceptance criteria**

- Given the reference file, When it is read, Then the fallback ladder appears in order — enumerate the session's tools first; a compatible provider with the installed role; any generic spawn capability, framing the spawn with the role file (installed `.agents/agents/pwk-design-reviewer.md` when present, else the kit's packaged `agents/` copy) plus doc path and repo root; only on verified absence of every spawn mechanism, record `Design review: unavailable (<enumeration result>)` — and inline review is stated as never an option at any rung.
- Given a failed, empty, or truncated spawn attempt, When the ladder is consulted, Then it says retry once before taking the unavailable rung, treating an incomplete report as a failure. (edge: mirrors the code reviewers' early-wrap disclosure)
- Given findings from the reviewer, When the resolve loop runs, Then it states the three dispositions — fix (edit the doc, re-run the validator; a fix needing a business fact re-opens the numbered-question format), reject (a `(rejected: …)` clause in Key decisions, only when the fork was real), defer (only the human converts it, setting an explicit `### Review` value — `inline` or `parallel` — on the specific requirement or adding production-risk notes that drive `auto`; the design never sets it) — with one round and re-review only when the human asks.
- Given the new reference file, When the skill-text corpus lint runs, Then the reference carries a word-budget entry and the corpus assertions count it as the twelfth loadable file with the ceiling re-derived.
- Given a session at the unavailable rung, When the record is written, Then it lands as one trailing line in the design doc (`> Design review: unavailable — <enumeration result>`), grep-probeable by later phases.
- Given an umbrella topic, When a leaf design is written, Then the reference states each leaf's design is reviewed when written. (edge: later leaves get checked against implemented predecessors, catching cross-slice drift)

### Checkpoints: none
### Review: skip

### R3: Brainstorm flow gains step 8

`skills/pwk-brainstorming/SKILL.md` splits the current step 7: write plus structural validation stay step 7 without the approval gate; a new step 8 runs the design review + resolve loop and closes with the human approval that step 7 held.

**Acceptance criteria**

- Given SKILL.md, When the process list is read, Then step 8 exists after the write/validate step, runs only for non-trivial designs, points at `references/design-review.md`, and carries the approval-gate prose (human approval of the design including feature acceptance completes the phase).
- Given the trivial fast-path text, When it is read, Then it still contains `Skip steps 3–6` verbatim and explicitly states the minimal one-turn doc skips the design review.
- Given a finding whose fix needs a business fact, When the resolve loop applies, Then a numbered question re-opens instead of the fact entering the doc unconfirmed. (edge: the no-silent-assumptions hard rule survives)
- Given the step-8 text alone, When the skill word budget is measured, Then it fits with the reference as the single home for the detail. (edge: E3 — the step stays a short pointer)

### Checkpoints: none
### Review: skip

### R4: Sixth role wired into setup and guard

`workflow-guard.ts` and the setup path treat `pwk-design-reviewer` as a full role while leaving fast-tier semantics untouched.

**Acceptance criteria**

- Given `ROLE_NAMES` in workflow-guard.ts, When it is read, Then it contains `pwk-design-reviewer` and `FAST_TIER_ROLES` does not.
- Given a scratch project with the kit installed, When bare `/pwk-setup` runs, Then `.agents/agents/` holds all six role files including `pwk-design-reviewer.md`.
- Given `/pwk-setup --fast-model <model> --all-roles`, When the hint is applied, Then it covers five reviewers including the design reviewer. (edge: bare `--fast-model` without `--all-roles` still hints only the smell/hazard copies)
- Given the existing install-conflict rules, When an older installation re-runs setup, Then substitution-aware behavior applies to the new file unchanged and symlink destinations are still rejected. (edge)
- Given the setup summary strings, When setup or `--all-roles` completes, Then the installed/skipped count and the reviewer-count print state six files / five reviewers (both are literal strings today: the setup summary in the setup-command tests, the print at workflow-guard.ts:629). (edge: stale counts are the cross-cutting-claim trap)

### Checkpoints: none
### Review: skip

### R5: Docs and provider contract state the new reality

Every site claiming the kit's total role roster or the design phase's step sequence states the new shape; the provider contract recognizes the generic-spawn tier.

**Acceptance criteria**

- Given `docs/provider-delegation-contract.md`, When it is read, Then it notes the tier below a compatible provider: a generic spawn capability carrying the role file as framing satisfies the design review's delegation need.
- Given a repo-wide sweep for roster claims (`four reviewers`, `five canonical role files`, role-name lists), When each site asserting the kit's total roster is checked, Then it names six roles including the design reviewer, while sites describing the execute-time feature review's four code reviewers remain accurate and unchanged.
- Given `docs/workflow-phases.md` and `docs/developer-usage-guide.md`, When the design-phase sections are read, Then they include the review step and its record-on-unavailable behavior.
- Given README's design-phase mention, When it is read, Then it matches the shipped behavior. (edge: swept by concept, not by the phrase edited)

### Checkpoints: none
### Review: skip

## Feature acceptance

- Given a clean checkout of the shipped branch, When `npm run check` runs, Then it exits 0 with the new skill-lint assertions and updated exact-set tests active, each of which failed before its content landed (red-green proven by commit order).
- Given a scratch project with the kit installed, When bare `/pwk-setup` runs, Then `.agents/agents/pwk-design-reviewer.md` exists beside the five existing role files.
- Given a non-trivial brainstorm that has written and validated its design doc in a harness with any spawn capability, When the session runs step 8, Then it enumerates its tools, spawns a fresh read-only reviewer against the doc path, and resolves each finding as an edit, a recorded rejection, or a human-set deferral — writing nothing outside `docs/plans/`.
- Given a harness with no spawn capability at all, When step 8 is reached, Then the session records `Design review: unavailable` with its enumeration result as a trailing line in the design doc and proceeds to human approval — the design is never reviewed by its author inline.

### Feature review: auto

## Approaches considered

- **Extend the four code reviewers with a design-doc mode** — lost: their contracts are for code (the human's explicit steer), the packet-input sections are byte-pinned, and editing canonical contracts creates substitution conflicts for existing installs on upgrade. A design-phase-shaped role also has the recon-scout precedent.
- **Inline adversarial self-review as the no-provider fallback** — lost: the reviewer's entire value is context the author does not have; an inline pass re-runs the assumption gate the author already swept and sells it as fresh review. The kit's execute-time inline fallback exists because one agent genuinely can review a diff; that reasoning does not transfer. Follow-on: a generic spawn tool (any harness subagent) counts as delegation for this review — verified this session, where the recon scout ran on a generic read-only agent.
- **A `### Design review:` tag mirroring `### Feature review: auto`** — lost: one bit of state (fired/skipped) would add validator enum + lint vocabularies + mirror sweep across every site stating the tag lists. Always-on for non-trivial plus conversational strike gives the same control.
- **Persisted findings leaf (`<leaf>-design-review.md`)** — lost: contradicts the no-sidecar-file principle; the resolved doc is the record; the filename vocabulary would need registration at every site enumerating leaf types. The doc's existing `(rejected: …)` clause is the disposition home.
- **EGM's full loop (sidecar brief, per-section draft pauses, five review stages, review-loop until clean)** — lost: contradicts recorded kit decisions (single buildable artifact, one-pass presentation, proportionality); this feature imports the skeleton — one fresh review round plus an explicit resolve loop — which is where EGM's value concentrates for a kit that already enforces the rest.
- **Reuse `build-review-packet.mjs`** — lost: the packet exists because a diff is not pointable-at; the design doc is a file on disk, so a one-liner spawn pointing at the path replaces the builder entirely.
