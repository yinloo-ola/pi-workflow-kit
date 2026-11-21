import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

/**
 * Feature acceptance for 02-slice-dag-state: the composed state layer slice 03 gates on.
 *
 * Scenario one mirrors the design's end-to-end Given/When/Then over a temporary git
 * repository: validate the epic overview, gate on the ready set, claim a slice progress
 * file pinned by hash, catch the drift, re-pin, and resolve the state across worktrees.
 * Scenario two validates this repository's own overview once the self-hosted slice graph
 * lands (R4) — and skips, with the reason in the test name, after the topic is disposed.
 */
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const executing = join(root, "skills/pwk-executing-tasks");
const slices = join(executing, "scripts/slices.mjs");
const sliceProgress = join(executing, "scripts/slice-progress.mjs");
const resolver = join(root, "skills/pwk-status/scripts/worktree-status.mjs");
const repoOverview = join(root, "docs/plans/2026-11-21-repo-contract-awareness-epic-slicing/overview.md");
const temporary: string[] = [];

const run = (script: string, args: string[], cwd: string) =>
  spawnSync("node", [script, ...args], { cwd, encoding: "utf8", timeout: 30000 });
const git = (args: string[], cwd: string) => spawnSync("git", args, { cwd, encoding: "utf8", timeout: 30000 });

function fixture(): string {
  const dir = mkdtempSync(join(tmpdir(), "pwk slice dag e2e "));
  temporary.push(dir);
  const done = git(["init", "-q"], dir);
  expect(done.status).toBe(0);
  git(["config", "user.email", "e2e@example.test"], dir);
  git(["config", "user.name", "e2e"], dir);
  // History depth: every later parent-of/HEAD~ walk needs a commit before the range.
  expect(git(["commit", "-q", "--allow-empty", "-m", "seed"], dir).status).toBe(0);
  return dir;
}

const overview = `# Overview: demo-epic

Goal: prove the slice DAG state layer.

## Parts (build order)
1. root-slice — the root slice
2. dep-slice — the dependent slice

## Slice graph

| id | depends_on | verify_mode |
|----|------------|-------------|
| root-slice | — | suite |
| dep-slice | root-slice | e2e |
`;

const depDesign = `# Design: dep-slice

## Requirements

### R1: dependent behavior
Does the dependent thing.

**Acceptance criteria**
- Given a state, When the slice runs, Then an outcome.

### Checkpoints: none
### Review: skip

## Feature acceptance

- Given the epic, When the slice ships, Then it works.

### Feature review: auto
`;

afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, { recursive: true, force: true });
});

describe("slice DAG state (feature E2E)", () => {
  it("composes validate, ready gating, hash-pinned claim, drift catch, and worktree resolution", () => {
    const dir = fixture();
    const topic = join(dir, "docs/plans/2026-11-21-demo-epic");
    mkdirSync(topic, { recursive: true });
    writeFileSync(join(topic, "overview.md"), overview);
    writeFileSync(join(topic, "dep-slice-design.md"), depDesign);
    expect(git(["add", "-A"], dir).status).toBe(0);
    expect(git(["commit", "-q", "-m", "epic docs"], dir).status).toBe(0);

    // Validation passes silently.
    const valid = run(slices, [join(topic, "overview.md")], dir);
    expect(valid.status).toBe(0);
    expect(valid.stdout.trim()).toBe("");

    // Gating: with the root done, exactly the dependent slice is ready.
    const gate = run(slices, [join(topic, "overview.md"), "--json", "--done", "root-slice"], dir);
    expect(gate.status).toBe(0);
    const report = JSON.parse(gate.stdout);
    expect(report.ok).toBe(true);
    expect(report.ready).toEqual(["dep-slice"]);
    expect(report.slices.find((s: { id: string }) => s.id === "dep-slice").verifyMode).toBe("e2e");

    // Claim pins the overview contract by SHA-256.
    const claim = run(sliceProgress, ["claim", "--topic-dir", topic, "--id", "dep-slice"], dir);
    expect(claim.status).toBe(0);
    const progressPath = join(topic, "progress-dep-slice.md");
    const claimed = readFileSync(progressPath, "utf8");
    expect(claimed).toContain("Slice: dep-slice");
    expect(claimed).toContain("Feature phase: e2e-written");
    expect(claimed).toMatch(/^\| 1 \| ⬜ \| dependent behavior \| — \| — \|$/m);
    const expected = createHash("sha256")
      .update(readFileSync(join(topic, "overview.md")))
      .digest("hex");
    expect(claimed).toContain(`Overview hash: ${expected}`);

    // Any overview byte drift fails verification naming both hashes.
    writeFileSync(join(topic, "overview.md"), `${overview}\n`);
    const drifted = run(
      sliceProgress,
      ["verify-hash", "--file", progressPath, "--overview", join(topic, "overview.md")],
      dir,
    );
    expect(drifted.status).toBe(1);
    expect(drifted.stdout).toContain(expected);
    const current = createHash("sha256")
      .update(readFileSync(join(topic, "overview.md")))
      .digest("hex");
    expect(drifted.stdout).toContain(current);
    expect(current).not.toBe(expected);

    // The sanctioned re-baseline.
    const repin = run(
      sliceProgress,
      ["update-hash", "--file", progressPath, "--overview", join(topic, "overview.md")],
      dir,
    );
    expect(repin.status).toBe(0);
    expect(readFileSync(progressPath, "utf8")).toContain(`Overview hash: ${current}`);

    // A second worktree, dirtied, resolves alongside the main tree with the topic in flight.
    const second = join(dirname(dir), "wt2");
    temporary.push(second);
    expect(git(["worktree", "add", "-q", second, "-b", "wt2"], dir).status).toBe(0);
    writeFileSync(join(second, "noise.txt"), "dirty");
    const resolved = run(resolver, [], dir);
    expect(resolved.status).toBe(0);
    const state = JSON.parse(resolved.stdout);
    const paths = state.worktrees.map((w: { path: string }) => w.path);
    expect(paths).toContain(dir);
    expect(paths).toContain(second);
    const main = state.worktrees.find((w: { path: string }) => w.path === dir);
    const other = state.worktrees.find((w: { path: string }) => w.path === second);
    expect(main.topics).toEqual([
      { slug: "2026-11-21-demo-epic", leaves: [{ leaf: "dep-slice", phase: "e2e-written" }] },
    ]);
    expect(other.dirtyCount).toBeGreaterThanOrEqual(1);
    // Main carries exactly the drift this scenario created: the tampered overview plus
    // the claimed (uncommitted) progress file — the resolver sees both.
    expect(main.dirtyCount).toBe(2);
    expect(other.branch).toBe("wt2");
  });

  it.skipIf(!existsSync(repoOverview))(
    "accepts this repository's own overview after the self-hosted graph lands (skips once the topic folder is disposed — the pinned artifact is ephemeral)",
    () => {
      const result = run(slices, [repoOverview], root);
      expect(result.status).toBe(0);
      const report = JSON.parse(run(slices, [repoOverview, "--json"], root).stdout);
      expect(report.ok).toBe(true);
      expect(report.slices.map((s: { id: string }) => s.id)).toEqual([
        "01-repo-rules-digest",
        "02-slice-dag-state",
        "03-epic-execution-finalize",
      ]);
      for (const slice of report.slices) {
        expect(slice.verifyMode).toBe("suite");
      }
      expect(report.slices[2].dependsOn).toEqual(["02-slice-dag-state"]);
      expect(report.ready).toEqual(["01-repo-rules-digest"]);
    },
  );
});
