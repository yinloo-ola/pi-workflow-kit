import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ROLE_NAMES, createCommandContext, createExtensionHarness } from "./helpers";
import { applyFastModelHint } from "../extensions/workflow-guard";

/**
 * Feature acceptance for the fresh-context design review + resolve loop.
 *
 * The deliverable is one role contract, one reference protocol, a brainstorm step,
 * guard wiring, and docs that state the new roster — so the observable interface is:
 * the sixth role file and its self-contained contract, the spawn ladder + resolve
 * protocol text, the brainstorm flow's step 8, setup installing six roles, and
 * skill-lint staying green on the grown corpus. `npm run check` is the outer gate
 * (this file runs inside it); these scenarios are the primary enforced spec.
 *
 * This test proves that: (1) the kit ships `pwk-design-reviewer` as a judgment-tier
 * sixth role and the lint gates hold on the grown surface; (2) bare `/pwk-setup`
 * installs it unhinted beside the other five; (3) the brainstorm flow carries a
 * step 8 whose reference owns the spawn-or-skip ladder (enumerate first, provider,
 * any generic spawn, record-unavailable — never inline) and the resolve loop with
 * its three dispositions; (4) the reviewer contract is self-contained — six checks,
 * numbered findings with a three-value severity enum, reporting without editing.
 */
const repoRoot = dirname(dirname(fileURLToPath(import.meta.url)));

const read = (rel: string) => readFileSync(join(repoRoot, rel), "utf8");

const REVIEWER = "agents/pwk-design-reviewer.md";
const REFERENCE = "skills/pwk-brainstorming/references/design-review.md";
const BRAINSTORM = "skills/pwk-brainstorming/SKILL.md";

describe("design review (feature E2E)", () => {
  it("ships the sixth role at judgment tier with the lint gates holding", () => {
    expect(ROLE_NAMES, "six canonical roles").toContain("pwk-design-reviewer");
    expect(ROLE_NAMES).toHaveLength(6);

    const canonical = read(REVIEWER);
    // Not fast-tier: no placeholder to swap, so a hint without insertIfAbsent is a no-op.
    expect(applyFastModelHint(canonical, "m2")).toBe(canonical);

    const lint = spawnSync("node", [join(repoRoot, "tests", "skill-lint.mjs")], { encoding: "utf8" });
    expect(`${lint.stdout}${lint.stderr}`, "skill-lint must be green on the grown corpus").toContain(
      "all checks passed",
    );
    expect(lint.status).toBe(0);
  });

  it("installs the sixth role unhinted on a bare /pwk-setup", async () => {
    const harness = createExtensionHarness();
    await harness.handlers.get("session_start")?.({}, {});
    const projectRoot = mkdtempSync(join(tmpdir(), "pwk-e2e-design-review-"));

    await harness.commands.get("pwk-setup")?.handler("", createCommandContext(projectRoot));

    const agentsRoot = join(projectRoot, ".agents", "agents");
    expect(readdirSync(agentsRoot).sort()).toEqual(ROLE_NAMES.map((name) => `${name}.md`).sort());
    const installed = readFileSync(join(agentsRoot, "pwk-design-reviewer.md"), "utf8");
    expect(installed).toMatch(/^max_turns: 40$/m);
    expect(installed).not.toMatch(/^model: \S/m);
    expect(installed).not.toMatch(/^# model: /m);
  });

  it("carries the brainstorm step 8 with the ladder and the resolve loop", () => {
    const skill = read(BRAINSTORM);
    const writeStep = skill.indexOf("Write the design doc");
    const reviewStep = skill.indexOf("8. **Design review**");
    expect(writeStep, "write/validate comes before the review step").toBeGreaterThan(-1);
    expect(reviewStep, "a numbered step 8 exists").toBeGreaterThan(writeStep);

    const step8 = skill.slice(reviewStep);
    expect(step8).toContain("references/design-review.md");
    expect(step8).toMatch(/enumerate/i);
    expect(step8).toMatch(/never[\s\S]{0,120}inline|inline review is never/i);
    expect(step8).toMatch(/human approves|approval gate/i);

    const trivial = skill.slice(0, skill.indexOf("## Scope and granularity"));
    expect(trivial).toContain("Skip steps 3–6");
    expect(trivial).toMatch(/design review/i);
    expect(trivial).toMatch(/one turn/i);

    const ref = read(REFERENCE);
    const at = (needle: string) => ref.indexOf(needle);
    expect(at("Enumerate"), "ladder opens with enumeration").toBeGreaterThan(-1);
    expect(at(".agents/agents/pwk-design-reviewer.md"), "installed framing source").toBeGreaterThan(at("Enumerate"));
    expect(at("packaged `agents/pwk-design-reviewer.md`"), "packaged framing fallback").toBeGreaterThan(
      at(".agents/agents/pwk-design-reviewer.md"),
    );
    expect(at("Design review: unavailable"), "record-unavailable rung comes last").toBeGreaterThan(
      at("agents/pwk-design-reviewer.md"),
    );
    expect(ref).toMatch(/inline review is never a rung/i);
    expect(ref).toMatch(/retry once/i);
    expect(ref).toMatch(/empty|truncated/i);
    expect(ref).toMatch(/re-run the validator/i);
    expect(ref).toMatch(/numbered-question format|numbered question format/i);
    expect(ref).toMatch(/\(rejected: …\)/);
    expect(ref).toMatch(/only the human converts/i);
    expect(ref).toMatch(/inline` or `parallel/);
    expect(ref).toMatch(/One round/i);
    expect(ref).toMatch(/re-review only when the human asks/i);
    expect(ref).toMatch(/leaf/i);
  });

  it("keeps the reviewer contract self-contained with six checks and a three-value severity enum", () => {
    const { frontmatter, body } = (() => {
      const content = read(REVIEWER);
      const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!match) throw new Error("design reviewer has invalid frontmatter");
      return { frontmatter: match[1], body: match[2] };
    })();

    expect(frontmatter).toMatch(/^name: pwk-design-reviewer$/m);
    expect(frontmatter).toMatch(/^tools: read, grep, find, ls, bash$/m);
    expect(frontmatter).toMatch(/^systemPromptMode: replace$/m);
    expect(frontmatter).toMatch(/^max_turns: 40$/m);
    expect(frontmatter).not.toMatch(/^thinking:/m);

    for (const check of [
      "Probe-ability",
      "Unstated assumptions",
      "Internal consistency",
      "Code-grounding",
      "Slicing",
    ]) {
      expect(body, `check: ${check}`).toContain(check);
    }
    expect(body).toMatch(/edge\/error|edge and error/i);

    expect(body).toMatch(/severity \| location/);
    expect(body).toMatch(/blocker \| gap \| note/);
    expect(body).toMatch(/No findings/);
    expect(body).toMatch(/do not modify files/i);
    expect(body).toMatch(/design-doc path/);
    expect(body).toMatch(/repo root/);
    // Self-sufficiency: the role never requires skill files to do its job.
    expect(body).not.toContain("SKILL.md");
  });
});
