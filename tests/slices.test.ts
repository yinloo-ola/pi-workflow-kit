import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { parseSlices, validateGraph } from "../skills/pwk-executing-tasks/scripts/slices.mjs";

/**
 * Per-slice tests for the slice graph parser and validator (02-slice-dag-state R1).
 *
 * The feature E2E covers the composed flow over a git fixture. These cover the criteria
 * the E2E does not: every named error class, normalization, and the CLI surface.
 */
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const helper = join(root, "skills/pwk-executing-tasks/scripts/slices.mjs");
const temporary: string[] = [];

afterEach(() => {
  for (const path of temporary.splice(0)) rmSync(path, { recursive: true, force: true });
});

const overview = (graph: string, roster = "1. root-slice — the root\n2. dep-slice — the dependent") => `# Overview: demo

Goal: prove parsing.

## Parts (build order)
${roster}

${graph}`;

const graph = (rows: string) => `## Slice graph

| id | depends_on | verify_mode |
|----|------------|-------------|
${rows}`;

const run = (args: string[]) => spawnSync("node", [helper, ...args], { encoding: "utf8", timeout: 10000 });

function fileFor(text: string): string {
  const dir = mkdtempSync(join(tmpdir(), "pwk slices unit "));
  temporary.push(dir);
  const path = join(dir, "overview.md");
  writeFileSync(path, text);
  return path;
}

describe("parseSlices", () => {
  it("parses roster items and graph rows, normalizing empty cells", () => {
    const text = overview(graph("| root-slice | — | — |\n| dep-slice | root-slice | e2e |\n"));
    const parsed = parseSlices(text);
    expect(parsed.errors).toEqual([]);
    expect(parsed.roster).toEqual([
      expect.objectContaining({ n: 1, slug: "root-slice", scope: "the root", line: expect.any(Number) }),
      expect.objectContaining({ n: 2, slug: "dep-slice", scope: "the dependent", line: expect.any(Number) }),
    ]);
    expect(parsed.graph).toEqual([
      { id: "root-slice", dependsOn: [], verifyMode: "suite", line: expect.any(Number) },
      { id: "dep-slice", dependsOn: ["root-slice"], verifyMode: "e2e", line: expect.any(Number) },
    ]);
  });

  it("splits multi-dependency cells on commas", () => {
    const parsed = parseSlices(
      overview(graph("| dep-slice | root-slice, other | suite |\n| root-slice | | suite |\n| other | — | suite |\n")),
    );
    expect(parsed.graph.find((row) => row.id === "dep-slice")?.dependsOn).toEqual(["root-slice", "other"]);
  });

  it("treats an overview without a graph section as a plain umbrella", () => {
    const parsed = parseSlices(overview("## Notes\n\nNone."));
    expect(parsed.errors).toEqual([]);
    expect(parsed.graph).toEqual([]);
  });

  it("rejects a wrong cell count, a duplicate graph section, and a headerless graph section with line numbers", () => {
    const twoCells = parseSlices(overview(graph("| root-slice | suite |\n")));
    expect(twoCells.errors).toEqual([expect.objectContaining({ message: expect.stringMatching(/expected 3/) })]);

    const duplicated = parseSlices(
      overview(graph("| root-slice | — | suite |\n").concat(graph("| dep-slice | — | suite |\n"))),
    );
    expect(duplicated.errors).toEqual([
      expect.objectContaining({ message: expect.stringMatching(/duplicate .*Slice graph/) }),
    ]);

    const headerless = parseSlices(overview("## Slice graph\n\nprose only"));
    expect(headerless.errors).toEqual([expect.objectContaining({ message: expect.stringMatching(/no table header/) })]);
  });
});

describe("validateGraph", () => {
  it("returns no errors for a consistent graph", () => {
    const parsed = parseSlices(overview(graph("| root-slice | — | suite |\n| dep-slice | root-slice | suite |\n")));
    expect(validateGraph(parsed.roster, parsed.graph)).toEqual([]);
  });

  it("names unknown dependencies, self-dependencies, duplicate ids, and empty ids", () => {
    const parsed = parseSlices(
      overview(
        graph(
          "| root-slice | ghost | suite |\n| dep-slice | dep-slice | suite |\n| dep-slice | — | suite |\n| | — | suite |\n",
        ),
        "1. root-slice — r\n2. dep-slice — d\n3. x — x",
      ),
    );
    const messages = validateGraph(parsed.roster, parsed.graph).map((e) => e.message);
    expect(messages).toContainEqual(expect.stringMatching(/unknown depends_on "ghost"/));
    expect(messages).toContainEqual(expect.stringMatching(/self-dependency "dep-slice"/));
    expect(messages).toContainEqual(expect.stringMatching(/duplicate id "dep-slice"/));
    expect(messages).toContainEqual(expect.stringMatching(/empty id/));
  });

  it("names the ids on a dependency cycle", () => {
    const parsed = parseSlices(overview(graph("| a | b | suite |\n| b | c | suite |\n| c | a | suite |\n")));
    const messages = validateGraph(parsed.roster, parsed.graph).map((e) => e.message);
    expect(messages).toContainEqual(expect.stringMatching(/cycle: .*(a.*b.*c.*a|b.*c.*a.*b|c.*a.*b.*c)/));
  });

  it("flags graph ids missing from the roster and roster slugs missing from the graph", () => {
    const parsed = parseSlices(overview(graph("| root-slice | — | suite |\n| extra | — | suite |\n")));
    const messages = validateGraph(parsed.roster, parsed.graph).map((e) => e.message);
    expect(messages).toContainEqual(expect.stringMatching(/"extra" is not in the roster/));
    expect(messages).toContainEqual(expect.stringMatching(/"dep-slice" has no graph row/));
  });

  it("flags a roster order where an id precedes its own dependency", () => {
    const parsed = parseSlices(
      overview(
        graph("| dep-slice | root-slice | suite |\n| root-slice | — | suite |\n"),
        "1. dep-slice — d\n2. root-slice — r",
      ),
    );
    const messages = validateGraph(parsed.roster, parsed.graph).map((e) => e.message);
    expect(messages).toContainEqual(expect.stringMatching(/"dep-slice" precedes its dependency "root-slice"/));
  });

  it("rejects a verify_mode outside the vocabulary at parse time", () => {
    const parsed = parseSlices(overview(graph("| root-slice | — | fast |\n")));
    expect(parsed.errors).toEqual([
      expect.objectContaining({ message: expect.stringMatching(/verify_mode "fast" is not one of suite, e2e, none/) }),
    ]);
  });
});

describe("slices.mjs CLI", () => {
  it("exits 0 silently on a valid overview and reports the roster order as JSON", () => {
    const path = fileFor(overview(graph("| root-slice | — | — |\n| dep-slice | root-slice | e2e |\n")));
    const quiet = run([path]);
    expect(quiet.status).toBe(0);
    expect(quiet.stdout).toBe("");

    const report = JSON.parse(run([path, "--json"]).stdout);
    expect(report).toEqual({
      ok: true,
      errors: [],
      order: ["root-slice", "dep-slice"],
      ready: ["root-slice"],
      slices: [
        { id: "root-slice", dependsOn: [], verifyMode: "suite" },
        { id: "dep-slice", dependsOn: ["root-slice"], verifyMode: "e2e" },
      ],
    });
  });

  it("restricts the ready set to ids whose dependencies are all done", () => {
    const path = fileFor(
      overview(graph("| a | — | suite |\n| b | a | suite |\n| c | a, b | suite |\n"), "1. a — x\n2. b — y\n3. c — z"),
    );
    const report = JSON.parse(run([path, "--json", "--done", "a"]).stdout);
    expect(report.ready).toEqual(["b"]);
  });

  it("exits 1 with line-referenced stderr on an invalid overview and JSON errors with --json", () => {
    const path = fileFor(overview(graph("| root-slice | ghost | suite |\n")));
    const human = run([path]);
    expect(human.status).toBe(1);
    expect(human.stderr).toMatch(/unknown depends_on "ghost"/);
    expect(human.stderr).toMatch(/:\d+:/);

    const machine = run([path, "--json"]);
    expect(machine.status).toBe(1);
    expect(JSON.parse(machine.stdout).ok).toBe(false);
  });

  it("refuses a missing or unreadable overview", () => {
    const missing = run([join(tmpdir(), "pwk-no-such-overview.md")]);
    expect(missing.status).toBe(1);
    expect(missing.stderr).toMatch(/cannot read/);
  });
});
