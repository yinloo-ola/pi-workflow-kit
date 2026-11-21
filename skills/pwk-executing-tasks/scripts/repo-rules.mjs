/**
 * Bounded repo-rules digest extraction for review packets.
 *
 * Reads docs/lessons.md (active bullet rules) and AGENTS.md (contract blocks) from a
 * project root and renders a markdown digest capped in lines and bytes. Node builtins
 * only, importable by build-review-packet.mjs and the test suite.
 *
 * Extraction contract:
 * - Lessons: every line matching `^ {0,3}- ` outside HTML comments, verbatim.
 * - AGENTS.md contracts: content between `<!-- pwk:contracts:start/end -->` marker pairs
 *   (valid pairs win; a malformed pair is ignored and the heading scan decides). Without
 *   a valid pair, the text under a `## Contracts`, `## Invariants`, or `## Engineering
 *   Rules` heading up to the next same-or-higher heading is taken, all matches combined.
 * - HTML comments never reach the digest; blank runs collapse to one line.
 * - A missing file omits its section; invalid UTF-8 refuses (a damaged source must not
 *   become evidence) while a clean empty extraction returns "".
 * - Caps: content is cut at 120 lines; the notice rides inside the 4096-byte ceiling.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

export const TRUNCATION_NOTICE = "\n[Truncated: Repo rules digest exceeded cap]";
const DEFAULT_MAX_LINES = 120;
const DEFAULT_MAX_BYTES = 4096;
const BULLET = /^ {0,3}- /;
const CONTRACT_HEADINGS = new Set(["Contracts", "Invariants", "Engineering Rules"]);
const MARKER_START = "<!-- pwk:contracts:start -->";
const MARKER_END = "<!-- pwk:contracts:end -->";
const HEADING = /^ {0,3}(#{1,6})\s+(.+?)\s*#*\s*$/;

/** HTML comments (single- or multi-line) never reach the digest. */
function stripComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, "");
}

function normalize(text) {
  return text.replace(/\r\n?/g, "\n");
}

/** Read strictly: absence is graceful, damaged bytes are a refusal. */
function readOptional(path) {
  let buffer;
  try {
    buffer = readFileSync(path);
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
}

/** Comment-free, right-trimmed lines with blank runs collapsed and edges trimmed. */
function cleanLines(text) {
  const lines = stripComments(text)
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""));
  const kept = [];
  for (const line of lines) {
    if (line === "" && (kept.length === 0 || kept.at(-1) === "")) continue;
    kept.push(line);
  }
  while (kept.length > 0 && kept.at(-1) === "") kept.pop();
  return kept;
}

/** Active bullet rules from docs/lessons.md, verbatim, one per line. */
export function extractLessons(text) {
  return cleanLines(text).filter((line) => BULLET.test(line));
}

/** Marker-pair contents; valid pairs only — a malformed pair engages the heading fallback. */
function markerBlocks(lines) {
  const blocks = [];
  let current = null;
  for (const line of lines) {
    const stripped = line.trim();
    if (stripped === MARKER_START) {
      if (current) return []; // nested or repeated start: the marker path is malformed
      current = [];
      continue;
    }
    if (stripped === MARKER_END) {
      if (!current) return []; // end without start: malformed
      blocks.push(current);
      current = null;
      continue;
    }
    if (current) current.push(line);
  }
  if (current) return []; // start without end: malformed
  return blocks;
}

/** Text under each matching level-2 heading, up to the next same-or-higher heading; deeper headings are content. Input lines are already comment-free. */
function headingSections(lines) {
  const sections = [];
  let current = null;
  for (const line of lines) {
    const heading = HEADING.exec(line);
    if (heading) {
      const level = heading[1].length;
      if (level <= 2) {
        if (current) {
          sections.push(current);
          current = null;
        }
        if (level === 2 && CONTRACT_HEADINGS.has(heading[2])) current = [];
      } else if (current) {
        current.push(line);
      }
      continue;
    }
    if (current) current.push(line);
  }
  if (current) sections.push(current);
  return sections.map((section) => cleanLines(section.join("\n")).join("\n")).filter(Boolean);
}

/**
 * Contract blocks from AGENTS.md: marker pairs when valid, else matching headings.
 * The marker scan runs on comment-intact lines (markers are comments); a malformed
 * pair ignores the marker lines and the heading scan governs the body.
 */
export function extractContracts(text) {
  const rawLines = normalize(text).split("\n");
  const blocks = markerBlocks(rawLines);
  if (blocks.length > 0) {
    return blocks.map((block) => cleanLines(block.join("\n")).join("\n")).filter(Boolean);
  }
  return headingSections(cleanLines(text));
}

/** Cut at a UTF-8 character boundary so a mid-character slice never enters the digest. */
function cutToBytes(text, budget) {
  const buffer = Buffer.from(text, "utf8");
  const limit = Math.max(0, budget); // a pathological cap below zero empties content, never wraps the slice
  if (buffer.length <= limit) return text;
  let end = limit;
  while (end > 0 && (buffer[end] & 0xc0) === 0x80) end -= 1;
  return buffer.subarray(0, end).toString("utf8");
}

/**
 * The repo rules digest for a project root: `### Lessons Learned` and
 * `### Repository Contracts` sections, "" when the repo carries no rules.
 */
export function extractRepoRules(projectRoot, options = {}) {
  const maxLines = options.maxLines ?? DEFAULT_MAX_LINES;
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const parts = [];
  const lessons = readOptional(join(projectRoot, "docs", "lessons.md"));
  if (lessons) {
    const bullets = extractLessons(lessons);
    if (bullets.length > 0) parts.push(["Lessons Learned", bullets.join("\n")]);
  }
  const agents = readOptional(join(projectRoot, "AGENTS.md"));
  if (agents) {
    const blocks = extractContracts(agents);
    if (blocks.length > 0) parts.push(["Repository Contracts", blocks.join("\n\n")]);
  }
  if (parts.length === 0) return "";
  const digest = parts.map(([title, content]) => `### ${title}\n\n${content}`).join("\n\n");
  const lines = digest.split("\n");
  if (lines.length <= maxLines && Buffer.byteLength(digest, "utf8") <= maxBytes) return digest;
  const content = cutToBytes(lines.slice(0, maxLines).join("\n"), maxBytes - Buffer.byteLength(TRUNCATION_NOTICE, "utf8"));
  return content + TRUNCATION_NOTICE;
}
