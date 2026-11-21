import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { extractRepoRules } from "../skills/pwk-executing-tasks/scripts/repo-rules.mjs";

/**
 * Per-slice tests for the repo rules extraction helper (repo-rules-digest R1).
 *
 * The feature E2E covers the digest inside a generated packet. These cover the criteria
 * the E2E does not: heading fallback, precedence, malformed markers, caps, and refusals.
 */
const NOTICE = "\n[Truncated: Repo rules digest exceeded cap]";
const temporary: string[] = [];

function project(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), "pwk repo rules unit "));
  temporary.push(dir);
  for (const [name, content] of Object.entries(files)) {
    const path = join(dir, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  return dir;
}

afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, { recursive: true, force: true });
});

describe("lessons extraction", () => {
  it("extracts every bullet line verbatim, skipping prose, headings, and comments", () => {
    const digest = extractRepoRules(
      project({
        "docs/lessons.md":
          "# Lessons Learned\n\n<!-- agent note\nspanning lines -->\n\n- **Bold rule.** Detail.\n- Plain rule.\n\nProse stays out.\n- Later bullet.\r\n- CRLF bullet.\r\n",
      }),
    );
    expect(digest).toBe(
      "### Lessons Learned\n\n- **Bold rule.** Detail.\n- Plain rule.\n- Later bullet.\n- CRLF bullet.",
    );
  });
});

describe("AGENTS.md contract extraction", () => {
  it("takes the content between pwk:contracts markers, stripping comments", () => {
    const digest = extractRepoRules(
      project({
        "AGENTS.md":
          "# AGENTS.md\n\n## Contracts\n\n<!-- pwk:contracts:start -->\n- Strictly additive migrations.\n<!-- interior note -->\n- Explicit column selection.\n<!-- pwk:contracts:end -->\n\nUnrelated prose.\n",
      }),
    );
    expect(digest).toBe(
      "### Repository Contracts\n\n- Strictly additive migrations.\n\n- Explicit column selection.",
    );
  });

  it("falls back to Contracts, Invariants, and Engineering Rules headings up to the next same-or-higher heading", () => {
    const digest = extractRepoRules(
      project({
        "AGENTS.md":
          "# AGENTS.md\n\n## Contracts\n\n- Rule one.\n\n### Migration detail\n\nDeeper heading content stays.\n\n## Other\n\n- Not a contract.\n\n## Invariants\n\n- Invariant rule.\n\n## Engineering Rules\n\n- Engineering rule.\n",
      }),
    );
    expect(digest).toBe(
      "### Repository Contracts\n\n- Rule one.\n\n### Migration detail\n\nDeeper heading content stays.\n\n- Invariant rule.\n\n- Engineering rule.",
    );
  });

  it("ignores a malformed marker pair and lets the heading scan govern the body", () => {
    const digest = extractRepoRules(
      project({
        "AGENTS.md": "## Contracts\n\n- Heading rule.\n\n<!-- pwk:contracts:start -->\n- Orphan marker content.\n",
      }),
    );
    expect(digest).toBe("### Repository Contracts\n\n- Heading rule.\n\n- Orphan marker content.");
  });

  it("prefers valid markers over matching headings when both exist", () => {
    const digest = extractRepoRules(
      project({
        "AGENTS.md":
          "<!-- pwk:contracts:start -->\n- Marker rule.\n<!-- pwk:contracts:end -->\n\n## Contracts\n\n- Heading rule.\n",
      }),
    );
    expect(digest).toBe("### Repository Contracts\n\n- Marker rule.");
  });
});

describe("graceful fallback and refusals", () => {
  it("returns an empty string when neither source exists or nothing matches", () => {
    expect(extractRepoRules(project({}))).toBe("");
    expect(extractRepoRules(project({ "docs/lessons.md": "# Lessons Learned\n\nProse only.\n" }))).toBe("");
    expect(extractRepoRules(project({ "AGENTS.md": "# AGENTS.md\n\n## Other\n\n- No contract heading.\n" }))).toBe("");
  });

  it("refuses invalid UTF-8 input instead of digesting damaged bytes", () => {
    const dir = mkdtempSync(join(tmpdir(), "pwk repo rules unit "));
    temporary.push(dir);
    mkdirSync(join(dir, "docs"), { recursive: true });
    writeFileSync(join(dir, "docs/lessons.md"), Buffer.from([0x2d, 0x20, 0xff, 0xfe, 0x0a]));
    expect(() => extractRepoRules(dir)).toThrow();
  });
});

describe("digest bounds", () => {
  it("truncates content past 120 lines and ends with the notice", () => {
    const bullets = Array.from({ length: 121 }, (_, i) => `- Lesson number ${i + 1}.`).join("\n");
    const digest = extractRepoRules(project({ "docs/lessons.md": `# Lessons Learned\n\n${bullets}\n` }));
    expect(digest.endsWith(NOTICE)).toBe(true);
    const content = digest.slice(0, -NOTICE.length);
    expect(content.split("\n")).toHaveLength(120);
    expect(content).toContain("- Lesson number 118.");
    expect(content).not.toContain("- Lesson number 119.");
  });

  it("leaves a digest inside both caps untouched", () => {
    const bullets = Array.from({ length: 118 }, (_, i) => `- Lesson number ${i + 1}.`).join("\n");
    const digest = extractRepoRules(project({ "docs/lessons.md": `# Lessons Learned\n\n${bullets}\n` }));
    expect(digest.endsWith(NOTICE)).toBe(false);
    expect(digest.split("\n")).toHaveLength(120);
  });

  it("keeps the whole output within 4096 bytes, notice included", () => {
    const bullet = `- ${"x".repeat(5000)}`;
    const digest = extractRepoRules(project({ "docs/lessons.md": `# Lessons Learned\n\n${bullet}\n` }));
    expect(Buffer.byteLength(digest, "utf8")).toBeLessThanOrEqual(4096);
    expect(digest.endsWith(NOTICE)).toBe(true);
    expect(digest.match(/x/g)?.length ?? 0).toBeLessThan(4100);
  });

  it("never wraps the slice when a pathological cap sits below the notice size", () => {
    const digest = extractRepoRules(
      project({ "docs/lessons.md": "# Lessons Learned\n\n- A sufficiently long lesson rule body to exceed the tiny cap.\n" }),
      { maxBytes: 50 },
    );
    expect(Buffer.byteLength(digest, "utf8")).toBeLessThanOrEqual(50);
    expect(digest.endsWith(NOTICE)).toBe(true);
  });
});
