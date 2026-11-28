# ADR 0014: Epic slice state lives in the overview and is hash-pinned per slice

Date: 2026-11-21
Status: accepted

## Context

Opt-in epic-branch multi-PR execution (the umbrella's slice 03) needs three pieces of state: a machine-readable slice DAG (ids, `depends_on` edges, verify modes), one progress file per slice, and a way to detect that the contract changed mid-execution. The topic overview already owns the lint-pinned roster — membership and build order — so a second manifest file was the obvious alternative. The umbrella reference also forbids skills from mutating the overview before finalizing disposes it.

## Decision

The slice DAG is a `## Slice graph` markdown table inside the topic's `overview.md` (`| id | depends_on | verify_mode |`), validated against the roster: the id sets must be equal, and the roster order must be a topological order of the graph. An overview without the section is a plain umbrella. Each slice claims a `progress-<id>.md` whose `Overview hash:` header pins the SHA-256 of the overview's raw bytes at claim time; any later byte drift fails `verify-hash` naming both the stored and current hash, and `update-hash` is the sanctioned re-baseline after an approved contract change.

## Why

**One contract file, so the pin covers everything.** Hashing the overview pins roster and graph together; a separate manifest can change while every stored hash still matches, and the pin silently protects less than it appears to.

**The existing readers survive untouched.** The roster heading and item shape stay byte-compatible, so pwk-status's roll-up, the lint pins, and finalizing's disposal read the same overview they always did.

**Markdown tables are the kit's parsing discipline.** The graph parses with the unescaped-pipe split every other helper already uses; the inverted `progress-<id>.md` name deliberately escapes the `*-progress.md` leaf-discovery glob, and the standard progress helper still drives rows and phases over the file.

## Rejected alternatives

- **A separate `pwk-slices.md` manifest.** Two files name the same slices; membership can drift between them, and the per-slice hash pins only one of the two.
- **Replace the roster with the graph for epics.** Breaks the lint-pinned roster contract and both consumers that read it.
- **YAML frontmatter for edges.** A second parsing discipline and a mini-parser for no consumer benefit.

## Consequences

- The overview stays status-free — the graph is structure, not status; part-completion still comes from each leaf's own progress file.
- Any mid-epic overview edit invalidates every claimed slice's hash: fixing it is `update-hash` per slice, by design (slice 03 turns the mismatch into a hard stop).
- The graph format's permanent documentation home arrives with slice 03's epic-flow skills; until then the validator and tests are the contract.
- Mutating an overview mid-flight remains forbidden except the sanctioned self-host: this topic's own overview gained its graph as the format's live fixture (human-approved at design time, recorded in the slice-02 deviation records).
