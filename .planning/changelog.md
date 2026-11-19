# Changelog

What changed in the application, for someone who reads no spec. One entry per piece of work that reaches the base branch, written by the work's last commit; never edited afterwards. Newest day first, newest entry first under its day. Format: `- {Added|Changed|Fixed} — {one or two sentences from the user's side: what they can now see or do}.`, then ` ([blueprint](blueprints/{file}))` for a blueprint's work.

## 2026-11-19

- Added — A build, a fastlane or a pilot run can now keep its work uncommitted and commit it once at the end, with `--single-commit` or your `SELO_SINGLE_COMMIT=on` setting, instead of one commit per stage or component. ([blueprint](blueprints/2026-11-19-single-commit.md))
- Changed — An autonomous run now builds each stage of a blueprint in a fresh agent, runs only the touched tests while a stage iterates (the full suites once, at the end) and keeps build, test and lint output filtered to its errors, so long builds no longer swell their context. ([blueprint](blueprints/2026-11-19-lean-build.md))

## 2026-11-18

- Changed — A worktree now ends by squashing its work into one commit and queuing its landing, with no commands to copy; a session in the base checkout, given the worktree's name, lands it, resolving a conflict itself and asking you only a business choice. ([blueprint](blueprints/2026-11-18-landing-queue.md))
- Changed — Two settings replace three: `SELO_MODE` (manual, supervised, auto) says which commits and landings wait for your yes, `SELO_QUESTIONS` (none, business, all) how many questions a run asks you, also set per run with `--questions`; asking no questions no longer skips your commit yes. ([blueprint](blueprints/2026-11-18-mode-questions.md))
