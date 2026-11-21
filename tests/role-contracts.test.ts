import { describe, expect, it } from "vitest";
import { ROLE_NAMES, readRole } from "./helpers";

const roleNames = [...ROLE_NAMES];

describe("packet discipline", () => {
  const REVIEWERS = ["pwk-spec-reviewer", "pwk-tracing-reviewer", "pwk-smell-reviewer", "pwk-hazard-reviewer"];

  it("should include packet discipline and early-wrap disclosure in every conduct block", () => {
    for (const name of REVIEWERS) {
      const { body } = readRole(name);
      const block = body.slice(0, body.indexOf("## Your checklist"));
      expect(block, name).toMatch(/work from the packet/i);
      expect(block, name).toMatch(/targeted reads? of the files it lists/i);
      expect(block, name).toMatch(/verify a specific suspected finding[\s\S]*?cite what sent you there/i);
      expect(block, name).toMatch(/do not re-derive scope|no re-running git log/i);
      expect(block, name).toMatch(/what was not covered/i);
    }
  });
});

describe("shared conduct block", () => {
  const REVIEWERS = ["pwk-spec-reviewer", "pwk-tracing-reviewer", "pwk-smell-reviewer", "pwk-hazard-reviewer"];
  const HEADING = "## Your checklist";
  const DISCIPLINE_START = "## Authority boundary";
  const PER_ROLE_INPUTS = "## Working from";

  it("should open all four reviewer bodies with a byte-identical conduct block", () => {
    const blocks = REVIEWERS.map((name) => {
      const { body } = readRole(name);
      const end = body.indexOf(HEADING);
      expect(end, name).toBeGreaterThan(0);
      return body.slice(0, end + HEADING.length);
    });
    expect(blocks[0]).toBe(blocks[1]);
    expect(blocks[0]).toBe(blocks[2]);
    expect(blocks[0]).toBe(blocks[3]);
  });

  it("should share the discipline portion across every reviewer, with per-role inputs after it", () => {
    // The discipline portion (authority boundary + reporting contract) is one shared
    // block; each role's input section (packet vs design doc) is sanctioned to differ.
    const disciplines = [...REVIEWERS, "pwk-design-reviewer"].map((name) => {
      const { body } = readRole(name);
      const start = body.indexOf(DISCIPLINE_START);
      const end = body.indexOf(PER_ROLE_INPUTS);
      expect(start, name).toBeGreaterThan(-1);
      expect(end, name).toBeGreaterThan(start);
      return body.slice(start, end);
    });
    for (const block of disciplines.slice(1)) {
      expect(block).toBe(disciplines[0]);
    }
  });

  it("should place each role checklist after the conduct block", () => {
    for (const name of [...REVIEWERS, "pwk-design-reviewer"]) {
      const { body } = readRole(name);
      const tail = body.slice(body.indexOf(HEADING) + HEADING.length);
      expect(tail.trim().length, name).toBeGreaterThan(40);
      expect(body.indexOf(HEADING), name).toBeGreaterThan(body.indexOf("## Reporting contract"));
    }
  });
});

describe("spec-reviewer coverage table", () => {
  it("should mandate a per-requirement coverage table in the spec-reviewer checklist", () => {
    const { body } = readRole("pwk-spec-reviewer");
    const checklist = body.slice(body.indexOf("## Your checklist"));
    expect(checklist).toMatch(/\| R# \| Verdict \| Evidence \|/);
    expect(checklist).toMatch(/covered \| gap \| scope-creep/);
    expect(checklist).toMatch(/keyed by the design doc's `### R<n>:` headings/);
    expect(checklist).toMatch(/## Acceptance criteria/);
    expect(checklist).not.toMatch(/## Requirement N/);
    expect(checklist).toMatch(/No findings/);
    // The coverage mandate is role-specific: the other three checklists stay untouched.
    for (const name of ["pwk-tracing-reviewer", "pwk-smell-reviewer", "pwk-hazard-reviewer"]) {
      const other = readRole(name).body.slice(readRole(name).body.indexOf("## Your checklist"));
      expect(other, name).not.toMatch(/\| R# \| Verdict \| Evidence \|/);
    }
  });
});

describe("role resource hints", () => {
  it("should ship max_turns 40 on judgment roles", () => {
    for (const name of ["pwk-spec-reviewer", "pwk-tracing-reviewer", "pwk-design-reviewer"]) {
      const { frontmatter } = readRole(name);
      expect(frontmatter, name).toMatch(/^max_turns: 40$/m);
      expect(frontmatter, name).not.toMatch(/^model: \S/m);
      expect(frontmatter, name).not.toMatch(/^thinking:/m);
    }
  });

  it("should ship fast-tier hints on checklist roles", () => {
    for (const name of ["pwk-smell-reviewer", "pwk-hazard-reviewer"]) {
      const { frontmatter } = readRole(name);
      // The smell reviewer carries the thermo-nuclear standard and gets the higher
      // thinking budget; the hazard checklist stays on the fast tier.
      const thinking = name === "pwk-smell-reviewer" ? "medium" : "low";
      expect(frontmatter, name).toMatch(new RegExp(`^thinking: ${thinking}$`, "m"));
      expect(frontmatter, name).toMatch(/^max_turns: 20$/m);
      expect(frontmatter, name).toMatch(/^# model: /m);
      expect(frontmatter, name).not.toMatch(/^model: \S/m);
    }
  });

  it("should not hardcode a model name in shipped roles", () => {
    for (const name of roleNames) {
      const { frontmatter } = readRole(name);
      expect(frontmatter, name).not.toMatch(/^model: \S/m);
    }
  });
});

describe("provider-neutral role contracts", () => {
  it("defines stable identities and read-only reporter boundaries", () => {
    for (const name of roleNames) {
      const { frontmatter, body } = readRole(name);
      expect(frontmatter).toMatch(new RegExp(`^name: ${name}$`, "m"));
      expect(frontmatter).toMatch(/^description: .+$/m);
      expect(frontmatter).toMatch(/^tools: read, grep, find, ls, bash$/m);
      expect(body).toMatch(/read-only/i);
      expect(body).toMatch(/report/i);
      expect(body).not.toMatch(/\b(?:write|edit) files/i);
    }
  });

  it("defines the recon report contract without provider-specific instructions", () => {
    const { body } = readRole("pwk-recon-scout");
    const sections = ["Relevant files", "Existing patterns", "Call sites", "Test layout", "Gotchas"];
    let previous = -1;

    for (const section of sections) {
      const index = body.indexOf(`### ${section}`);
      expect(index).toBeGreaterThan(previous);
      previous = index;
    }

    expect(body).toMatch(/file:line/i);
    expect(body).toMatch(/observations only/i);
    expect(body).toMatch(/no design recommendations/i);
    expect(body).not.toMatch(/\b(?:subagent|Agent|Task|SubagentWorkflow)\s*\(/);
  });

  it("defines evidence and explicit no-findings behavior for every review role", () => {
    for (const name of roleNames.slice(1)) {
      const { body } = readRole(name);
      expect(body).toMatch(/acceptance criteri|changed code|changed files|each changed file/i);
      expect(body).toMatch(/evidence|file:line|code and the test/i);
      expect(body).toMatch(/severity|disposition|\[safe\]|findings only/i);
      expect(body).toMatch(/no findings|none found|no issues/i);
      expect(body).not.toMatch(/\b(?:subagent|Agent|Task|SubagentWorkflow)\s*\(/);
    }
  });
});

describe("repo rules digest enforcement", () => {
  const checklist = (name: string) => {
    const { body } = readRole(name);
    return body.slice(body.indexOf("## Your checklist"));
  };

  it("instructs the design reviewer to audit the design against repository contracts", () => {
    const list = checklist("pwk-design-reviewer");
    expect(list).toMatch(/repository contracts/i);
    expect(list).toMatch(/AGENTS\.md/);
    expect(list).toMatch(/docs\/lessons\.md/);
    expect(list).toMatch(/violation.*gap|violation.*finding/i);
  });

  it("instructs the spec reviewer to verify adherence to the packet's repo rules digest", () => {
    const list = checklist("pwk-spec-reviewer");
    expect(list).toMatch(/Repo Rules Digest/);
    expect(list).toMatch(/repo rules and invariant contracts/i);
  });

  it("instructs the hazard reviewer to check persistence, migration, and external contract violations", () => {
    const list = checklist("pwk-hazard-reviewer");
    expect(list).toMatch(/Repo Rules Digest/);
    expect(list).toMatch(/persistence, migration, or external contracts/i);
  });
});
