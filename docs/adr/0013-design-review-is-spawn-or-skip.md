# ADR 0013: Design review is spawn-or-skip, never inline

Date: 2026-11-01
Status: accepted

## Context

The kit's execute-time reviews fall back to inline when no delegation capability exists, because one agent genuinely can review a diff. Brainstorm's design review (step 8) faces the same question and answers it differently: the reviewer's entire value is context the author lacks. An inline pass re-runs the assumption gate the author already swept and reports the result as fresh review. The divergence invites a well-meaning fix — nothing else in the kit or the provider contract explained why this one review must not have the standard fallback. Practice settled it before policy did: the dogfood review that shaped this feature ran on a generic read-only subagent and caught a blocker a self-review would never have flagged.

## Decision

The design review never runs inline. Its ladder is: a compatible provider with the installed role → any generic subagent capability, framing the spawn with the role file (installed copy, else the packaged one) plus the design-doc path → record `Design review: unavailable (<enumeration result>)` as a trailing line in the design doc and proceed to human approval. Absence is established by enumeration, and a failed, empty, or truncated report is a failed spawn (retry once, then the next rung).

## Why

**Fresh context cannot be faked inline.** The assumption gate is the author checking its own draft; a second pass by the same context adds polish, not blindness. The execute-time inline fallback exists because a diff review is checkable by one agent — that reasoning does not transfer to reviewing the criteria every later check keys on.

**Skip is honest; inline is theater.** Recording the unavailability keeps the human approval gate as the compensating control, with the gap visible on the record instead of laundered through a pseudo-review.

**Generic spawn counts as delegation.** Requiring a polished provider makes "unavailable" the common case; any subagent mechanism with the role file as framing keeps the review reachable on every harness.
