import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

/**
 * Per-slice tests for the epic progress helper (02-slice-dag-state R2).
 *
 * The feature E2E covers the claim-verify-repin flow inside the composed scenario. These
 * cover the criteria the E2E does not: header inference, every refusal, the tolerance of
 * the standard progress helper over the epic fields, and hash correctness recomputed here.
 */
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const helper = join(root, "skills/pwk-executing-tasks/scripts/slice-progress.mjs");
const progress = join(root, "skills/pwk-executing-tasks/scripts/progress.mjs");
const temporary: string[] = [];

afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, { recursive: true, force: true });
});

const overviewText = `# Overview: demo

Goal: prove claiming.

## Parts (build order)
1. root-slice — the root
2. dep-slice — the dependent
`;

const designText = (
  extra = "## Feature acceptance\n\n- Given the epic, When the slice ships, Then it works.\n\n### Feature review: auto\n",
) => `# Design: dep-slice

## Requirements

### R1: first slice
Does one thing.

**Acceptance criteria**
- Given a state, When it runs, Then an outcome.

### R2: second slice
Does another thing.

**Acceptance criteria**
- Given a state, When it runs, Then another outcome.

### Checkpoints: none
### Review: skip

${extra}`;

function topic(design = designText(), overview = overviewText): string {
  const dir = mkdtempSync(join(tmpdir(), "pwk slice progress unit "));
  temporary.push(dir);
  writeFileSync(join(dir, "overview.md"), overview);
  writeFileSync(join(dir, "dep-slice-design.md"), design);
  return dir;
}

const run = (args: string[], cwd = root) =>
  spawnSync("node", [helper, ...args], { cwd, encoding: "utf8", timeout: 10000 });

const sha = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");

describe("slice-progress.mjs claim", () => {
  it("creates progress-<id>.md with the standard schema plus the epic header fields", () => {
    const dir = topic();
    const result = run(["claim", "--topic-dir", dir, "--id", "dep-slice"]);
    expect(result.status).toBe(0);
    const file = join(dir, "progress-dep-slice.md");
    const text = readFileSync(file, "utf8");
    expect(text).toContain("# Progress: dep-slice\n");
    expect(text).toContain(`Design: ${join(dir, "dep-slice-design.md")}`);
    expect(text).toContain("Branch: —");
    expect(text).toContain("Setup: n/a");
    expect(text).toMatch(/^Started: \S+$/m);
    expect(text).toMatch(/^Last updated: \S+$/m);
    expect(text).toContain("Feature phase: e2e-written");
    expect(text).toContain("Slice: dep-slice");
    expect(text).toContain(`Overview hash: ${sha(join(dir, "overview.md"))}`);
    expect(text).toMatch(/^\| 1 \| ⬜ \| first slice \| — \| — \|$/m);
    expect(text).toMatch(/^\| 2 \| ⬜ \| second slice \| — \| — \|$/m);
    expect(text).toMatch(/^\| 2 \| second slice \| {2}\| {2}\| {2}\|$/m);
    expect(text).toContain("## Deviation records");
    expect(text).toContain("## Code digest");
  });

  it("infers the trivial start phase and a pending setup from the design doc shape", () => {
    const dir = topic(designText("## Setup\n\nRun the migrations.\n"));
    const file = join(dir, "progress-dep-slice.md");
    expect(run(["claim", "--topic-dir", dir, "--id", "dep-slice"]).status).toBe(0);
    const claimed = readFileSync(file, "utf8");
    expect(claimed).toContain("Setup: pending");
    expect(claimed).toContain("Feature phase: implementing (0/2)");
  });

  it("writes the branch option and escapes pipes in requirement names", () => {
    const dir = topic(designText().replace("first slice", "first | slice"));
    expect(run(["claim", "--topic-dir", dir, "--id", "dep-slice", "--branch", "epic/dep"]).status).toBe(0);
    const claimed = readFileSync(join(dir, "progress-dep-slice.md"), "utf8");
    expect(claimed).toContain("Branch: epic/dep");
    expect(claimed).toMatch(/^\| 1 \| ⬜ \| first \\| slice \| — \| — \|$/m);
  });

  it("refuses an existing target, missing inputs, a non-roster id, and a heading-free design, writing nothing", () => {
    const dir = topic();
    expect(run(["claim", "--topic-dir", dir, "--id", "dep-slice"]).status).toBe(0);
    const file = join(dir, "progress-dep-slice.md");
    const before = readFileSync(file, "utf8");
    const again = run(["claim", "--topic-dir", dir, "--id", "dep-slice"]);
    expect(again.status).toBe(1);
    expect(again.stderr).toMatch(/already exists/);
    expect(readFileSync(file, "utf8")).toBe(before);

    const noOverview = topic();
    rmSync(join(noOverview, "overview.md"));
    const missingOverview = run(["claim", "--topic-dir", noOverview, "--id", "dep-slice"]);
    expect(missingOverview.status).toBe(1);
    expect(missingOverview.stderr).toMatch(/cannot read/);

    const noDesign = topic();
    rmSync(join(noDesign, "dep-slice-design.md"));
    expect(run(["claim", "--topic-dir", noDesign, "--id", "dep-slice"]).stderr).toMatch(/cannot read/);

    const stranger = run(["claim", "--topic-dir", topic(), "--id", "ghost-slice"]);
    expect(stranger.status).toBe(1);
    expect(stranger.stderr).toMatch(/not in the roster/);

    const bare = topic("# Design: no requirements here\n\nProse only.\n");
    const headingFree = run(["claim", "--topic-dir", bare, "--id", "dep-slice"]);
    expect(headingFree.status).toBe(1);
    expect(headingFree.stderr).toMatch(/no .*R/);
  });

  it("refuses a design or overview that is not valid UTF-8", () => {
    const dir = topic();
    writeFileSync(join(dir, "dep-slice-design.md"), Buffer.from([0xff, 0xfe, 0x00, 0x41]));
    const result = run(["claim", "--topic-dir", dir, "--id", "dep-slice"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(/not valid UTF-8/);
  });

  it("refuses symlinked inputs and an unwritable topic directory", () => {
    const real = topic();
    const linked = mkdtempSync(join(tmpdir(), "pwk slice progress link "));
    temporary.push(linked);
    writeFileSync(join(linked, "dep-slice-design.md"), designText());
    symlinkSync(join(real, "overview.md"), join(linked, "overview.md"));
    const refused = run(["claim", "--topic-dir", linked, "--id", "dep-slice"]);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toMatch(/symlink/);

    const locked = topic();
    chmodSync(locked, 0o500);
    const unwritable = run(["claim", "--topic-dir", locked, "--id", "dep-slice"]);
    chmodSync(locked, 0o700);
    expect(unwritable.status).toBe(1);
    expect(unwritable.stderr).toMatch(/cannot write/);
  });
});

describe("slice-progress.mjs verify-hash and update-hash", () => {
  it("verifies a matching overview silently and names both hashes on drift", () => {
    const dir = topic();
    run(["claim", "--topic-dir", dir, "--id", "dep-slice"]);
    const file = join(dir, "progress-dep-slice.md");
    const overview = join(dir, "overview.md");
    const stored = sha(overview);

    const match = run(["verify-hash", "--file", file, "--overview", overview]);
    expect(match.status).toBe(0);
    expect(match.stdout).toBe("");

    writeFileSync(overview, `${overviewText}\n`);
    const drifted = run(["verify-hash", "--file", file, "--overview", overview]);
    expect(drifted.status).toBe(1);
    expect(drifted.stdout).toContain(`stored: ${stored}`);
    expect(drifted.stdout).toContain(`current: ${sha(overview)}`);
  });

  it("re-pins the hash on update and stamps Last updated", () => {
    const dir = topic();
    run(["claim", "--topic-dir", dir, "--id", "dep-slice"]);
    const file = join(dir, "progress-dep-slice.md");
    const overview = join(dir, "overview.md");
    const claimed = readFileSync(file, "utf8");

    writeFileSync(overview, `${overviewText}\n`);
    expect(run(["update-hash", "--file", file, "--overview", overview]).status).toBe(0);
    const updated = readFileSync(file, "utf8");
    expect(updated).toContain(`Overview hash: ${sha(overview)}`);
    const stamp = (text: string) => /^Last updated: (.+)$/m.exec(text)?.[1];
    expect(stamp(updated)).not.toBe(stamp(claimed));
  });
});

describe("progress.mjs tolerance over the epic header fields", () => {
  it("drives phase, row, and summary updates while leaving the epic lines byte-identical", () => {
    const dir = topic();
    run(["claim", "--topic-dir", dir, "--id", "dep-slice"]);
    const file = join(dir, "progress-dep-slice.md");
    const before = readFileSync(file, "utf8");

    const steps = [
      ["set", "--phase", "implementing (1/2)"],
      ["set-row", "--requirement", "1", "--done", "✅", "--commit", "abc1234"],
      ["append-summary", "--requirement", "1", "--built", "Built it", "--evidence", "suite green"],
      ["set-setup", "--value", "n/a"],
    ];
    for (const [command, ...rest] of steps) {
      const result = spawnSync("node", [progress, command, "--file", file, ...rest], {
        encoding: "utf8",
        timeout: 10000,
      });
      expect(result.status).toBe(0);
    }
    const after = readFileSync(file, "utf8");
    expect(after).toContain("Feature phase: implementing (1/2)");
    expect(after).toMatch(/^\| 1 \| ✅ \| first slice \| — \| abc1234 \|$/m);
    expect(after).toMatch(/^\| 1 \| first slice \| Built it \| — \| suite green \|$/m);
    const epicLine = (text: string, prefix: string) => text.split("\n").find((l) => l.startsWith(prefix));
    for (const prefix of ["Slice:", "Overview hash:"]) {
      expect(epicLine(after, prefix)).toBe(epicLine(before, prefix));
    }
  });
});
