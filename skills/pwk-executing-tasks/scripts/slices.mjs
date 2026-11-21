#!/usr/bin/env node
/**
 * Parse and validate a topic overview's slice graph (02-slice-dag-state).
 *
 * The overview stays the single contract: the roster owns membership and build order,
 * the optional `## Slice graph` table owns dependency edges and verify modes. An
 * overview without a graph section is a plain umbrella — valid, empty graph.
 *
 * Usage:
 *   node slices.mjs <overview.md>              # human errors on stderr, silent success
 *   node slices.mjs <overview.md> --json       # machine report: slices, order, ready
 *   node slices.mjs <overview.md> --json --done id1,id2
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

export const VERIFY_MODES = ["suite", "e2e", "none"];

const ROSTER_HEADING = "## Parts (build order)";
const GRAPH_HEADING = "## Slice graph";
const GRAPH_HEADER = "| id | depends_on | verify_mode |";
const ROSTER_ITEM = /^(\d+)\. (\S+) — (.+)$/;

/** Split a markdown table row on unescaped pipes, dropping the edge pipes. */
const cells = (line) =>
  line
    .split(/(?<!\\)\|/)
    .slice(1, -1)
    .map((cell) => cell.trim());

/**
 * Parse an overview into roster items and graph rows.
 *
 * Returns { roster: [{ n, slug, scope, line }], graph: [{ id, dependsOn, verifyMode, line }],
 * errors: [{ line, message }] } — parse errors only; semantic validation is validateGraph.
 */
export function parseSlices(text) {
  const lines = text.split("\n");
  const roster = [];
  const graph = [];
  const errors = [];

  // Roster: items live under `## Parts (build order)` until the next level-2 heading.
  let inRoster = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line === ROSTER_HEADING) {
      inRoster = true;
    } else if (inRoster && line.startsWith("## ")) {
      inRoster = false;
    } else if (inRoster) {
      const match = ROSTER_ITEM.exec(line);
      if (match) roster.push({ n: Number(match[1]), slug: match[2], scope: match[3], line: i + 1 });
    }
  }

  // Graph: at most one `## Slice graph` section, holding one fixed-header table.
  let heading = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i] === GRAPH_HEADING) {
      if (heading !== -1) {
        errors.push({ line: i + 1, message: `duplicate "${GRAPH_HEADING}" section` });
      } else if (heading === -1) {
        heading = i;
      }
    }
  }
  if (heading !== -1) {
    const end = lines.findIndex((line, i) => i > heading && line.startsWith("## "));
    const stop = end === -1 ? lines.length : end;
    const header = lines.findIndex((line, i) => i > heading && i < stop && line.trim() === GRAPH_HEADER);
    if (header === -1 || header >= stop) {
      errors.push({ line: heading + 1, message: `graph section has no table header "${GRAPH_HEADER}"` });
    } else {
      for (let i = header + 1; i < stop; i += 1) {
        const line = lines[i];
        if (!line.startsWith("|")) continue;
        if (i === header + 1 && /^\|[-\s|:]+\|$/.test(line.trim())) continue; // separator row
        const row = cells(line);
        if (row.length !== 3) {
          errors.push({ line: i + 1, message: `row has ${row.length} cells, expected 3` });
          continue;
        }
        const [id, dependsOnCell, verifyCell] = row;
        const dependsOn =
          dependsOnCell === "" || dependsOnCell === "—"
            ? []
            : dependsOnCell
                .split(",")
                .map((id2) => id2.trim())
                .filter(Boolean);
        const verifyMode = verifyCell === "" || verifyCell === "—" ? "suite" : verifyCell;
        if (!VERIFY_MODES.includes(verifyMode)) {
          errors.push({
            line: i + 1,
            message: `verify_mode "${verifyCell}" is not one of ${VERIFY_MODES.join(", ")}`,
          });
        }
        graph.push({ id, dependsOn, verifyMode, line: i + 1 });
      }
    }
  }

  return { roster, graph, errors };
}

/**
 * Semantic validation over a parsed overview. Returns [{ line, message }]; empty is valid.
 * Line references the offending graph row (or roster item) where one exists.
 */
export function validateGraph(roster, graph) {
  const errors = [];
  const byId = new Map();
  for (const row of graph) {
    if (row.id === "") {
      errors.push({ line: row.line, message: "empty id" });
      continue;
    }
    if (byId.has(row.id)) {
      errors.push({ line: row.line, message: `duplicate id "${row.id}" (also line ${byId.get(row.id).line})` });
    } else {
      byId.set(row.id, row);
    }
  }

  for (const row of graph) {
    if (row.id === "" || byId.get(row.id) !== row) continue;
    for (const dep of row.dependsOn) {
      if (dep === row.id) {
        errors.push({ line: row.line, message: `self-dependency "${row.id}"` });
      } else if (!byId.has(dep)) {
        errors.push({ line: row.line, message: `unknown depends_on "${dep}"` });
      }
    }
  }

  // Cycles: depth-first with a gray stack; each back edge reports its full path.
  const state = new Map();
  const stack = [];
  const visit = (id) => {
    state.set(id, 1);
    stack.push(id);
    for (const dep of byId.get(id)?.dependsOn ?? []) {
      if (!byId.has(dep) || dep === id) continue;
      if (state.get(dep) === 1) {
        const path = stack.slice(stack.indexOf(dep));
        errors.push({
          line: byId.get(id).line,
          message: `cycle: ${[...path, dep].join(" -> ")}`,
        });
      } else if (!state.has(dep)) {
        visit(dep);
      }
    }
    stack.pop();
    state.set(id, 2);
  };
  for (const id of byId.keys()) {
    if (!state.has(id)) visit(id);
  }

  // Roster membership: every graph id is a roster slug, every roster slug has a row.
  const slugs = new Map(roster.map((item) => [item.slug, item]));
  for (const row of byId.values()) {
    if (!slugs.has(row.id)) {
      errors.push({ line: row.line, message: `graph id "${row.id}" is not in the roster` });
    }
  }
  if (graph.length > 0) {
    for (const item of roster) {
      if (!byId.has(item.slug)) {
        errors.push({ line: item.line, message: `roster slug "${item.slug}" has no graph row` });
      }
    }
  }

  // Roster order is a topological order: an id never precedes one of its dependencies.
  const position = new Map(roster.map((item, index) => [item.slug, index]));
  for (const row of byId.values()) {
    const at = position.get(row.id);
    if (at === undefined) continue;
    for (const dep of row.dependsOn) {
      const depAt = position.get(dep);
      if (depAt !== undefined && depAt > at) {
        errors.push({
          line: row.line,
          message: `roster order: "${row.id}" precedes its dependency "${dep}"`,
        });
      }
    }
  }

  return errors;
}

function fail(message) {
  console.error(`slices.mjs: ${message}`);
  process.exit(1);
}

const isMain = (() => {
  try {
    return import.meta.url === pathToFileURL(process.argv[1]).href;
  } catch {
    return false;
  }
})();

if (isMain) main();

function main() {
  const { values, positionals } = (() => {
    try {
      return parseArgs({
        args: process.argv.slice(2),
        allowPositionals: true,
        options: {
          json: { type: "boolean" },
          done: { type: "string" },
        },
      });
    } catch (error) {
      fail(error.message);
    }
  })();

  if (positionals.length !== 1) {
    fail("usage: slices.mjs <overview.md> [--json] [--done id1,id2]");
  }
  const path = positionals[0];
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch (error) {
    fail(`cannot read ${path}: ${error.message}`);
  }

  const parsed = parseSlices(text);
  const errors = [...parsed.errors, ...validateGraph(parsed.roster, parsed.graph)];
  if (errors.length > 0) {
    if (values.json) {
      console.log(JSON.stringify({ ok: false, errors }));
    } else {
      for (const error of errors) {
        console.error(`slices.mjs: ${path}:${error.line}: ${error.message}`);
      }
    }
    process.exit(1);
  }

  if (!values.json) process.exit(0);

  const done = new Set(
    (values.done ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
  );
  console.log(
    JSON.stringify({
      ok: true,
      errors: [],
      slices: parsed.graph.map(({ id, dependsOn, verifyMode }) => ({ id, dependsOn, verifyMode })),
      order: parsed.roster.map((item) => item.slug),
      ready: parsed.graph
        .filter((row) => !done.has(row.id) && row.dependsOn.every((dep) => done.has(dep)))
        .map((row) => row.id),
    }),
  );
}
