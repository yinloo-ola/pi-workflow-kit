import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

/**
 * Feature acceptance for 03-epic-execution-finalize: the epic loop's gating composition,
 * the shipped skill contracts, and this slice's own dogfood through the loop it ships.
 *
 * Scenario one pins the done-set recipe composed with slices.mjs (the helpers come from
 * slice 02, so it holds immediately — it pins the contract the loop routes on). Scenario
 * two is the new surface: the skill texts that prescribe the loop. Scenario three pins
 * the dogfood's pre-landing state and skips once the topic folder is disposed.
 */
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const executing = join(root, "skills/pwk-executing-tasks");
const slices = join(executing, "scripts/slices.mjs");
const sliceProgress = join(executing, "scripts/slice-progress.mjs");
const epicReference = join(executing, "references/epic.md");
const topicFolder = join(root, "docs/plans/2026-11-21-repo-contract-awareness-epic-slicing");
const sliceId = "03-epic-execution-finalize";
const topicBranch = "2026-11-21-repo-contract-awareness-epic-slicing";
const sliceBranch = `${topicBranch}-${sliceId}`;
const temporary: string[] = [];

const run = (script: string, args: string[], cwd = root) =>
  spawnSync("node", [script, ...args], { cwd, encoding: "utf8", timeout: 30000 });
const read = (rel: string) => readFileSync(join(root, rel), "utf8");
const branch = () => spawnSync("git", ["branch", "--show-current"], { cwd: root, encoding: "utf8" }).stdout.trim();

afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, { recursive: true, force: true });
});

const overviewText = `# Overview: fixture-epic

Goal: prove epic gating.

## Parts (build order)
1. one-slice — the first
2. two-slice — the second
3. three-slice — the third

## Slice graph

| id | depends_on | verify_mode |
|----|------------|-------------|
| one-slice | — | suite |
| two-slice | one-slice | e2e |
| three-slice | two-slice | suite |
`;

function epicFixture(): string {
  const dir = mkdtempSync(join(tmpdir(), "pwk epic flow e2e "));
  temporary.push(dir);
  writeFileSync(join(dir, "overview.md"), overviewText);
  return dir;
}

/** The done-set recipe the epic loop prescribes: progress-<id>.md phase lines, header-only. */
function doneIds(topicDir: string): string[] {
  return readdirSync(topicDir)
    .filter((name) => /^progress-.+\.md$/.test(name))
    .filter((name) => {
      const line = readFileSync(join(topicDir, name), "utf8")
        .split("\n")
        .find((candidate) => candidate.startsWith("Feature phase:"));
      return line?.trim() === "Feature phase: done";
    })
    .map((name) => name.replace(/^progress-/, "").replace(/\.md$/, ""));
}

/** The loop's claimable composition: the helper's ready set minus ids already claimed. */
function claimable(topicDir: string): string[] {
  const report = JSON.parse(
    run(slices, [join(topicDir, "overview.md"), "--json", "--done", doneIds(topicDir).join(",")]).stdout,
  );
  return report.ready.filter((id: string) => !existsSync(join(topicDir, `progress-${id}.md`)));
}

const markDone = (topicDir: string, id: string) =>
  writeFileSync(join(topicDir, `progress-${id}.md`), `# Progress: ${id}\n\nFeature phase: done\n`);

describe("epic execution and split finalization (feature E2E)", () => {
  it("gates claiming on the done set: a blocked dependency yields no ready slice", () => {
    const dir = epicFixture();
    markDone(dir, "one-slice");
    writeFileSync(join(dir, "progress-two-slice.md"), "# Progress: two-slice\n\nFeature phase: implementing (1/2)\n");

    // one-slice done, two-slice claimed-but-in-flight: two is not re-claimable and three is
    // gated on two — nothing is claimable.
    expect(claimable(dir)).toEqual([]);

    markDone(dir, "two-slice");
    expect(claimable(dir)).toEqual(["three-slice"]);
  });

  it("prescribes the loop across the shipped skills", () => {
    expect(existsSync(epicReference)).toBe(true);
    const skill = read("skills/pwk-executing-tasks/SKILL.md");
    expect(skill).toContain("references/epic.md");
    expect(skill).toContain("## Slice graph");

    const epic = read("skills/pwk-executing-tasks/references/epic.md");
    expect(epic).toMatch(/verify_mode/);
    for (const mode of ["suite", "e2e", "none"]) {
      expect(epic).toContain(mode);
    }
    expect(epic).toMatch(/verify-hash[\s\S]*claim/);
    expect(epic).toMatch(/verify-hash[\s\S]*landing/);
    expect(epic).toMatch(/landing[\s\S]*merge/);

    const finalizing = read("skills/pwk-finalizing/SKILL.md");
    expect(finalizing).toMatch(/progress-<id>.*\.md/);
    expect(finalizing).toContain("## Slice graph");

    const umbrella = read("skills/pwk-brainstorming/references/umbrella.md");
    expect(umbrella).toMatch(/multi-PR/);
    expect(umbrella).toContain("## Slice graph");

    const status = read("skills/pwk-status/SKILL.md");
    expect(status).toContain("progress-<leaf>.md");

    for (const guide of ["docs/workflow-phases.md", "docs/developer-usage-guide.md"]) {
      const text = read(guide);
      expect(text).toMatch(/epic/i);
      expect(text).toContain("## Slice graph");
    }
  });

  it.skipIf(!existsSync(join(topicFolder, "overview.md")))(
    "dogfoods the loop: claimed, hash-pinned, on the slice branch or landed into the epic branch (skips once the topic folder is disposed)",
    () => {
      const progress = join(topicFolder, `progress-${sliceId}.md`);
      expect(existsSync(progress)).toBe(true);
      const text = readFileSync(progress, "utf8");
      expect(text).toContain(`Slice: ${sliceId}`);
      const verified = run(sliceProgress, [
        "verify-hash",
        "--file",
        progress,
        "--overview",
        join(topicFolder, "overview.md"),
      ]);
      expect(verified.status).toBe(0);
      // During execution the session sits on the slice branch; after landing it sits on
      // the epic branch with the slice's commits as ancestors.
      const current = branch();
      expect([sliceBranch, topicBranch]).toContain(current);
      if (current === topicBranch) {
        const commits = [
          ...text.matchAll(/^\| \d+ \| ✅ \|[^|]+\| — \| ([0-9a-f]{7,40}(?:\s+[0-9a-f]{7,40})*) \|$/gm),
        ].flatMap((match) => match[1].split(/\s+/));
        expect(commits.length).toBeGreaterThan(0);
        for (const sha of commits) {
          expect(
            spawnSync("git", ["merge-base", "--is-ancestor", sha, "HEAD"], { cwd: root, encoding: "utf8" }).status,
            `${sha} must be an ancestor after landing`,
          ).toBe(0);
        }
      }
    },
  );
});
