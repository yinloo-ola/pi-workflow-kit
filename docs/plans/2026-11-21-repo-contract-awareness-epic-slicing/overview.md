# Overview: repo-contract-awareness-epic-slicing

Goal: Enable repo-contract awareness in subagent reviews and provide opt-in epic-branch multi-PR DAG execution with worktree conflict isolation.

## Parts (build order)
1. 01-repo-rules-digest — Extract bounded AGENTS.md contracts + docs/lessons.md into review packets/roles, and add the contract carve-out to pwk-brainstorming and validator.
2. 02-slice-dag-state — Dependency-free pwk-slices DAG parser/validator, isolated progress-<id>.md helper with SHA-256 overview_hash, and worktree/git status resolver for pwk-status.
3. 03-epic-execution-finalize — Epic slice claiming, depends_on gating, verify_mode verification routes, contract-drift hard stops, post-QA targeted review, and split finalization.

## Slice graph

| id | depends_on | verify_mode |
|----|------------|-------------|
| 01-repo-rules-digest | — | suite |
| 02-slice-dag-state | 01-repo-rules-digest | suite |
| 03-epic-execution-finalize | 02-slice-dag-state | suite |
