# Single commit: no per-stage commits, one commit at the end

Pages: none · Domain: none · Components: `selo-flow`

## Business decisions
- How does the person choose it? → `--single-commit` on `build`, `fastlane` and `pilot` (which passes it to each step), or their setting `SELO_SINGLE_COMMIT=on` as its default (`SELO_QUESTIONS` style); off or absent keeps today's behaviour (one commit per stage or component, then a worktree's squash).
- With it? → no commit between stages: the work stays uncommitted while the stages, the review fixes and the browser test run; one commit at the end carries the whole work with the spec delta merged (the merged `specLine`, never `pending`).
- Approvals → unchanged: a fastlane's one commit on `baseBranch` waits for the person's yes as `SELO_MODE` says today; a build's one commit takes none, as its stage commits today (the blueprint's yes covers it).

### Decided during build
- A fastlane under an autonomous `pilot` that commits (`SELO_MODE` `supervised` or `auto`) is reviewed after that commit: do its review fixes join the one commit? → no, they stay a `fix({page}): review` commit on `baseBranch`, folded by `pilot`'s re-squash in a worktree (folding would take an `--amend`, which the rules forbid; manual mode stops ready to commit, so its fixes are folded).

## Technical defaults
- Flag and setting → the flag only switches it on (no off form: absent, the setting decides); `build` and `fastlane` read `settings.mjs` (`singleCommit: on|off`) when typed directly; `pilot` passes ` --single-commit` to every step when it has the flag or the setting, so its fresh subagents agree.
- Progress across fresh subagents → each run reads the blueprint from the working tree, so uncommitted ticks carry over; a stage ticked uncommitted carries its files on its line (`- [x] Stage 1 — api · files: a, b`): on `baseBranch` it is the only record that tells this work's dirty files from another session's (Resume, the five-minute wait, the review's scope and the final `git commit --only -- {files}` read it; in a worktree `git status` agrees). `ops.mjs`' `ticked()` (`\b` after the label) still parses the line.
- Nothing staged before the final commit → new files stay untracked until `git add {new files}` in the commit's own command.
- The final commit's message → step 3's squash format for every variant: subject `{type}({name}): {summary}` (fastlane: `{type}({page}): {summary}`), body the stages' subjects, the Business decisions, those taken during the build, the folded bootstrap or mockup, the `Spec:` line; review fixes and `docs({name}): spec merged` folded in.
- In a worktree → `git merge-base --is-ancestor refs/heads/{baseBranch} HEAD` passes: no sync needed, the delta merged, the one commit made, `landing.mjs add` (HEAD is that commit: its subject and body are the entry's); the blueprint's own commit stays on the branch, folded by the landing's `merge --squash`. Base moved: the one commit (`Spec: pending`), then today's steps 1-3 (sync, delta merged, squash): never a merge with the work uncommitted (a refused or aborted merge over dirty files can lose it).
- Bootstrap of a page stub under the option → written uncommitted and folded into the one commit (its ids join the `Spec:` line), not committed alone first.
- Marks → `commit` marked once, at the final commit; a stage's step 8 under the option ticks Progress with its files, no mark.
- Commit hook → unchanged: the final commit is code with a merged `Spec:` line whose specs `spec-check` reads from disk, the shape `docs({name}): spec merged` already passes.
- Cost on `baseBranch` → the work's files stay dirty for the whole work, so another session touching them waits then stops: said in the cheatsheet, a worktree advised (as `--iterate` says).
- selo-feed → untouched: no shared copy changes (`settings.mjs` is not one); the export reads Progress from the working tree; an interactive chained build's dashboard step no longer advances on stage commits (lost detail, never a state, **Marks**).
- Docs → `rules.md` (**Blueprints** lifecycle, **Where commits go** both variants, **Autonomous mode**), skills `build`, `fastlane`, `pilot` (argument-hints, descriptions), `cheatsheet.md` (build, fastlane, pilot, Your settings), every list of the settings (`README.md`s, `templates/CLAUDE.md`); selo-flow 3.11.0 → 3.12.0, CHANGELOG.

### Decided during build
- Where the rule lives → a new `rules.md` subsection, **One commit at the end**, under **Where commits go**; the lifecycle, both variants, the bootstrap and **Autonomous mode** point to it (each rule in one place).
- `pilot` and the setting → `singleCommit` read from `settings.mjs` whatever the questions, when the prompt has no ` --single-commit` (the questions' setting is read only without ` --questions`).
- `templates/CLAUDE.md` → one clause in its `pilot` parenthesis, no list of its own (it lists no settings).

## Stages
1. selo-flow — `feat(single-commit): selo-flow — --single-commit and SELO_SINGLE_COMMIT, the work committed once at the end`

## Tests
- selo-flow: `settings.test.mjs`: `SELO_SINGLE_COMMIT=on` → `singleCommit: "on"`; absent, empty or another value → `"off"`; every `deepEqual` of the file gains the key; the CLI prints it. Skill and rules edits: none (no test reads the skills' prose).

## Progress
- [x] Stage 1 — selo-flow
- [x] Review
- [x] Spec merged
