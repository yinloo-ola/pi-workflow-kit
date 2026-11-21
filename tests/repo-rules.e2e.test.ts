import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const packetHelper = join(root, "skills/pwk-executing-tasks/scripts/build-review-packet.mjs");
const validator = join(root, "skills/pwk-brainstorming/scripts/validate-design.mjs");
const temporary: string[] = [];

const designText = `# Design: demo

## At a glance
A demo design for the repo rules E2E.

## Requirements

### R1: alpha

**Acceptance criteria**
- Given alpha, when it runs, then done.

### Checkpoints: none
### Review: skip

## Feature acceptance

- Given all, when run, then complete.

### Feature review: auto
`;

/** A design whose "what" includes persistence DDL and an external error contract (R4). */
const contractDesignText = `# Design: Orders table

## At a glance
Store orders behind a strictly additive schema.

## Requirements

### R1: Create orders table
The migration creates the table.

**Acceptance criteria**
- Given the database, When migrations run, Then the orders table exists.

### Checkpoints: none
### Review: skip

### Persistence contract

\`\`\`sql
CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL
);
\`\`\`

### API error contract

| Code | When | Payload |
|---|---|---|
| \`409\` | duplicate order | \`{"error":"duplicate_order"}\` |

## Feature acceptance

- Given the API, When a duplicate order is posted, Then a 409 with the error payload returns.

### Feature review: auto
`;

function git(project: string, ...args: string[]) {
  const result = spawnSync("git", ["-C", project, ...args], { encoding: "utf8" });
  if (result.status !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

function fixture() {
  const outside = mkdtempSync(join(tmpdir(), "pwk repo rules "));
  temporary.push(outside);
  const project = join(outside, "project with spaces");
  mkdirSync(project);
  git(project, "init", "-q");
  git(project, "config", "user.email", "test@example.invalid");
  git(project, "config", "user.name", "Repo rules test");
  git(project, "config", "commit.gpgsign", "false");
  git(project, "commit", "--allow-empty", "-qm", "seed");

  writeFileSync(
    join(project, "AGENTS.md"),
    `# AGENTS.md

## Contracts

<!-- pwk:contracts:start -->
- All SQL migrations must be strictly additive.
- Every query must select columns explicitly.
<!-- pwk:contracts:end -->
`,
  );
  mkdirSync(join(project, "docs"), { recursive: true });
  writeFileSync(
    join(project, "docs/lessons.md"),
    `# Lessons Learned

- Never drop a column without a two-step migration.
- Prefer explicit column selection over SELECT *.
`,
  );
  git(project, "add", "--", "AGENTS.md", "docs/lessons.md");
  git(project, "commit", "-qm", "repo rules");
  const commit = git(project, "rev-parse", "HEAD");

  const topic = join(project, "docs/plans/2026-11-21-demo topic");
  mkdirSync(topic, { recursive: true });
  const design = join(topic, "demo-design.md");
  const progress = join(topic, "demo-progress.md");
  const packet = join(topic, "demo-review-packet.md");
  writeFileSync(design, designText);
  writeFileSync(
    progress,
    `# Progress: demo

Design: ${relative(project, design)}
Branch: test
Feature phase: reviewing

## Requirements
| # | Done | Requirement | Per-req ceremony | Commit |
|---|------|-------------|-----------------|--------|
| 1 | ✅ | alpha | — | ${commit} |

## Execution summary
| R# | Requirement | How it was built | Deviated? | Evidence |
|----|-------------|------------------|-----------|----------|
| 1 | alpha | | | |

## Code digest

### Summary
### Flow
- **Spine** — \`a -> [R1] b -> c\`
- **Branches**
- **Side effects** — reads: \`x\` · writes: \`y\`
### Gotchas
- none beyond review findings
### Key files
- \`src\` — what shifted
`,
  );
  function run() {
    return spawnSync(
      "node",
      [packetHelper, "--project", project, "--design", design, "--progress", progress, "--scope", "feature"],
      { cwd: outside, encoding: "utf8", timeout: 20000 },
    );
  }
  return { project, topic, design, progress, packet, run };
}

afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, { recursive: true, force: true });
});

describe("repo rules feature acceptance (E2E)", () => {
  it("embeds the bounded Repo Rules Digest before the diff and validates contract-bearing designs", () => {
    const f = fixture();
    const result = f.run();
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(0);

    const packet = readFileSync(f.packet, "utf8");
    const digest = packet.indexOf("## Repo Rules Digest");
    const diff = packet.indexOf("## Diff");
    expect(digest, "packet carries a Repo Rules Digest section").toBeGreaterThan(0);
    expect(digest, "the digest precedes the diff").toBeLessThan(diff);
    expect(
      packet.slice(digest, diff).match(/^## /gm),
      "the digest immediately precedes the diff",
    ).toHaveLength(1);
    expect(packet).toContain("- Never drop a column without a two-step migration.");
    expect(packet).toContain("- All SQL migrations must be strictly additive.");
    expect(packet, "small digest is not truncated").not.toContain("[Truncated:");

    const contractDesign = join(f.topic, "contract-design.md");
    writeFileSync(contractDesign, contractDesignText);
    const check = spawnSync("node", [validator, contractDesign], { encoding: "utf8", timeout: 10000 });
    expect(check.error).toBeUndefined();
    expect(check.status, check.stderr).toBe(0);
    expect(check.stdout).toMatch(/structural checks passed/);
  });
});
