# Design: thermo-nuclear smell review

## At a glance

The kit's smell reviewer flags classic smells (shallow modules, duplication, naming) but stays local — it never asks whether the change should be restructured wholesale. The user finds the thermo-nuclear review standard (ambitious structural simplification, "code judo" moves, spaghetti-growth and boundary policing) far more valuable and wants it as the kit's smell review, replacing the current checklist everywhere the smell review runs: the delegated role contract, the inline `pwk-code-review` mirror, and the lint pins that keep them aligned.

Key decisions:
- Content-only swap inside `agents/pwk-smell-reviewer.md` — role name, review tag, parallel-review count, and reporting contract unchanged (`rejected: new sibling pwk-quality-reviewer role — adds a fifth reviewer and changes `parallel-review` counts and cost everywhere for overlapping coverage`).
- Compressed checklist, not a skill transplant (`rejected: copy the thermo-nuclear SKILL.md verbatim into the role — ~190 lines of tone coaching and remedy lists dilute the reporting contract and violate the kit's editorial rules E1/E2`).
- Thermo-nuclear's approval bar and verdict language do not migrate — the kit's reviewers only report; the human dispositions (`rejected: keep the approval bar — verdicts break the oversight model, which routes every finding through the human`).
- Smell reviewer moves from `thinking: low` to `thinking: medium` — the "code judo" ambition is judgment-heavy; `max_turns: 20` and the `--fast-model` model-line wiring stay unchanged. The "fast-tier" label for the smell/hazard pair stays as-is in docs and test constants despite the raised thinking (naming drift recorded here; renaming is a follow-up, not part of this change).
- Hazard lane stays separate — thermo-nuclear standard 7 (parallelism/atomicity) is the hazard reviewer's territory and is not imported (one home per rule, E3).

| R# | Requirement in one line | Risk |
|----|-------------------------|------|
| R1 | Role checklist carries the compressed thermo-nuclear standard | |
| R2 | Inline mirror and lint pins move to the new sentences together | |
| R3 | Role frontmatter: description refreshed, thinking raised to medium | |

## Requirements

### R1: Role checklist carries the compressed thermo-nuclear standard
The `### Code smells` checklist in `agents/pwk-smell-reviewer.md` is replaced by compressed bullets from thermo-nuclear standards 0–6, each stating a trigger and what to flag, plus the finding-priority order and the instruction to prefer few high-conviction structural findings over long nit lists. Retired bullets are absorbed, not dropped: duplication survives as "near-duplicate of a canonical helper / copy-pasted logic", shallow modules, missing seams, and premature abstraction all merge into "abstraction not earning its keep" (no separate seams bullet survives), and poor naming, magic values, and dead code are carried by an explicit legibility bullet sourced from the thermo-nuclear priority list's "Legibility and maintainability" tier. The current scoping sentence ("Flag only smells that require large refactors risky to the requirement; everything else is for the main agent to fix") is retired — the high-conviction/anti-nit instruction replaces it. The authority boundary, reporting contract, and packet-discipline sections stay verbatim.

Pinned sentences (authored verbatim, one line each, in the role file and mirrored per R2):
- `Is there a code-judo move that would delete whole branches, helpers, or layers from this change rather than rearrange them?`
- `Copy-pasted logic or a bespoke helper where the codebase already has a canonical utility for the job`
- `Poor naming, magic values, or dead code that makes the changed code harder to scan`
- `Ad-hoc conditionals or special-case branches bolted onto unrelated flows instead of a dedicated abstraction`
- `Prefer a few high-conviction structural findings over a long list of cosmetic notes`

Each pin appears as a bare line in both files — a `- ` list-marker prefix is fine, but no inline code spans, quotes, trailing punctuation after the sentence, or wrapping across lines (check 13c matches `sentence\n` exactly).

**Acceptance criteria**
- Given the rewritten role file, When grep finds each new pinned sentence, Then every sentence appears as a line-complete match in `agents/pwk-smell-reviewer.md`.
- Given the rewritten role file, When grep tests for the retired scoping sentence, Then no "large refactors risky to the requirement" match is found.
- Given the rewritten role file, When grep probes each absorbed claim, Then positive matches exist for the structural-simplification ambition ("earning its keep"), duplication ("near-duplicate"), the 1k-line threshold ("1,000 lines" or "1k lines"), spaghetti growth (the pinned ad-hoc-conditionals sentence), and the priority order / anti-nit instruction (the pinned high-conviction sentence).
- Given the rewritten role file, When grep tests for the three retired old sentences ("Shallow modules (interface nearly as complex as implementation)", "Missing seams or premature abstraction", "Poor naming, magic values, dead code"), Then no line-complete match is found — none survives verbatim.
- Given the rewritten role file, When grep tests for approval-bar language (approve/blocker verdict phrasing), Then no match is found — the file states findings only.
- Given the rewritten role file, When grep tests the reporting-contract sentences (`## Reporting contract`, file:line evidence, explicit `No findings`), Then each survives unchanged.
- Given the rewritten role file, When grep tests for the kit-wide banned phrasing, Then no "integration tests" match is found.
- Given the rewritten role file, When grep tests for the spec coverage table, Then no `| R# | Verdict | Evidence |` match is found (coverage stays spec-reviewer-only).
- Given the rewritten role file, When grep tests for hazard-lane vocabulary (unbounded ops, missing indexes, transactions, injection), Then no match is found — standard 7 vocabulary stays in the hazard contract.

### Checkpoints: none
### Review: skip

### R2: Inline mirror and lint pins move to the new sentences together
`skills/pwk-code-review/SKILL.md` step 4 (🧹 Code smells) mirrors the new checklist bullets, and `tests/skill-lint.mjs` `ALIGNED_WITH_ROLES` pins the new sentences — one per side, updated in the same commit, so check 13c passes with role and skill aligned. The three old smell pins ("Shallow modules (interface nearly as complex as implementation)", "Missing seams or premature abstraction", "Poor naming, magic values, dead code") are removed from `ALIGNED_WITH_ROLES` in that same commit — no retired sentence stays pinned. Each pinned sentence is authored as a single line in both files (check 13c matches `sentence\n` line-completely), never wrapped or split across lines. The inline path keeps its sanctioned divergence (fix directly vs report).

**Acceptance criteria**
- Given the updated skill and lint, When `npm test` runs, Then skill-lint check 13c passes with every new smell sentence present line-complete in both `agents/pwk-smell-reviewer.md` and `skills/pwk-code-review/SKILL.md`.
- Given the updated skill, When grep tests step 4, Then the "Code smells — fix these directly" divergence marker still matches.

### Checkpoints: none
### Review: skip

### R3: Role frontmatter: description refreshed, thinking raised to medium
The role's frontmatter `description:` reflects the new scope (ambitious structural simplification, code-judo restructurings, spaghetti-growth and boundary policing), and `thinking:` moves from `low` to `medium` on the smell reviewer only — the hazard reviewer stays `low`. `max_turns: 20`, the `# model:` comment placeholder, and the `--fast-model` model-line substitution wiring are untouched.

**Acceptance criteria**
- Given the updated role file, When grep inspects frontmatter, Then `thinking: medium` matches on `pwk-smell-reviewer` and `thinking: low` still matches on `pwk-hazard-reviewer`.
- Given the updated role file, When grep inspects frontmatter, Then `max_turns: 20` and `# model: ` still match on `pwk-smell-reviewer`, and no hard `model:` line exists.
- Given the updated test files, When `npm test` runs, Then both pinning tests pass after their edits: `tests/role-contracts.test.ts` ("should ship fast-tier hints on checklist roles") is rewritten to assert `thinking: medium` for the smell reviewer and `thinking: low` for the hazard reviewer, and `tests/review-cost-optimization.test.ts` adjusts its fast-role frontmatter assertions so the smell reviewer expects `thinking: medium` and the hazard reviewer `thinking: low` (the current assertion loops over both roles in one pass, so it splits per role); `tests/setup-command.test.ts` passes unchanged (it pins only the `model:` / `# model:` lines).

### Checkpoints: none
### Review: skip

## Feature acceptance

- Given the five updated files (`agents/pwk-smell-reviewer.md`, `skills/pwk-code-review/SKILL.md`, `tests/skill-lint.mjs`, `tests/role-contracts.test.ts`, `tests/review-cost-optimization.test.ts`), When `npm run check` runs, Then lint and the full vitest suite pass, including the rewritten skill-lint 13c alignment pins, the role-contract frontmatter assertions, and the setup-command fast-pair tests.
- Given the working tree before commit, When `git diff agents/pwk-smell-reviewer.md skills/pwk-code-review/SKILL.md tests/skill-lint.mjs tests/role-contracts.test.ts tests/review-cost-optimization.test.ts` is inspected, Then only the checklist body, the frontmatter `description:`/`thinking:` lines, the pinned sentences, the test pins, and `pwk-code-review` step 4's smell bullets plus its divergence marker changed — no other step or principle in the skill was touched, no reporting-contract or packet-discipline sentence was touched in the role file, and no unrelated pin or assertion was removed.

### Feature review: auto
