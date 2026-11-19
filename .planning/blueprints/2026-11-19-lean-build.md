# Lean build: one fresh subagent per stage, targeted tests, filtered output

Pages: none · Domain: none · Components: `selo-flow`

## Business decisions
- Who chains the stages in an autonomous run? → `pilot`: one fresh subagent per Progress line (each stage, the review fixes, the browser test, the merge), each given only its blueprint and its stage, returning the short report (measured: one implementer chaining a whole build grew from 45k to 365k context over 351 calls).
- Tests while a stage iterates? → only the touched file or test; each component's full suite runs once, at the end of the work, never per stage (the api suite, 45-67 s, ran 5+ times).
- A command's output? → never raw in an agent's context: through `runner` where the Agent tool exists, else through the filter script (errors and counts only); the rule, not an option (~140k tokens of shell output in one stage context).
- Interactive `build` and `fastlane`? → unchanged: `build` still chains its stages in the session (it has the Agent tool, so `runner` already applies); `fastlane` keeps its own verify, only the output rule reaches it through `rules.md`.

### Decided during build
- Which commands go through `runner` or `quiet.mjs`? → build, test and lint ones (anything that can flood); git and selo's own scripts stay raw (`quiet.mjs` prints only `OK` on a pass, and `git status`, `spec-check --merge`'s `specLine`, `landing.mjs` output are read by the steps; found by the review).

## Technical defaults
- Why not `build` spawning its stages → a subagent of `pilot` has no Agent tool (build step 9's branch), so only the orchestrator can spawn; the same reason `runner` was never used: the fallback is a script, `scripts/quiet.mjs {command…}`, stack-agnostic: runs the command, prints `OK`/`FAILED`, the exit code, the summary and error lines (matched case-free: error, fail, warn, `not ok`, `×`, `✗`, with one line of context), capped, and the last lines on a failure with no match.
- `build` under `pilot` → runs the first unticked Progress line only and stops after its commit: `--stage N` for a stage (the last one no longer runs steps 9-11 inside it); then `pilot` spawns `reviewer`; `--review {findings}` fixes and runs the full suites, ticks `Review`; a fresh `build` runs `Browser test` alone (none without a front); a last fresh `build` merges the delta or registers the landing. Interactive `build` keeps steps 8-13 as today.
- Review findings → to the fresh `--review` subagent, no longer SendMessage to "the implementer that built the work" (there is none left); `pilot`'s Pipeline paragraph says so.
- `rules.md` trimmed by reading, not split → a stage subagent reads only **Blueprints**, **Where commits go**, **Decisions**, **Writing code** and **Subagents** (the build skill names them under `pilot`), not the 47 KB file; one place per rule kept.
- Build step 6 → `build` and `lint` of the stage's files plus its targeted tests; `test` in full moves to step 10 only. `rules.md` **Subagents**: the runner line and the no-Agent fallback both name `quiet.mjs`.
- Permissions → `node ${CLAUDE_PLUGIN_ROOT}/scripts/*` is already in `pilot`'s allowlist; `quiet.mjs` needs nothing more.
- selo-feed → untouched: `orchestrates` already covers `pilot`'s subagents; no shared copy changes.
- Docs → `cheatsheet.md` (build, pilot), `docs/manifest.md` "Models" only if it names the implementer's span; selo-flow 3.10.0 → 3.11.0, CHANGELOG with the measured case.

### Decided during build
- `quiet.mjs` context → one line before and one after each matched line; ANSI stripped; stderr merged (`2>&1`); passing-test lines (`ok N`, `✔`) dropped as noise; cap 60 lines, tail 20 (a file:line often sits on the line before an error, a stack frame on the line after).
- `quiet.mjs` and `git push` → refused (an allowlist covering `node scripts/*` would let a wrapped push past the deny).
- `templates/settings.json` → no `quiet.mjs` entry (it would auto-approve any wrapped command); pilot's prerequisite allowlist covers it.
- `runner` → keeps its full report (every error, uncapped); `quiet.mjs` stands for it only without the Agent tool.
- `Browser test` under pilot → always one run, which ticks `[-]` when no front changed or under `--no-browser`.
- A stage run under pilot reads also **Autonomous mode**, **Hard rules**, **Commits**, **Marks** (`Browser test` adds **Three lanes**, **Running the app**; `Spec merged` adds **The changelog**) → the steps it runs cite them (review).
- `quiet.mjs` → runs `({command}) 2>&1` (a compound command's stderr kept), keeps the summary lines past the cap, quotes joined args holding shell characters, refuses `git [flags] push` only (review).
- `docs/manifest.md` → untouched ("Models" names no implementer span).

## Stages
1. selo-flow — `feat(lean-build): selo-flow — one fresh subagent per stage under pilot, targeted tests, command output filtered`

## Tests
- selo-flow: `quiet.test.mjs`: a passing command → `OK`, exit 0, no body; a failing one → `FAILED`, its exit code, its error lines kept and noise dropped; a failure with no matched line → its last lines; a long output → capped. Skill and rules edits: none (no test reads the skills' prose).

## Progress
- [x] Stage 1 — selo-flow
- [x] Review
- [-] Browser test: not run (no browser)
- [x] Spec merged
