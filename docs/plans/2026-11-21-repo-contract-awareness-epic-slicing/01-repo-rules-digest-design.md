# Design: Repo Rules Digest & Brainstorm Contract Carve-Out

## At a glance

Fresh-context reviewers currently evaluate code diffs and designs without access to repo-level invariants defined in `AGENTS.md` or dynamic learnings in `docs/lessons.md`, while brainstorming's "what, not how" rule can reject backend persistence and external contracts. This feature introduces a deterministic Node helper to extract bounded repo rules into review packets, updates reviewer role prompts to enforce them, adds a contract carve-out to `pwk-brainstorming`, and verifies validator tolerance for contract schemas.

**Key decisions**
- Dedicated extraction helper in `skills/pwk-executing-tasks/scripts/repo-rules.mjs` for standalone testability and zero-dependency reuse (rejected: inlining extraction entirely within `build-review-packet.mjs` — makes unit testing marker edge cases and truncation caps brittle).
- Hard ceiling of 120 lines / 4096 bytes with an explicit truncation notice to prevent doc bloating in fast-model context windows.
- Two-tier contract discovery in `AGENTS.md` (`<!-- pwk:contracts:start/end -->` markers preferred, heading fallback `## Contracts`, `## Invariants`, `## Engineering Rules`) to support both explicit and existing formats.
- Brainstorm contract carve-out: external/persistence contracts (SQL DDL, index tables, queue schemas, state machines) count as "what", while internal recipes, helper signatures, and test names remain excluded as "how".

| R# | Requirement in one line | Risk |
|----|--------------------------|------|
| 1 | Deterministic repo rules extraction helper with marker parsing and bounds | low |
| 2 | Inject Repo Rules Digest into review packet assembly before diff | low |
| 3 | Update reviewer agent role contracts to audit against the Repo Rules Digest | low |
| 4 | Add brainstorm contract carve-out and verify design validator tolerance | low |

## Requirements

### R1: Deterministic repo rules extraction helper with marker parsing and bounds
A Node.js module extracts active lessons from `docs/lessons.md` and contract blocks from `AGENTS.md`, enforcing line/byte bounds and graceful fallbacks.

**Acceptance criteria**
- Given a repository root with `docs/lessons.md`, When `extractRepoRules(projectRoot)` is called, Then all bullet points matching `^ {0,3}- ` are extracted under a `### Lessons Learned` section.
- Given `AGENTS.md` containing `<!-- pwk:contracts:start -->` and `<!-- pwk:contracts:end -->`, When extraction runs, Then the content between those markers is extracted under a `### Repository Contracts` section.
- Given `AGENTS.md` with no comment markers but containing a heading `## Contracts`, `## Invariants`, or `## Engineering Rules`, When extraction runs, Then the text under that heading up to the next heading of equal or higher level is extracted.
- Given neither `AGENTS.md` nor `docs/lessons.md` exists, When extraction runs, Then the helper returns an empty string without throwing errors or process failure.
- Given extracted repo rules exceeding 120 lines or 4096 bytes, When extraction runs, Then the output is truncated to the bound and ends with `\n[Truncated: Repo rules digest exceeded cap]`.

### Checkpoints: none
### Review: skip

### R2: Inject Repo Rules Digest into review packet assembly before diff
The review packet builder embeds the extracted Repo Rules Digest into generated packets when rules exist.

**Acceptance criteria**
- Given a project with extracted repo rules, When `build-review-packet.mjs` generates a feature or requirement packet, Then the packet includes a `## Repo Rules Digest` section immediately preceding `## Diff`.
- Given a project where `extractRepoRules(projectRoot)` returns an empty string, When `build-review-packet.mjs` runs, Then the packet omits the `## Repo Rules Digest` section completely.
- Given an existing valid project without contracts, When `build-review-packet.mjs` runs, Then all existing packet sections (`## Commits`, `## Changed files`, `## Acceptance criteria`, `## Feature acceptance`, `## Production-risk notes`, `## Diff`) remain identical in structure.

### Checkpoints: none
### Review: skip

### R3: Update reviewer agent role contracts to audit against the Repo Rules Digest
The canonical reviewer role prompts instruct reviewers to inspect the embedded Repo Rules Digest and flag violations.

**Acceptance criteria**
- Given `agents/pwk-design-reviewer.md`, When inspected, Then its checklist instructs auditing the design against any embedded repository contracts and reporting violations as findings.
- Given `agents/pwk-spec-reviewer.md`, When inspected, Then its checklist instructs verifying that implementation and tests adhere to any repo rules and invariant contracts in the packet digest.
- Given `agents/pwk-hazard-reviewer.md`, When inspected, Then its checklist includes checking for violations of persistence, migration, or external contracts declared in the repo rules digest.

### Checkpoints: none
### Review: skip

### R4: Add brainstorm contract carve-out and verify design validator tolerance
`pwk-brainstorming` documents the contract carve-out and `validate-design.mjs` validates designs containing contract tables and schema blocks without warnings or errors.

**Acceptance criteria**
- Given `skills/pwk-brainstorming/SKILL.md` (and `references/design-format.md`), When inspected, Then it explicitly specifies that repo-required external and persistence contracts (SQL DDL, index tables, payload schemas, state machines) belong in the design doc as part of "what", while internal helper signatures, file edit recipes, and test lists remain excluded as "how".
- Given a design document containing SQL DDL blocks and an API error-contract table alongside standard `### R<n>:` requirement blocks, When `validate-design.mjs` executes, Then it exits with code 0 and reports structural checks passed.

### Checkpoints: none
### Review: skip

## Approaches considered

1. **Dedicated pure helper module (`repo-rules.mjs`) (Selected):** Place extraction logic in `skills/pwk-executing-tasks/scripts/repo-rules.mjs` exporting pure functions, integrated into `build-review-packet.mjs`. Enables comprehensive unit testing of markers, headings, truncation, and missing files without requiring complex git fixtures.
2. **Inlining in `build-review-packet.mjs` (Rejected: makes unit testing marker edge cases and truncation caps brittle):** Adding regex and parsing directly into the packet builder couples extraction to Git packet CLI flags and makes isolated testing cumbersome.
3. **Shell script parser (Rejected: platform inconsistency):** Using sed/awk in shell commands breaks cross-platform portability and risks regex dialect mismatches.

## Architecture & Components

- `skills/pwk-executing-tasks/scripts/repo-rules.mjs`: Pure ES module exporting `extractRepoRules(projectRoot, options)`. Reads `docs/lessons.md` and `AGENTS.md` safely via `node:fs`, strips comments, parses marker pairs or fallback headings, applies line/byte truncation caps, and formats the output markdown.
- `skills/pwk-executing-tasks/scripts/build-review-packet.mjs`: Imports `extractRepoRules` and appends `["Repo Rules Digest", repoRules]` to the packet section list when `repoRules` is non-empty.
- `agents/pwk-design-reviewer.md`, `agents/pwk-spec-reviewer.md`, `agents/pwk-hazard-reviewer.md`: Adds contract compliance checks to reviewer checklists.
- `skills/pwk-brainstorming/SKILL.md` & `references/design-format.md`: Documents the contract carve-out.
- `skills/pwk-brainstorming/scripts/validate-design.mjs`: Ensures non-requirement headings and tables within allowed sections do not trip requirement syntax validations.

## Data flow

```
docs/lessons.md + AGENTS.md
           │
           ▼
[repo-rules.mjs: extractRepoRules]
           │
           ▼ (Repo Rules Digest Markdown, capped at 4KB)
[build-review-packet.mjs]
           │
           ▼
<leaf>-review-packet.md (Section: ## Repo Rules Digest)
           │
           ▼
[Subagent Reviewers: spec / hazard / design] -> Findings if repo rules violated
```

## Error handling & Edge cases

- Missing `AGENTS.md` or `docs/lessons.md`: Silently ignored; returns empty string.
- Malformed marker pair (e.g. start marker without end marker): Ignores marker pair and falls back to heading scan.
- Excessively large files: Truncated to 120 lines or 4096 bytes with notice; prevents reviewer context bloat.
- Multiple contract headings: Combines all matching contract sections up to the byte/line limit.
- Windows CRLF vs Linux LF: Normalizes line breaks to `\n` during parsing.

## Testing strategy

- Unit tests (`tests/repo-rules.test.ts`):
  - Test lessons bullet extraction.
  - Test `<!-- pwk:contracts:start/end -->` marker extraction.
  - Test heading fallback extraction (`## Contracts`, `## Invariants`, `## Engineering Rules`).
  - Test graceful fallback when files are absent.
  - Test truncation on 120 lines and 4096 bytes with truncation marker.
- Review packet integration tests (`tests/review-packet.test.ts` & `tests/review-packet-cli.test.ts`):
  - Verify packet includes `## Repo Rules Digest` before `## Diff` when rules exist.
  - Verify packet omits section when rules are absent.
- Design validator tests (`tests/design-validator.test.ts`):
  - Test design with DDL code blocks and contract tables passes.
- Skill linting (`tests/skill-lint.mjs`):
  - Verify word budgets and marker consistency across modified skills and agents.

## Feature acceptance

- Given a repository containing `docs/lessons.md` bullets and an `AGENTS.md` contract block, When `build-review-packet.mjs` generates a review packet, Then the packet contains a `## Repo Rules Digest` section before `## Diff` containing the bounded bullets and contracts, and `validate-design.mjs` validates a design containing persistence DDL with zero errors.

### Feature review: auto

> Design review: unavailable — no spawn capability in session (host tools: read/bash/edit/write/codemode; codemode ALL_TOOLS: read/bash/edit/write; MCP tool searches empty; no delegation provider installed, .agents/agents/ absent)
