import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

/**
 * Per-slice tests for the worktree/git status resolver (02-slice-dag-state R3).
 *
 * The feature E2E covers the resolver inside the composed scenario with one extra
 * worktree. These cover the criteria the E2E does not: bare and detached entries,
 * a worktree without docs/plans, spaces in paths, and the non-git refusal.
 */
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const helper = join(root, "skills/pwk-status/scripts/worktree-status.mjs");
const temporary: string[] = [];

afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, { recursive: true, force: true });
});

const git = (args: string[], cwd: string) =>
  spawnSync("git", args, { cwd, encoding: "utf8", timeout: 30000 });
const run = (cwd: string) =>
  spawnSync("node", [helper], { cwd, encoding: "utf8", timeout: 30000 });

/** A parent directory holding a seeded repository (worktrees land beside it, never inside). */
function parent(): string {
  const home = mkdtempSync(join(tmpdir(), "pwk worktree status unit "));
  temporary.push(home);
  return home;
}

/** A seeded repository with one committed epic topic folder. */
function repo(home: string = parent()): string {
  const dir = join(home, "repo");
  mkdirSync(dir, { recursive: true });
  expect(git(["init", "-q", "-b", "main"], dir).status).toBe(0);
  git(["config", "user.email", "e2e@example.test"], dir);
  git(["config", "user.name", "e2e"], dir);
  expect(git(["commit", "-q", "--allow-empty", "-m", "seed"], dir).status).toBe(0);
  const topic = join(dir, "docs/plans/2026-11-21-demo");
  mkdirSync(topic, { recursive: true });
  writeFileSync(join(topic, "overview.md"), "# Overview: demo\n");
  writeFileSync(join(topic, "a-design.md"), "# Design: a\n");
  // The inverted epic progress name must be discovered for leaf a's phase.
  writeFileSync(join(topic, "progress-a.md"), "# Progress: a\n\nFeature phase: e2e-written\n");
  expect(git(["add", "-A"], dir).status).toBe(0);
  expect(git(["commit", "-q", "-m", "epic docs"], dir).status).toBe(0);
  return dir;
}

describe("worktree-status.mjs", () => {
  it("lists both worktrees with branch, dirty count, and the topic from the inverted progress name", () => {
    const home = parent();
    const dir = repo(home);
    const second = join(home, "wt2");
    expect(git(["worktree", "add", "-q", second, "-b", "wt2"], dir).status).toBe(0);
    writeFileSync(join(second, "noise.txt"), "dirty");

    const result = run(dir);
    expect(result.status).toBe(0);
    const state = JSON.parse(result.stdout);
    expect(state.worktrees).toHaveLength(2);
    const main = state.worktrees.find((w: { path: string }) => w.path === dir);
    const other = state.worktrees.find((w: { path: string }) => w.path === second);
    expect(main.branch).toBe("main");
    expect(main.dirtyCount).toBe(0);
    expect(main.topics).toEqual([
      { slug: "2026-11-21-demo", leaves: [{ leaf: "a", phase: "e2e-written" }] },
    ]);
    expect(other.branch).toBe("wt2");
    expect(other.dirtyCount).toBeGreaterThanOrEqual(1);
    expect(other.topics).toEqual(main.topics);
  });

  it("reports a detached worktree with a null branch and no topics when its tree lacks docs/plans", () => {
    const home = parent();
    const dir = repo(home);
    const seed = git(["rev-list", "--max-parents=0", "HEAD"], dir).stdout.trim();
    const detached = join(home, "past");
    expect(git(["worktree", "add", "-q", "--detach", detached, seed], dir).status).toBe(0);

    const state = JSON.parse(run(dir).stdout);
    const past = state.worktrees.find((w: { path: string }) => w.path === detached);
    expect(past.branch).toBeNull();
    expect(past.detached).toBe(true);
    expect(past.topics).toEqual([]);
  });

  it("reports paths containing spaces without shell interpolation", () => {
    const home = mkdtempSync(join(tmpdir(), "pwk wt with spaces "));
    temporary.push(home);
    const dir = join(home, "repo");
    mkdirSync(dir, { recursive: true });
    expect(git(["init", "-q", "-b", "main"], dir).status).toBe(0);
    git(["config", "user.email", "e2e@example.test"], dir);
    git(["config", "user.name", "e2e"], dir);
    expect(git(["commit", "-q", "--allow-empty", "-m", "seed"], dir).status).toBe(0);
    const second = join(home, "with space");
    expect(git(["worktree", "add", "-q", second, "-b", "spaced"], dir).status).toBe(0);
    writeFileSync(join(second, "noise.txt"), "dirty");

    const result = run(dir);
    expect(result.status).toBe(0);
    const paths = JSON.parse(result.stdout).worktrees.map((w: { path: string }) => w.path);
    expect(paths).toContain(second);
  });

  it("excludes completed topic folders and reports a bare entry without a status scan", () => {
    const dir = repo();
    const completed = join(dir, "docs/plans/completed");
    mkdirSync(completed, { recursive: true });
    const archived = join(completed, "2026-11-01-old");
    mkdirSync(archived, { recursive: true });
    writeFileSync(join(archived, "old-design.md"), "# Design: old\n");
    // dirtyCount > 0 proves completed/ is the only reason the archive is invisible.
    writeFileSync(join(dir, "uncommitted.txt"), "dirty");
    const state = JSON.parse(run(dir).stdout);
    const main = state.worktrees.find((w: { path: string }) => w.path === dir);
    expect(main.topics).toEqual([
      { slug: "2026-11-21-demo", leaves: [{ leaf: "a", phase: "e2e-written" }] },
    ]);
    expect(main.dirtyCount).toBeGreaterThanOrEqual(1);

    const bare = mkdtempSync(join(tmpdir(), "pwk wt bare "));
    temporary.push(bare);
    expect(git(["init", "-q", "--bare", bare], bare).status).toBe(0);
    const bareState = JSON.parse(run(bare).stdout);
    expect(bareState.worktrees).toHaveLength(1);
    expect(bareState.worktrees[0].bare).toBe(true);
    expect(bareState.worktrees[0].dirtyCount).toBe(0);
    expect(bareState.worktrees[0].topics).toEqual([]);
  });

  it("exits 1 with a named failure outside a git repository", () => {
    const nowhere = mkdtempSync(join(tmpdir(), "pwk wt not git "));
    temporary.push(nowhere);
    const result = run(nowhere);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/worktree-status\.mjs: git .* failed/);
  });
});
