#!/usr/bin/env node
/**
 * Claim and hash-pin one epic slice's progress file (02-slice-dag-state).
 *
 * The file reuses the standard progress schema (so progress.mjs drives rows and phases)
 * plus two epic header lines: `Slice:` and `Overview hash:` — the SHA-256 of the topic
 * overview's raw bytes at claim time. The inverted progress-<id>.md name deliberately
 * escapes the *-progress.md leaf discovery glob.
 *
 * Usage:
 *   node slice-progress.mjs claim --topic-dir <dir> --id <slug> [--branch <value>]
 *   node slice-progress.mjs verify-hash --file <progress-<id>.md> --overview <overview.md>
 *   node slice-progress.mjs update-hash --file <progress-<id>.md> --overview <overview.md>
 */
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { parseSlices } from "./slices.mjs";

const fail = (message) => {
  console.error(`slice-progress.mjs: ${message}`);
  process.exit(1);
};

/** Raw bytes; the overview hash is over bytes, not decoded text. */
const readBytes = (path, what) => {
  try {
    return readFileSync(path);
  } catch (error) {
    fail(`cannot read ${what} ${path}: ${error.message}`);
  }
};

/** Strict UTF-8: a decoding refusal beats building state from damaged text. */
const readText = (path, what) => {
  const bytes = readBytes(path, what);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    fail(`${what} ${path} is not valid UTF-8`);
  }
};

const refuseSymlink = (path, what) => {
  try {
    if (lstatSync(path).isSymbolicLink()) fail(`${what} ${path} is a symlink`);
  } catch {
    // A missing path is reported by the read that follows.
  }
};

/** Iterate lines outside fenced code blocks; fence tracking mirrors the kit's validators. */
function outsideFences(text, visit) {
  let fence = null;
  for (const line of text.split("\n")) {
    const open = /^(```|~~~)/.exec(line.trim());
    if (open) {
      if (!fence) fence = open[1];
      else if (line.trim().startsWith(fence)) fence = null;
      continue;
    }
    if (!fence) visit(line);
  }
}

/** `### R<n>: <name>` headings of a design doc, fences excluded. */
function requirementHeadings(text) {
  const headings = [];
  outsideFences(text, (line) => {
    const match = /^### R(\d+): (.+?)\s*$/.exec(line);
    if (match) headings.push({ n: Number(match[1]), name: match[2] });
  });
  return headings;
}

const hasHeading = (text, prefix) => {
  let found = false;
  outsideFences(text, (line) => {
    if (line.startsWith(prefix)) found = true;
  });
  return found;
};

const escapeCell = (text) => text.replace(/\|/g, "\\|");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function claim(topicDir, id, branch) {
  const overviewPath = join(topicDir, "overview.md");
  const designPath = join(topicDir, `${id}-design.md`);
  const target = join(topicDir, `progress-${id}.md`);
  for (const [path, what] of [
    [topicDir, "topic directory"],
    [overviewPath, "overview"],
    [designPath, "design"],
    [target, "target"],
  ]) {
    refuseSymlink(path, what);
  }
  if (existsSync(target)) fail(`target ${target} already exists`);

  const overviewBytes = readBytes(overviewPath, "overview");
  const roster = parseSlices(readText(overviewPath, "overview")).roster;
  if (!roster.some((item) => item.slug === id)) {
    fail(`id "${id}" is not in the roster of ${overviewPath}`);
  }
  const design = readText(designPath, "design");
  const headings = requirementHeadings(design);
  if (headings.length === 0) fail(`${designPath}: no ### R<n>: requirement headings`);

  const phase = hasHeading(design, "## Feature acceptance")
    ? "e2e-written"
    : `implementing (0/${headings.length})`;
  const setup = hasHeading(design, "## Setup") ? "pending" : "n/a";
  const now = new Date().toISOString();
  const rows = headings.map(
    (heading) => `| ${heading.n} | ⬜ | ${escapeCell(heading.name)} | — | — |`,
  );
  const summary = headings.map((heading) => `| ${heading.n} | ${escapeCell(heading.name)} |  |  |  |`);
  const body = `# Progress: ${id}

Design: ${designPath}

Branch: ${branch ?? "—"}

Setup: ${setup}

Started: ${now}

Last updated: ${now}

Feature phase: ${phase}

Slice: ${id}

Overview hash: ${sha256(overviewBytes)}

## Requirements
| # | Done | Requirement | Per-req ceremony | Commit |
|---|------|-------------|-----------------|--------|
${rows.join("\n")}

## Execution summary
| R# | Requirement | How it was built | Deviated? | Evidence |
|----|-------------|------------------|-----------|----------|
${summary.join("\n")}

## Deviation records

<!-- One short paragraph per design-decision reversal -->

## Code digest

### Summary
### Flow
### Gotchas
### Key files
`;
  const temporary = `${target}.tmp`;
  try {
    writeFileSync(temporary, body);
    renameSync(temporary, target);
  } catch (error) {
    fail(`cannot write ${target}: ${error.message}`);
  }
}

const hashLine = (text) => text.split("\n").find((line) => line.startsWith("Overview hash:"));

function verifyHash(file, overview) {
  const text = readText(file, "progress file");
  const line = hashLine(text);
  if (!line) fail(`${file}: no Overview hash line`);
  const stored = line.slice("Overview hash:".length).trim();
  const current = sha256(readBytes(overview, "overview"));
  if (stored !== current) {
    console.log(`stored: ${stored}`);
    console.log(`current: ${current}`);
    process.exit(1);
  }
}

function updateHash(file, overview) {
  const text = readText(file, "progress file");
  const lines = text.split("\n");
  const hashIndex = lines.findIndex((line) => line.startsWith("Overview hash:"));
  if (hashIndex === -1) fail(`${file}: no Overview hash line`);
  const stampIndex = lines.findIndex((line) => line.startsWith("Last updated:"));
  if (stampIndex === -1) fail(`${file}: no Last updated line`);
  lines[hashIndex] = `Overview hash: ${sha256(readBytes(overview, "overview"))}`;
  lines[stampIndex] = `Last updated: ${new Date().toISOString()}`;
  const temporary = `${file}.tmp`;
  try {
    writeFileSync(temporary, lines.join("\n"));
    renameSync(temporary, file);
  } catch (error) {
    fail(`cannot write ${file}: ${error.message}`);
  }
}

const { values, positionals } = (() => {
  try {
    return parseArgs({
      args: process.argv.slice(2),
      allowPositionals: true,
      options: {
        "topic-dir": { type: "string" },
        id: { type: "string" },
        branch: { type: "string" },
        file: { type: "string" },
        overview: { type: "string" },
      },
    });
  } catch (error) {
    fail(error.message);
  }
})();

const command = positionals[0];
if (command === "claim") {
  if (!values["topic-dir"] || !values.id) {
    fail("usage: slice-progress.mjs claim --topic-dir <dir> --id <slug> [--branch <value>]");
  }
  claim(values["topic-dir"], values.id, values.branch);
} else if (command === "verify-hash") {
  if (!values.file || !values.overview) {
    fail("usage: slice-progress.mjs verify-hash --file <f> --overview <o>");
  }
  verifyHash(values.file, values.overview);
} else if (command === "update-hash") {
  if (!values.file || !values.overview) {
    fail("usage: slice-progress.mjs update-hash --file <f> --overview <o>");
  }
  updateHash(values.file, values.overview);
} else {
  fail('unknown command — expected claim, verify-hash, or update-hash');
}
