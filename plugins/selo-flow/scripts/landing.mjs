#!/usr/bin/env node
// The landing queue (rules.md, Where commits go, Who lands): a worktree that squashed its work registers it, a session
// in the base checkout lands it. {git-common-dir}/selo/landings/{worktree name}.json, one per worktree, shared by every
// worktree, never versioned; each read-modify-write under withLock on that folder. Selo Ops reads the entries.
//   add {worktree path} --base {baseBranch} [--blueprint {path}] [--changelog {line}]
//       the entry from the worktree's HEAD (the squashed commit), status ready; overwrites the worktree's entry,
//       keeping its blueprint and changelog when the flag is absent (a re-squash registers again with no flag)
//   list                      every entry, as a JSON array
//   landing {worktree}        status landing
//   remove {worktree}         the entry deleted
//   fail {worktree} {reason}  status failed, with the reason
// Prints the entry (list: the array) as JSON; exit 1 on an unknown worktree or a git error, 2 on bad arguments.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { normRoot, seloDir, withLock } from "./slots.mjs";

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const landingsDir = (cwd) => join(seloDir(cwd), "landings");
const file = (dir, worktree) => join(dir, `${worktree}.json`);

const read = (dir, worktree) => {
  if (!existsSync(file(dir, worktree))) throw new Error(`no landing entry for ${worktree}`);
  return JSON.parse(readFileSync(file(dir, worktree), "utf8"));
};

const write = (dir, entry) => {
  mkdirSync(dir, { recursive: true });
  writeFileSync(file(dir, entry.worktree), JSON.stringify(entry, null, 2) + "\n");
  return entry;
};

export const list = (cwd = process.cwd()) => {
  const dir = landingsDir(cwd);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json")) // skips the lock folder
    .map((f) => {
      try {
        return JSON.parse(readFileSync(join(dir, f), "utf8"));
      } catch {
        return null; // a file being written
      }
    })
    .filter(Boolean);
};

export const add = (path, { base, blueprint, changelog }) => {
  const top = git(path, "rev-parse", "--show-toplevel");
  const branch = git(top, "branch", "--show-current");
  if (!branch) throw new Error(`${path} has no branch checked out`);
  const dir = landingsDir(top);
  const entry = {
    worktree: basename(top),
    path: normRoot(top),
    branch,
    baseBranch: base,
    sha: git(top, "rev-parse", "--short", "HEAD"),
    subject: git(top, "log", "-1", "--format=%s"),
    body: git(top, "log", "-1", "--format=%b"),
    // refs/heads: a remote or tag named like the base branch makes the bare name ambiguous.
    files: git(top, "diff", "--name-only", "--no-renames", `refs/heads/${base}...HEAD`).split(/\r?\n/).filter(Boolean),
    readyAt: new Date().toISOString(),
    status: "ready",
    reason: null,
  };
  return withLock(dir, () => {
    const old = existsSync(file(dir, entry.worktree)) ? read(dir, entry.worktree) : {};
    return write(dir, { ...entry, changelog: changelog ?? old.changelog ?? null, blueprint: blueprint ?? old.blueprint ?? null });
  });
};

const update = (worktree, change, cwd = process.cwd()) => {
  const dir = landingsDir(cwd);
  return withLock(dir, () => write(dir, { ...read(dir, worktree), ...change }));
};

export const setLanding = (worktree, cwd) => update(worktree, { status: "landing", reason: null }, cwd);
export const fail = (worktree, reason, cwd) => update(worktree, { status: "failed", reason }, cwd);
export const remove = (worktree, cwd = process.cwd()) => {
  const dir = landingsDir(cwd);
  return withLock(dir, () => {
    const entry = read(dir, worktree);
    rmSync(file(dir, worktree));
    return entry;
  });
};

const usage = () => {
  process.stderr.write("usage: node landing.mjs add {worktree path} --base {baseBranch} [--blueprint {path}] [--changelog {line}] | list | landing {worktree} | remove {worktree} | fail {worktree} {reason}\n");
  process.exit(2);
};

const options = (args) => {
  const o = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = { "--base": "base", "--blueprint": "blueprint", "--changelog": "changelog" }[args[i]];
    if (!key || args[i + 1] === undefined) usage();
    o[key] = args[i + 1];
  }
  if (!o.base) usage();
  return o;
};

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, arg, ...rest] = process.argv.slice(2);
  const run = {
    add: () => arg && add(arg, options(rest)),
    list: () => !arg && list(),
    landing: () => arg && !rest.length && setLanding(arg),
    remove: () => arg && !rest.length && remove(arg),
    fail: () => arg && rest.length === 1 && fail(arg, rest[0]),
  }[command];
  if (!run) usage();
  try {
    const result = await run();
    if (!result) usage();
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } catch (e) {
    process.stderr.write(`landing: ${e.stderr?.toString().trim() || e.message}\n`);
    process.exit(1);
  }
}
