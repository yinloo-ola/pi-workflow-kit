# Progress: design-review

Design: docs/plans/2026-11-01-design-review/design-review-design.md

Branch: 2026-11-01-design-review

Setup: n/a

Started: 2026-11-01T06:43:35Z

Last updated: 2026-11-01T07:37:07Z

Feature phase: done

## Requirements
| # | Done | Requirement | Per-req ceremony | Commit |
|---|------|-------------|-----------------|--------|
| 1 | ✅ | Design-reviewer role contract | — | 400a2a0 |
| 2 | ✅ | Design-review reference protocol | — | 51472e6 |
| 3 | ✅ | Brainstorm flow gains step 8 | — | d1e3d71 19ff00e |
| 4 | ✅ | Sixth role wired into setup and guard | — | f5bdc97 |
| 5 | ✅ | Docs and provider contract state the new reality | — | a4412b4 |

## Execution summary
| R# | Requirement | How it was built | Deviated? | Evidence |
|----|-------------|------------------|-----------|----------|
| 1 | Design-reviewer role contract | New canonical role file with the shared reviewer discipline portion, a design-doc input section, six-check checklist, and a three-value severity enum; registered in ROLE_NAMES so setup installs six roles. | order: ROLE_NAMES line + exact-set/count assertions landed with R1 — the file and its registration share one green point; splitting them reds the package-integrity test | 400a2a0 — role installed by bare setup, judgment tier asserted |
| 2 | Design-review reference protocol | New reference owning the main-agent side: spawn ladder (enumerate first, provider, generic spawn with installed-then-packaged role-file framing, record-unavailable as a trailing design-doc line; retry once on failed/empty/truncated reports; inline never a rung), the three-disposition resolve loop, and the per-leaf umbrella note. Budget row added (401); corpus ceiling re-derived from measurement. | order: REQUIRED_RESOURCES registration deferred to R5 — it reds the resource-guidance test until published docs locate the file; one green point | 51472e6 — ladder order + dispositions asserted in E2E |
| 3 | Brainstorm flow gains step 8 | Step 7 keeps write+validate; approval prose moved to new step 8 (non-trivial only) pointing at the reference; trivial path states it skips the review. | | d1e3d71 — E2E scenario 3 green; lint step-span checks green |
| 4 | Sixth role wired into setup and guard | `--all-roles` scope print derives its count from `REVIEWER_ROLES.length` (was hardcoded "all four reviewers"); hint-coverage test extended to the design reviewer plus the notification text; count-skipped assertion made count-derived. | | f5bdc97 — notification asserts "all 5 reviewers"; default split leaves the new role unhinted |
| 5 | Docs and provider contract state the new reality | Roster claims updated to six roles / five reviewers across AGENTS.md, README, developer-usage-guide; design-review guidance added to README, both guides, oversight model, and workflow-phases; provider contract gains the `pwk-design-reviewer` role and the never-inline divergence paragraph; REQUIRED_RESOURCES registers the reference. | | a4412b4 — resource-guidance + docs-consistency tests green |

## Deviation records

<!-- One short paragraph per design-decision reversal -->

## Code digest

### Summary
The kit gains a sixth canonical role, `pwk-design-reviewer`, and brainstorm now closes non-trivial designs with one fresh-context review of the written design doc before your approval. The reviewer reports numbered findings (`blocker | gap | note`) against six checks; the resolve loop turns each into a doc edit, a recorded rejection, or a human-set deferral. Delegation follows a spawn-or-skip ladder — compatible provider, then any generic subagent — and inline review is never a fallback.

### Flow
- **Spine** — brainstorm step 7 writes+validates the doc -> [R3] step 8 enumerates spawn options -> [R2] ladder: provider, or generic spawn framing the role file (installed, else packaged), or records `Design review: unavailable` -> [R1] reviewer runs the six checks, returns numbered findings -> [R2] resolve loop (fix -> edit + re-validate / reject -> `(rejected: …)` / defer -> human-set tag) -> human approval closes the phase
- **Branches**
  - `failed, empty, or truncated report` -> retry once -> next rung [R2]
  - `no spawn mechanism at all` -> trailing `> Design review: unavailable — <enumeration result>` line in the design doc -> approval proceeds [R2]
  - `trivial fast-path` -> no design review, one-turn doc ships on the full suite [R3] — was: approval closed step 7 for every shape
  - `--all-roles` -> fast-model hint covers five reviewers, count derived from the role list [R4] — was: hardcoded "all four reviewers"
- **Side effects** — writes: `agents/pwk-design-reviewer.md` copied into `.agents/agents/` by `/pwk-setup` · reads: design doc + repository (reviewer, read-only)

### Gotchas
- The no-inline-fallback rule is a deliberate divergence from the execute-time review: an inline pass re-runs the author's own assumption gate and sells it as fresh review — the provider contract records why, so it is not "fixed" later.
- Umbrella leaves are reviewed when written, so later leaves are checked against implemented predecessors — cross-slice drift surfaces at brainstorm, not at execute.

### Key files
- `agents/pwk-design-reviewer.md` — the self-contained reviewer contract (six checks, findings format)
- `skills/pwk-brainstorming/references/design-review.md` — spawn ladder + resolve loop (main-agent protocol)
- `skills/pwk-brainstorming/SKILL.md` — step 7/8 split; approval gate moved to step 8
- `extensions/workflow-guard.ts` — `ROLE_NAMES` + derived `--all-roles` scope
- `tests/design-review.e2e.test.ts` — the four feature-acceptance scenarios
