# Progress: 01-repo-rules-digest

Design: docs/plans/2026-11-21-repo-contract-awareness-epic-slicing/01-repo-rules-digest-design.md

Branch: 2026-11-21-repo-contract-awareness-epic-slicing

Setup: n/a

Started: 2026-11-21T10:25:34Z

Last updated: 2026-11-21T12:05:26.590Z

Feature phase: done

## Requirements
| # | Done | Requirement | Per-req ceremony | Commit |
|---|------|-------------|-----------------|--------|
| 1 | ✅ | Deterministic repo rules extraction helper with marker parsing and bounds | — | d902355 |
| 2 | ✅ | Inject Repo Rules Digest into review packet assembly before diff | — | b622bbd |
| 3 | ✅ | Update reviewer agent role contracts to audit against the Repo Rules Digest | — | bd50bd1 |
| 4 | ✅ | Add brainstorm contract carve-out and verify design validator tolerance | — | 195e0bc |

## Execution summary
| R# | Requirement | How it was built | Deviated? | Evidence |
|----|-------------|------------------|-----------|----------|
| 1 | Deterministic repo rules extraction helper with marker parsing and bounds | Pure node-builtin module extractRepoRules(projectRoot): lessons bullets plus AGENTS.md marker pairs (heading fallback Contracts/Invariants/Engineering Rules to next same-or-higher heading), comment stripping, strict UTF-8 refusal, 120-line/4096-byte cap with truncation notice. | — | tests/repo-rules.test.ts green over the helper (10 cases incl. malformed-marker fallback and byte cap); cap invariant: whole output at most 4096 bytes, notice included |
| 2 | Inject Repo Rules Digest into review packet assembly before diff | build-review-packet.mjs imports the sibling helper and appends a Repo Rules Digest section right before the Diff when extraction returns content; the imports-only-node-builtin test now walks same-directory siblings transitively. | — | feature E2E green: packet carries the digest immediately before ## Diff; omission pin green on a rules-free fixture (tests/review-packet-cli.test.ts) |
| 3 | Update reviewer agent role contracts to audit against the Repo Rules Digest | Design reviewer gains check 7 (audit against AGENTS.md contract block and docs/lessons.md, violations are gaps); spec and hazard reviewers audit the packet's Repo Rules Digest in their checklists. | — | role-contracts red-to-green: three new checklist assertions pass; full suite green at bd50bd1 |
| 4 | Add brainstorm contract carve-out and verify design validator tolerance | design-format.md gains the repo-required-contracts block rule (DDL, index tables, payload schemas, state machines are what; helper signatures, edit recipes, test lists stay out), SKILL.md carries the two-line carve-out, and a validator test pins tolerance for contract sections. | — | single-doc red-to-green carve-out assertions; design-validator contract-section case exits 0; full suite green at 195e0bc |

## Deviation records

<!-- One short paragraph per design-decision reversal -->

## Code digest

### Summary
Review packets now carry the repo's own rules: a dependency-free helper extracts active `docs/lessons.md` bullets and `AGENTS.md` contract blocks into a bounded digest that `build-review-packet.mjs` embeds immediately before the diff, so fresh-context reviewers see project invariants alongside the code. Brainstorming now treats repo-required persistence and external contracts (DDL, index tables, payload schemas, state machines) as design-doc "what", and three reviewer roles audit against the digest.

### Flow
- **Spine** — `packet build -> [R1] extractRepoRules(project): lessons bullets + marker pairs (heading fallback) -> [R2] Repo Rules Digest section ahead of the diff -> [R3] reviewers audit the diff against the digest -> [R4] design docs carry repo contracts as what`
- **Branches**
  - `no valid marker pair -> heading scan governs the body (Contracts | Invariants | Engineering Rules)` [R1]
  - `digest over 120 lines or 4096 bytes -> truncate with notice; the notice rides inside the byte cap` [R1]
  - `no repo rules present -> digest section omitted entirely` [R2]
- **Side effects** — reads: `AGENTS.md`, `docs/lessons.md` · writes: the packet file only
### Gotchas
- The marker scan must run on comment-intact lines — the markers are HTML comments, so comment-stripping first destroys them — was: the first implementation stripped comments before scanning.
- `cutToBytes` clamps its budget at zero: a sub-notice cap otherwise turns `buffer.subarray(0, negative)` into a from-the-end slice that blows the cap.
### Key files
- `skills/pwk-executing-tasks/scripts/repo-rules.mjs` — the extraction helper: caps, markers, heading fallback, strict UTF-8 refusal
- `skills/pwk-executing-tasks/scripts/build-review-packet.mjs` — digest injection immediately before Diff
- `agents/pwk-design-reviewer.md`, `agents/pwk-spec-reviewer.md`, `agents/pwk-hazard-reviewer.md` — digest-audit checklist entries
- `skills/pwk-brainstorming/references/design-format.md` (+ SKILL.md pointer) — the contracts-are-what block rule
