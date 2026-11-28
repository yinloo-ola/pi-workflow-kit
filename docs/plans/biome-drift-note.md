# Note: biome baseline drift (found during the 02-slice-dag-state review)

Not a topic artifact — this note sits at the docs/plans top level so no topic-folder
disposal can match it, and the discovery globs (*-design.md / overview.md) do not
surface it: the next session must be pointed here explicitly.

**Finding.** `biome check .` (i.e. `npm run lint`, half of `npm run check`) is red at
commit 382d535 — the slice-01 ship point, before any slice-02 work — under the
currently installed @biomejs/biome, on roughly ten files slice 02 never touched:
`skills/pwk-executing-tasks/scripts/repo-rules.mjs`, `tests/node-helpers.test.ts`,
`tests/design-validator.test.ts`, `tests/ref-helper.test.ts`,
`tests/repo-rules.test.ts`, and `tests/tools/*.mjs`. An older biome passes the same
tree, so this is a toolchain/rules drift, not a regression introduced by any in-flight
topic. Slice-02's own files are biome-clean and the vitest suite is fully green.

**Impact.** `npm run check` cannot go green repo-wide until this is resolved, which
blocks the AGENTS.md commit gate for every future slice, independent of their own
cleanliness.

**Suggested handling.** A separate trivial topic: either pin the biome version that
matches the shipped baseline, or fix the new-rule findings (mostly `useTemplate`,
format, and unused-import classes — all FIXABLE). Do not widen an in-flight slice to
absorb it.
