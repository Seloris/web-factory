# A worktree squashes itself and queues its landing; a base-checkout session lands it

Pages: none · Domain: none · Components: `selo-flow`

## Business decisions
- Who squashes a worktree's work? → the worktree session itself, after the sync (rules' step 1) and the delta merged with the full suites (step 2): `git reset --soft {baseBranch}`, then one commit with step 3's final message (stages, Business decisions, final `Spec:` line, bootstrap and mockup commits folded). Then it registers its landing entry. No landing question and no step-4 command block, whatever `SELO_MODE` says. Its report shows the landing recap and says the entry is registered. Done footer: the squashed commit `· not merged`, no `Next:` line.
- Who lands, and how are conflicts handled? → a session in the base checkout, given the worktree name (Selo Ops' dev agent starts it). It resolves conflicts like a developer, in the worktree (never on the shared checkout). It reads both intents first, keeps both behaviours when it can, keeps both changelog entries, re-runs the touched suites, and re-squashes. It takes technical choices alone whatever the mode, and asks the person only on a business choice (two incompatible behaviours, a blueprint's Business decision put in question). The commit body lists the conflicts resolved and the choices made. This replaces "A git conflict stops and asks" for the landing.
- Landing yes → a landing started by Selo Ops' dev agent carries the yes in its request; one the person types in the base checkout follows `land` (`ask`: one yes; `auto`: none).
- The entry's format → fixed for Selo Ops, which reads it (a selo-ops blueprint): folder, file name, fields and statuses exactly as in Technical defaults.

## Technical defaults
- Entry contract → `{git-common-dir}/selo/landings/{worktree name}.json`, one per worktree, shared by every worktree, never versioned. Fields: `worktree`, `path` (forward slashes), `branch`, `baseBranch`, `sha` (short sha of the squashed commit), `subject`, `body`, `files` (`git diff --name-only --no-renames {base}...{branch}`), `changelog` (the entry line or null), `blueprint` (path or null), `readyAt` (ISO), `status` (`ready | landing | failed`), `reason` (null or text).
- `scripts/landing.mjs` → `add | list | landing | remove | fail`. `add` overwrites the worktree's entry (a re-squash re-registers with the new sha), `status: ready`, `reason: null`. `list` prints every entry as JSON. `landing {worktree}` sets `status: landing`. `remove {worktree}` deletes the entry. `fail {worktree} {reason}` sets `failed` and the reason. Read-modify-write under `withLock` on the landings folder; reuses `seloDir` and `normRoot`.
- `slots.mjs` → unchanged (a byte-identical copy in selo-feed); its exports are imported as they are. selo-feed does not read the entries and none of its copies change, so selo-feed gets no stage.
- `reset --soft` → rules' worktree variant allows it explicitly, there only, next to "never `--amend`": after the sync, the base is an ancestor of the branch.
- Landing session checks → it sets `landing`, then checks that the branch tip equals the entry's `sha` (else `fail` "branch moved since the entry", stop, report). It checks that the entry's `files` are clean in the base checkout (dirty = another session's work: `fail`, stop, report, never force).
- Conflict resolution → `git -C {worktree} merge {baseBranch}`. Spec conflicts are merged with ids kept append-only, checked with `spec-check`. A failing suite is fixed or the landing stops (`fail`). Then the re-squash, and `landing.mjs add` with the new sha.
- Land → from the base checkout: `git merge --squash {branch}`, `git commit --only -m … -m … -- {files}`, then `worktree-unlock.mjs`, `git worktree remove`, `git branch -D` (unchanged), then `landing.mjs remove {worktree}`. A failure runs `fail` with its reason and removes nothing.
- How a landing session is reached → no new skill: a request in the base checkout naming the worktree follows rules' step 4, and `templates/CLAUDE.md` points there. The exact prompt Selo Ops sends is out of scope.
- Permission → `Bash(node *scripts/landing.mjs*)` added to `templates/settings.json` (deployed by `setup update`).
- Out of scope → Selo Ops itself; history docs (`docs/revamp-*`; `ops-export.md` does not describe the landing).

## Stages
1. selo-flow — `feat(landing-queue): selo-flow — a worktree squashes its branch and registers it in landings/, a base-checkout session resolves conflicts and lands it`. First, check that a session whose working directory is the base checkout can run `git -C {main}/.claude/worktrees/{name} …` under Claude Code isolation; record the result under Decided during build, and if it is refused, use another form and say so. Then: `landing.mjs` and its test. `rules.md`: Where commits go (worktree variant, Who lands, steps 1–4), The changelog "At a landing", Autonomous mode, Silence is not approval, End of turn worktree bullet. Skills: `build` (description, steps 13–14), `fastlane` (description, step 12, autonomous line), `pilot` (description, Worktree landing, step 6). Docs: `templates/CLAUDE.md` "On another branch", `templates/settings.json`, `cheatsheet.md`, `README.md` and the root `README.md`; `CONTRIBUTING.md` and `planning.md` checked. Version 3.8.1 → 3.9.0, CHANGELOG.

## Tests
- selo-flow: `landing.test.mjs` covers:
  - `add` writes every field (path in forward slashes, `status: ready`);
  - a second `add` overwrites the entry with the new sha;
  - `list` returns every entry and skips the lock folder;
  - `landing` and `fail` set the status and the reason;
  - `remove` deletes the entry;
  - an unknown worktree on `landing`, `fail` or `remove` exits non-zero.

## Progress
- [ ] Stage 1 — selo-flow
- [ ] Review
- [ ] Spec merged
