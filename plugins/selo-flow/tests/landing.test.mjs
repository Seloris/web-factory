import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "..", "scripts", "landing.mjs");

const git = (cwd, ...args) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd, encoding: "utf8" });

// A temp main checkout and a worktree `wt` whose branch adds b.txt in one squashed-like commit.
const setup = () => {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), "selo-landing-")));
  const main = join(dir, "main");
  mkdirSync(main);
  git(main, "init", "-q", "-b", "main");
  writeFileSync(join(main, "a.txt"), "a\n");
  git(main, "add", "a.txt");
  git(main, "commit", "-q", "-m", "init");
  const wt = join(dir, "wt");
  assert.equal(git(main, "worktree", "add", "-q", wt, "-b", "wt").status, 0);
  writeFileSync(join(wt, "b.txt"), "b\n");
  git(wt, "add", "b.txt");
  git(wt, "commit", "-q", "-m", "feat(x): one", "-m", "Spec: none (test)");
  return { dir, main, wt };
};

const run = (cwd, ...args) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: "utf8" });
const json = (out) => {
  assert.equal(out.status, 0, out.stderr);
  return JSON.parse(out.stdout);
};

const withRepo = (fn) => {
  const t = setup();
  try {
    fn(t);
  } finally {
    rmSync(t.dir, { recursive: true, force: true });
  }
};

test("add writes every field, path in forward slashes, status ready", () =>
  withRepo(({ main, wt }) => {
    const e = json(run(main, "add", wt, "--base", "main", "--changelog", "Added — x.", "--blueprint", ".planning/blueprints/x.md"));
    assert.equal(e.worktree, "wt");
    assert.equal(e.path, wt.replace(/\\/g, "/").replace(/^[a-z]:/, (d) => d.toUpperCase()));
    assert.doesNotMatch(e.path, /\\/);
    assert.equal(e.branch, "wt");
    assert.equal(e.baseBranch, "main");
    assert.equal(e.sha, git(wt, "rev-parse", "--short", "HEAD").stdout.trim());
    assert.equal(e.subject, "feat(x): one");
    assert.equal(e.body, "Spec: none (test)");
    assert.deepEqual(e.files, ["b.txt"]);
    assert.equal(e.changelog, "Added — x.");
    assert.equal(e.blueprint, ".planning/blueprints/x.md");
    assert.ok(!Number.isNaN(Date.parse(e.readyAt)));
    assert.equal(e.status, "ready");
    assert.equal(e.reason, null);
    const stored = json(run(main, "list"));
    assert.deepEqual(stored, [e]);
    json(run(main, "remove", "wt"));
    const plain = json(run(wt, "add", ".", "--base", "main"));
    assert.equal(plain.changelog, null);
    assert.equal(plain.blueprint, null);
  }));

test("a second add overwrites the entry with the new sha, keeping blueprint and changelog", () =>
  withRepo(({ main, wt }) => {
    const first = json(run(main, "add", wt, "--base", "main", "--changelog", "Added — x.", "--blueprint", "b.md"));
    json(run(main, "fail", "wt", "conflict"));
    git(wt, "commit", "-q", "--allow-empty", "-m", "feat(x): two");
    const second = json(run(main, "add", wt, "--base", "main"));
    assert.notEqual(second.sha, first.sha);
    assert.equal(second.subject, "feat(x): two");
    assert.equal(second.status, "ready");
    assert.equal(second.reason, null);
    assert.equal(second.changelog, "Added — x.");
    assert.equal(second.blueprint, "b.md");
    assert.equal(json(run(main, "list")).length, 1);
  }));

test("list returns every entry and skips the lock folder", () =>
  withRepo(({ main, wt }) => {
    assert.deepEqual(json(run(main, "list")), []);
    json(run(main, "add", wt, "--base", "main"));
    const landings = join(git(main, "rev-parse", "--path-format=absolute", "--git-common-dir").stdout.trim(), "selo", "landings");
    mkdirSync(join(landings, "slots.lock")); // a lock held by another run, left in place
    writeFileSync(join(landings, "other.json"), JSON.stringify({ worktree: "other", status: "ready" }));
    assert.deepEqual(json(run(wt, "list")).map((e) => e.worktree).sort(), ["other", "wt"]);
  }));

test("landing and fail set the status and the reason", () =>
  withRepo(({ main, wt }) => {
    json(run(main, "add", wt, "--base", "main"));
    const landing = json(run(main, "landing", "wt"));
    assert.equal(landing.status, "landing");
    assert.equal(landing.reason, null);
    const failed = json(run(main, "fail", "wt", "branch moved since the entry"));
    assert.equal(failed.status, "failed");
    assert.equal(failed.reason, "branch moved since the entry");
    assert.equal(json(run(main, "list"))[0].status, "failed");
  }));

test("remove deletes the entry", () =>
  withRepo(({ main, wt }) => {
    json(run(main, "add", wt, "--base", "main"));
    json(run(main, "remove", "wt"));
    assert.deepEqual(json(run(main, "list")), []);
    const landings = join(git(main, "rev-parse", "--path-format=absolute", "--git-common-dir").stdout.trim(), "selo", "landings");
    assert.ok(!existsSync(join(landings, "wt.json")));
    assert.ok(!readdirSync(landings).includes("slots.lock"));
  }));

test("an unknown worktree on landing, fail or remove exits non-zero", () =>
  withRepo(({ main }) => {
    for (const args of [["landing", "nope"], ["fail", "nope", "why"], ["remove", "nope"]]) {
      const out = run(main, ...args);
      assert.notEqual(out.status, 0, args.join(" "));
      assert.match(out.stderr, /no landing entry for nope/);
    }
  }));

test("add reads the files when a remote is named like the base branch", () =>
  withRepo(({ main, wt }) => {
    git(main, "update-ref", "refs/remotes/main/HEAD", "HEAD"); // makes `main` ambiguous (git's DWIM matches refs/remotes/main/HEAD); diff only warns on it, worktree add refuses it
    assert.deepEqual(json(run(main, "add", wt, "--base", "main")).files, ["b.txt"]);
  }));
