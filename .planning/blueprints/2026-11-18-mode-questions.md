# Two settings: SELO_MODE (approvals) and SELO_QUESTIONS (questions)

Pages: none · Domain: none · Components: `selo-flow`, `selo-feed`

## Business decisions
- What replaces `SELO_COMMIT`, `SELO_PILOT`, `SELO_LAND`? → `SELO_MODE` = `manual` (default) | `supervised` | `auto`, approvals only: `manual` asks a fastlane's commit yes on the base branch and a landing's yes; `supervised` commits without asking, the landing asks; `auto` asks neither. It no longer makes `pilot` autonomous (approvals and questions are two axes the person sets apart).
- Does `--questions none` still skip the fastlane's commit yes? → No: the two axes are independent; `manual` + `none` still asks that yes. The blueprint's commit and a build's stage commits stay yes-free as today (`SELO_MODE` lists two approvals only).
- How are questions set? → `SELO_QUESTIONS` = `none` | `business` | `all` (default), the default of the run option `--questions none|business|all`. `none` = today's autonomous mode; `all` = interactive as today; `business`: the grill asks the functional questions at the start, then the work runs as autonomous, technical choices taken alone, stopping mid-run only on an unforeseen business choice (two incompatible behaviours, a blueprint's business decision put in question).
- Old prompts? → `--autonomous` stays accepted as an alias of `--questions none` (Selo Ops and older prompts write it); skills write `--questions`.
- Per-project values? → no code: the person puts them in `{project}/.claude/settings.local.json`, said in the cheatsheet.

## Technical defaults
- Where the option goes → `pilot`, `blueprint`, `grill`, `build`, `fastlane` (each `argument-hint` and description); `Next:` lines carry `--questions {v}` when the step ran with a value other than `all`, as `--autonomous` is carried today, never `--autonomous` itself.
- Who reads `SELO_QUESTIONS` → `pilot` only, the scope `SELO_PILOT` has today; it passes `--questions {v}` to each step it runs, so the export and the skills agree.
- `business` under `pilot` → the orchestrator runs the grill interactively, then spawns each step with `--questions business`; a subagent facing an unforeseen business choice stops, nothing committed, and returns the question; the orchestrator asks the person and respawns the step with the answer.
- The fastlane's commit yes under `pilot`'s subagents (`manual`) → the subagent stops ready to commit (its messages in code blocks); the orchestrator shows them and commits on the yes, the relay a landing already uses.
- `settings.mjs` → prints `{ routing, mode, questions, commit, land }`, `commit` and `land` (`auto` | `ask`) derived from `mode`, so their readers keep working; `pilot` dropped. Migration for one version: no `SELO_MODE` → `SELO_LAND=auto` gives `auto`, else `SELO_COMMIT=auto` gives `supervised`, else `manual`; no `SELO_QUESTIONS` → `SELO_PILOT=auto` gives `none`, else `all`. An unknown value takes the default.
- `ops.mjs` (selo-feed) → `mode: "autonomous"` on `--questions none`, `--autonomous`, or a `pilot` prompt under `SELO_QUESTIONS=none` (`SELO_PILOT=auto` for one version, its own fallback: it cannot import selo-flow's `settings.mjs`); `mode: "business"` on `--questions business`, or a `pilot` prompt under `SELO_QUESTIONS=business`. `ops-export.md` adds `'business'` to the `mode` union.
- `shared.test.mjs` → unaffected: `settings.mjs` and `ops.mjs` are not among the byte-identical copies.
- The band's `--autonomous` toggle (`register.tsx`) → it skips a prompt that already carries `--questions`; otherwise unchanged (Selo Ops' UI is out of scope).
- Precedence, checked 2026-11-18 on code.claude.com/docs/en/settings and /env-vars → managed > `--settings` > project local > shared project > user; an `env` block follows these levels, per variable. Limits, said in the cheatsheet: a shared project's `env` waits for workspace trust; in a worktree the local file is the main checkout's, except on Windows, where a worktree session reads its own `.claude/settings.local.json` (a landing runs in the base checkout and sees the main one).
- Left as they are → `docs/revamp-2.6.0/`, `docs/revamp-2.0.0/proto/` (history); worktree squash/landing entries (a later blueprint); `SELO_ROUTING`, `SELO_MODELS`, `SELO_MODEL_{ROLE}`.

### Decided during build
- An empty `SELO_MODE` or `SELO_QUESTIONS` (`""`)? → read as absent, so the old key migrates (an `env` entry emptied is an unset one, not a typo).
- Where `business` and the commit relay are written down → rules' **Autonomous mode** (two bullets `none` / `business`, then what still reaches the person), `pilot`'s new **Business questions** section and **Fastlane** step 3, each lane skill's autonomous section; `grill --questions business` asks the business questions only (it is how `pilot` runs the grill).
- The blueprint's own commit under `business` → no grill in the blueprint step (the request carries `pilot`'s grill answers); a business question it leaves open stops the step, nothing written.
- A build stopped by an unforeseen business choice under `business` → the stage's files left uncommitted, earlier stages kept; the rerun resumes at Progress and records the answer under Decided during build.
- `f3bd0b3` (model hook deny) shipped without a version bump → 3.8.0 carries it; its CHANGELOG entry left as written.
- A `pilot` run in `business` mode, for the export → an orchestrator too (`orchestrates`), since it spawns its steps as subagents.
- `next.pilot` of a blueprint (`ops.mjs`, Selo Ops' « Pilot autonome » button) → left `--autonomous`, still accepted (Selo Ops' UI out of scope).
- `ops.test.mjs`' interactive-pilot test read the machine's `SELO_PILOT=auto` → given an empty environment.
- The band's `--no-browser` and `--worktree` (review finding) → placed before a trailing `--questions {v}` or `--autonomous`, as the rules order them.

## Stages
1. selo-flow — `feat(mode-questions): selo-flow — SELO_MODE and SELO_QUESTIONS replace SELO_COMMIT, SELO_PILOT and SELO_LAND, --questions on the run` (readers: `settings.mjs` and its test, `rules.md` Three lanes · Where commits go · Autonomous mode · Silence is not approval, skills `pilot` `fastlane` `build` `blueprint` `grill`, `cheatsheet.md`, `README.md`, `templates/CLAUDE.md`, root `README.md`; `lane-hint.mjs` reads `routing` only; version 3.7.2 → 3.8.0, CHANGELOG)
2. selo-feed — `feat(mode-questions): selo-feed — a run's mode read from --questions and SELO_QUESTIONS, business exported` (`ops.mjs` and its tests, `register.tsx`, `ops-export.md`; version 3.5.2 → 3.6.0, CHANGELOG)

## Tests
- selo-flow: `settings.test.mjs`: each `SELO_MODE` value and its derived `commit`/`land`; each `SELO_QUESTIONS` value; unknown values → defaults; the old keys migrated (`SELO_LAND=auto` → `auto`, `SELO_COMMIT=auto` → `supervised`, `SELO_PILOT=auto` → `none`); a new key wins over an old one; the CLI prints the five keys.
- selo-feed: `ops.test.mjs`: `--questions none` / `--autonomous` / `pilot` under `SELO_QUESTIONS=none` or `SELO_PILOT=auto` → `autonomous`; `--questions business` and `pilot` under `SELO_QUESTIONS=business` → `business`; `--questions all` → null; a fastlane under `SELO_QUESTIONS=none` → null.

## Progress
- [x] Stage 1 — selo-flow
- [x] Stage 2 — selo-feed
- [x] Review
- [ ] Spec merged
