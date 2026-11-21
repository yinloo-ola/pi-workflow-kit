#!/usr/bin/env node
/**
 * Resolve git worktrees, per-worktree status, and in-flight topics as one JSON document
 * (02-slice-dag-state). The resolver associates; the pwk-status skill maps and renders.
 *
 * Every worktree of this repository is listed (the current one included). Topics come
 * from a header-only scan of each tree's active docs/plans folders: a leaf's phase is
 * the Feature phase line of its <leaf>-progress.md, or of the inverted epic name
 * progress-<leaf>.md. State mapping (done, execute, review, …) stays in the skill.
 *
 * Usage:
 *   node worktree-status.mjs    # JSON on stdout; errors on stderr with exit 1
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const fail = (message) => {
  console.error(`worktree-status.mjs: ${message}`);
  process.exit(1);
};

function git(args) {
  try {
    return execFileSync("git", args, { encoding: "utf8", timeout: 30000 });
  } catch (error) {
    fail(`git ${args.join(" ")} failed: ${String(error.stderr ?? error.message).trim()}`);
  }
}

/** Parse `git worktree list --porcelain` blocks. */
function listWorktrees() {
  const out = git(["worktree", "list", "--porcelain"]);
  const list = [];
  let current = null;
  for (const line of out.split("\n")) {
    if (line === "") {
      current = null;
    } else if (line.startsWith("worktree ")) {
      current = {
        path: line.slice("worktree ".length),
        branch: null,
        bare: false,
        detached: false,
      };
      list.push(current);
    } else if (line.startsWith("branch ") && current) {
      current.branch = line.slice("branch ".length).replace(/^refs\/heads\//, "");
    } else if (line === "bare" && current) {
      current.bare = true;
    } else if (line === "detached" && current) {
      current.detached = true;
    }
  }
  return list;
}

/** A leaf's phase: the Feature phase header of its progress file, either naming scheme. */
function phaseFor(topicDir, stem) {
  for (const name of [`${stem}-progress.md`, `progress-${stem}.md`]) {
    const path = join(topicDir, name);
    if (!existsSync(path)) continue;
    const line = readFileSync(path, "utf8")
      .split("\n")
      .find((candidate) => candidate.startsWith("Feature phase:"));
    return line ? line.slice("Feature phase:".length).trim() : null;
  }
  return null;
}

/** Active topics of one worktree: folders under docs/plans, completed/ excluded. */
function topicsFor(worktreePath) {
  const plans = join(worktreePath, "docs", "plans");
  if (!existsSync(plans)) return [];
  const topics = [];
  for (const entry of readdirSync(plans, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "completed") continue;
    const topicDir = join(plans, entry.name);
    const leaves = [];
    for (const file of readdirSync(topicDir)) {
      const match = /^(.+)-design\.md$/.exec(file);
      if (match) leaves.push({ leaf: match[1], phase: phaseFor(topicDir, match[1]) });
    }
    leaves.sort((a, b) => a.leaf.localeCompare(b.leaf));
    if (leaves.length > 0) topics.push({ slug: entry.name, leaves });
  }
  topics.sort((a, b) => a.slug.localeCompare(b.slug));
  return topics;
}

const worktrees = listWorktrees().map((worktree) => {
  // Bare and vanished trees have no checkout to scan; report them without failing.
  const scannable = !worktree.bare && existsSync(worktree.path);
  return {
    path: worktree.path,
    branch: worktree.branch,
    bare: worktree.bare,
    detached: worktree.detached,
    dirtyCount: scannable
      ? git(["-C", worktree.path, "status", "--porcelain"]).split("\n").filter(Boolean).length
      : 0,
    topics: scannable ? topicsFor(worktree.path) : [],
  };
});

console.log(JSON.stringify({ worktrees }, null, 2));
