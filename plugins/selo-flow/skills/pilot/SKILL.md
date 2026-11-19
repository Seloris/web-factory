---
name: pilot
description: "selo picks the lane of a free request (the fastlane, or the blueprint lane), or resumes a committed blueprint. Interactive by default: the lane said in one line, then run in this session with its own questions and yeses. --questions none (or the person's SELO_QUESTIONS=none; --autonomous is the same): no question, each step a fresh subagent (blueprint, then build: stages, review, browser test, spec merged); --questions unforeseen: the same, stopping only on an unforeseen business choice; --questions business: the business questions asked first, then as unforeseen; in a worktree, ends with its branch squashed into one commit and its landing registered, for a session in the base checkout to land. --mockup {file} builds a validated /selo-flow:mockup, passed to the lane picked; --mockup alone draws the mockup first (in autonomous mode a subagent draws it, the person's changes relayed), then builds it once validated; --fastlane / --blueprint force the lane; --until-blueprint stops once the blueprint is committed (so does an autonomous run on a new UX feature with open product choices and no decisions stated); --single-commit (or the person's SELO_SINGLE_COMMIT=on): passed to each build and fastlane step, the work committed once at its end; --no-browser skips the browser test; --worktree [name] runs it in a new or an existing worktree."
argument-hint: "[request | blueprint] [--mockup [{file}]] [--fastlane | --blueprint] [--single-commit] [--worktree [{name}]] [--questions {none|unforeseen|business|all}] …"
---

# Pilot

selo picks the lane; the person validates, or leaves. Two modes:

- **Interactive** (` --questions all`): the lane is placed by this session, said in one line, then run here, as if the person had typed its prompt.
- **Autonomous** (` --questions none`, ` --questions unforeseen` or ` --questions business`): the session is the orchestrator: it runs the steps one after another, each as a fresh subagent, and reads only their reports. With `none`, no question; with `unforeseen`, none unless a step meets an unforeseen business choice (**Business questions**); with `business`, the business questions first, then as `unforeseen`. A mockup's loop and a fastlane's commit yes under `SELO_MODE=manual` still reach the person (the rules' **Autonomous mode**).

**The mode.** ` --autonomous` is read as ` --questions none`. Without either, read the person's settings first: `node ${CLAUDE_PLUGIN_ROOT}/scripts/settings.mjs` (never guess them): its `questions` stands for the option, said in one line when it is not `all` (`Autonomous (SELO_QUESTIONS=none)`). An explicit ` --questions` wins over the setting. Its `singleCommit` is read the same way, whatever the questions, when the prompt has no ` --single-commit`. A person who wants the questions once types the lane's own command, or ` --questions all`.

Read `${CLAUDE_PLUGIN_ROOT}/reference/rules.md` first, then the manifest: `models` (one per role), `stages`, `baseBranch`, each component's `url` and `commands.demo`.

## Input

`/selo-flow:pilot {input}`:

- **A free request**: the lane is chosen first.
- **A blueprint** `.planning/blueprints/{file}`: the blueprint lane from its build, resumed at Progress. A file absent from this checkout was committed on a worktree's branch alone: say so and stop, naming the worktrees that hold it (`git worktree list`, `git -C {path} log -- {file}`; its `Next:` line carried ` --worktree {name}`). `Spec merged` ticked: done, say so and stop. A `Legacy:` line: a 1.0 plan, never built: say so and stop.
- **A 1.0 project** (the rules' **A 1.0 project**): say so and give `/selo-flow:setup update`.

Options, at the end of the prompt, in this order when combined: ` --mockup {file}`, ` --fastlane` | ` --blueprint`, ` --until-blueprint`, ` --single-commit`, ` --no-browser`, ` --worktree [{name}]`, ` --questions {none|unforeseen|business|all}` (`/selo-flow:pilot {request} --mockup {file} --worktree {name} --questions none`):

- ` --worktree [{name}]`, read first: the rules' **Choosing the checkout**: a new worktree (no name: named from the request, or a blueprint's name), or the existing one of that name, entered before anything else is checked (the mockup, the blueprint, the prerequisites are then looked for in the worktree) and said in one line (`Worktree {name} · branch {branch} · slot …`); the uncommitted mockup of ` --mockup` is copied there first. Passed on to the lane as given (already there, the lane does nothing with it).
- ` --mockup` alone (no file after it): the mockup is drawn first, **Mockup step** below; the run then goes on as with ` --mockup {file}`, the file it validated.
- ` --mockup .planning/mockups/{file}`: a free request built from a mockup of `/selo-flow:mockup` (the rules' **Mockup first**), passed to the lane picked: the fastlane builds to it and compares; the blueprint cites it under `## Mockup`, and its build compares the page with it in its browser test. A missing file was drawn in another checkout: say so and stop, naming the worktrees that hold it when `git worktree list` and a `git -C {path} log -- {file}` find one (its `Next:` line carried ` --worktree {name}`). A file without the validated mark (`<meta name="selo:mockup" content="validated">`): in interactive mode, say it is still being iterated and give `/selo-flow:mockup revise {file}: {changes}`, then stop; in autonomous mode, the same stop (**Prerequisites**).

- ` --questions none|unforeseen|business`: the autonomous mode below; ` --questions all`: the interactive mode. Selo Ops' new-session page writes it, or the person's `SELO_QUESTIONS` stands for it (**The mode**); ` --autonomous` is ` --questions none`.
- ` --fastlane` / ` --blueprint`: force the lane of a free request. On an interactive run it is the same as typing that lane's command.
- ` --until-blueprint`: stop once the blueprint is committed. Implies the blueprint lane.
- ` --single-commit`: the rules' **One commit at the end**; without it, the person's `singleCommit` (`settings.mjs`, read with **The mode**) stands for it, said in the same line when `on`. Passed on to every `fastlane` and `build` step, before ` --no-browser`, so each fresh subagent commits nothing until the work's end.
- ` --no-browser`: passed on to every `fastlane` and `build` step. Otherwise the last stage runs the browser test, as the rules' **Three lanes** says.

## Mockup step

` --mockup` alone, before the lane is placed. The mockup needs the person's eye in both modes: its loop is asked in an autonomous run too.

- **Interactive:** call the `selo-flow:mockup` skill with the Skill tool (the request as its args, ` --worktree {name}` when given) and follow it: its loop, its validation. At its step 6, no footer and no `Next:` line: say the file in one line and go on with the lane, ` --mockup {file}` added.
- **Autonomous:** one subagent (`models.implementer`, description `implementer · mockup {name}`), its prompt as **Pipeline** says: `/selo-flow:mockup {request} --relay`. Its report gives the file, what differs from the page today, the states drawn and the behaviour questions. The orchestrator shows the file itself (published as an Artifact when the session has the tool, each iteration to the same URL; else opened in the browser pane), relays the report in `language.chat`, and ends its turn as the mockup skill's step 5 does: the `Status:` line, then `Autre chose, ou on valide ?`. The person's changes go to the same subagent, word for word (SendMessage, so it keeps its context; without it, a fresh subagent: `/selo-flow:mockup revise {file}: {changes} --relay`), then the file is shown again. Their validation goes the same way: the subagent writes the validated mark (and, in a worktree, its commit) and reports it. The orchestrator never edits the mockup. Dropped by the person: the subagent deletes the file, the run stops, said in one line.

A behaviour question the drawing raised is passed on with the request to the lane's first step, which settles it (a Business decision).

## Interactive mode

1. **Place the request**, as the rules' **Three lanes** says, from what this session reads itself (no `Explore` subagent: the lane reads the same files right after): the manifest, the page specs and domain sheets the request touches, any new page or entity it needs, its size.
   - **Fastlane** for a fix, or a change on one page: every component behind it (an api and its front together), its domain sheets, its FRs and BRs new or changed, estimated at about 300 lines of code or less.
   - **Blueprint** otherwise: a new page, a new entity, several pages, or beyond about 300 lines.
2. **Say the lane** in one line: the lane, its exact prompt (`/selo-flow:fastlane {request}`, `/selo-flow:blueprint {request}`, `/selo-flow:build {blueprint}`), and why. Having typed `/selo-flow:pilot` is the yes on the lane: no question.
3. **Run the lane**: call its skill with the Skill tool (`selo-flow:fastlane`, `selo-flow:blueprint` or `selo-flow:build`, the prompt of step 2 as its args, plus ` --mockup {file}`, ` --single-commit`, ` --no-browser` and ` --worktree {name}` when given), never by reading its `SKILL.md` alone: Selo Ops sees the lane through that call. Then follow it as if the person had typed that prompt: its questions, its yeses (the blueprint's one yes, the fastlane's commit yes on `baseBranch`), its registered landing in a worktree, its done footer and `Next:` lines.

The blueprint lane stops at the blueprint's commit, as `/selo-flow:blueprint` does: its footer gives `/selo-flow:pilot {file}` as the next step; pilot does not chain the build. A fastlane that stops because the change needs a blueprint: say so in one line, then call `selo-flow:blueprint` on the same request (with its ` --mockup {file}` and ` --worktree {name}`).

## Autonomous mode

The orchestrator never reads or writes the project's code, never asks the person but for the **Mockup step**'s loop, the **Business questions** and a fastlane's commit yes (**Fastlane**), and stops only on a real blocker. With ` --worktree`, it enters the worktree itself before its first step, so every subagent starts there, and passes the option on to each step. A blueprint given as input that is untracked is a draft: committed as it stands (`docs({name}): blueprint — {summary}`), then built.

### Prerequisites

- **Permissions.** The session runs in the `auto` or `acceptEdits` permission mode with a Bash allowlist covering `git`, `node ${CLAUDE_PLUGIN_ROOT}/scripts/*` and the components' commands (`build`, `test`, `lint`, `prepare`, `handoff`, `demo`, `serve`). Otherwise every subagent stops at its first prompt: say so and stop before the first step.
- **A manifest** with every role's model and a `CLAUDE.md` per component (no `missingFile`).
- **A mockup** given by its file: the file exists in this checkout (the worktree of ` --worktree`, entered first) and its first 8 KB carry `<meta name="selo:mockup" content="validated">`. It is already validated: no question about it. A missing file or one without the mark: say which, give `/selo-flow:mockup revise {file}: {changes}` for an unmarked one, and stop before the first step.

A dirty working tree is not a blocker (**Where commits go**).

### Lane choice

No explorer when the lane is given: ` --fastlane`, ` --blueprint` or ` --until-blueprint`, or a request that carries its decisions (an orchestrator's, naming its page and its decisions, as `grill` reads it): the orchestrator places that one itself from the request and the specs it names, as **Interactive mode** step 1 does. Otherwise spawn one `Explore` subagent (`models.explorer`, description `explorer · lane {short request}`), read-only: the pages, domain sheets and components touched, any new page or entity, the estimated lines of code. Then, as the rules' **Three lanes** says:

- **Fastlane** for a fix, or a change on one page: every component behind it (an api and its front together), its domain sheets, its FRs and BRs new or changed, estimated at about 300 lines of code or less.
- **Blueprint** otherwise: a new page, a new entity, several pages, or beyond about 300 lines.

**A UX novelty**, whatever its size: a new screen, view or interaction the person will see, with product choices left open (what it shows, where, how it behaves), when the request states no decisions and gives no validated ` --mockup {file}`. It takes the blueprint lane and stops once its blueprint is committed, as ` --until-blueprint`: choices taken alone and built at once are the work most often undone. A forced ` --fastlane` wins over it; under ` --blueprint` it still applies, judged from the request.

Its reason, in one line, opens the report.

### Business questions

With `business`, once the lane is chosen (and the mockup validated, if any), before the first step: call the `selo-flow:grill` skill with the Skill tool, the request as its args, ending with ` --questions business`, and follow it here, with the person: the business questions asked, the technical ones answered alone. Its answers go with the request to the first step (a request that carries its decisions, as `grill` reads it). A request that already carries its decisions skips it, and so does a blueprint given as input (its decisions are written). With `unforeseen`, no grill here: the steps take the recommended answers, as with `none`.

With `unforeseen` or `business`, a step that meets an unforeseen business choice stops, nothing committed for that step, and its report's first line gives the question with its options. The orchestrator asks the person (the session's question tool, the recommended answer first), then runs the same step again with the answer: to the same subagent with SendMessage when it has it, else a fresh one, the answer added to its prompt as a decision. A question with no defensible answer under `none` stays a **Stop**.

### Pipeline

Every step is one call of the Agent tool: `subagent_type: general-purpose`, `run_in_background: false`, `model:` the role's model, a description starting with the role and the step (`planner · blueprint due-date`, `implementer · build due-date`). The prompt, in the caveman voice: read `${CLAUDE_PLUGIN_ROOT}/skills/{skill}/SKILL.md` and follow it as if the person had typed the prompt given, ending with ` --questions {v}`, the run's value (`none`, `unforeseen` or `business`); end with this report:

- commits made (hash, subject);
- the `Spec:` line of each;
- Business decisions (question, answer, reason), those taken during the build first;
- the number of Technical defaults;
- what was not run, and why;
- blockers and points left open.

The orchestrator never opens the files a report names, the blueprint's Progress aside. A build's review findings go to a fresh build subagent (` --review {findings}`): no implementer is left from its stages (**Blueprint lane**). A fastlane's go back to the implementer that made it, with SendMessage (loaded first when it is deferred), as the **Mockup step** does; a fresh subagent only when SendMessage is missing.

#### Fastlane

1. One subagent (`models.implementer`): `/selo-flow:fastlane {request} --questions {v}` (` --mockup {file}`, ` --single-commit`, ` --no-browser` and ` --worktree {name}` before ` --questions` when given). It codes, updates the spec, runs the full suites and the browser test, and commits; on `baseBranch` under `SELO_MODE=manual` (its `commit` is `ask`), it stops ready to commit instead: each commit's message in a code block, with its files.
2. When it says it skipped the review (no Agent tool): spawn `reviewer` (`models.reviewer`) on its work (the commits it made, or its uncommitted files when it stopped ready to commit), and on findings send them to the same implementer: `fix findings of the review of {commits or files}: {findings}`, committed as `fix({page}): review — {summary}` (even under ` --single-commit`: the review comes after its commit; ready to commit: folded into its messages, given again), its browser test again only when the fixes changed a front. Without SendMessage, one more subagent: `/selo-flow:fastlane fix findings of the review of {commits or files}: {findings} --questions {v}`.
3. **The commit yes**, when it stopped ready to commit: the relay a landing uses. The orchestrator shows each message in a code block, as the rules' **Commits** say, and commits on the person's yes, one command per commit as **Where commits go** says, with the files the report names (`git add {new files} && git commit --only -m "{subject}" -m "{body}" -- {files}`); a no or a change goes to the same implementer.

When it finds a new page or entity, or a second page (a fix may span several), the lane choice missed, it stops before committing and says so: run the blueprint lane on the same request (with its ` --mockup {file}`), and say it in the report's first line.

#### Blueprint lane

1. **Blueprint** (`models.planner`): `/selo-flow:blueprint {request} --questions {v}` (` --mockup {file}` and ` --worktree {name}` before ` --questions` when given: the blueprint cites the mockup under `## Mockup`, so the build compares with it). With `none` it runs `grill` with no question, skipped when the request already carries its decisions; with `unforeseen` the same, a business question with no recommended answer returned for the orchestrator to ask; with `business`, the request carries the answers of the **Business questions** and it runs no grill. Ends with the blueprint committed; its report gives the path and the stages. Stop here on ` --until-blueprint`, and on a UX novelty (**Lane choice**): the report then lists the Business decisions the grill took, for the person to check before any code.
2. **Build** (`models.implementer`): one fresh subagent per line of the blueprint's Progress, in order, each given only the blueprint and its line, so no context grows across the work (one implementer chaining a whole build grew from 45k to 365k tokens): `/selo-flow:build {blueprint} --stage {N} --questions {v}` for each `Stage` line, one commit each (under ` --single-commit`, none: each ticks its line); every run of this step carries ` --single-commit`, ` --no-browser`, and ` --worktree {name}` before ` --questions`, when given. Before the `Review` line, spawn `reviewer` (`models.reviewer`) on the blueprint's work, as `review` scopes it; then `/selo-flow:build {blueprint} --review {findings} --questions {v}` (` --review none` for a clean review): it fixes, runs the full suites, ticks `Review`. Then `/selo-flow:build {blueprint} --questions {v}` for `Browser test` (it only ticks `[-]` when the work changed no front, or under ` --no-browser`), and a last one for `Spec merged`, which merges the delta (in a worktree, registers the landing). The orchestrator reads Progress between runs to pick the next.

### Worktree landing

On a branch other than `baseBranch`, the last step ends with its landing registered (synced; for a blueprint, the delta merged and the full suites run again; the branch squashed into one commit, `landing.mjs add`: the rules' **Where commits go**, steps 1 to 3). The orchestrator works in the worktree, so it cannot land (the rules' **Who lands**). A commit made on the branch after that squash (a fastlane's review fix of its step 2) is folded in by the orchestrator: `git reset --soft refs/heads/{baseBranch}`, the one commit again with its message completed, then `landing.mjs add` again, so the entry's `sha` and `files` hold the run's last commit. Its report gives the landing of step 3 (the branch and its squashed commit, the decisions taken during the build first, the Business decisions, the final `Spec:` line, the commit's exact message in a code block) and says the landing is registered, then the done footer. No question and no step-4 commands, whatever `SELO_MODE` says: a session started in the base checkout lands it.

### Report

To the person, in `language.chat`, normal prose:

1. The lane and why, one line (and the switch, if any).
2. **Business decisions**, at most five, from the reports, those taken during the build first.
3. The `Spec:` lines of the run's commits, from the reports (other sessions may share the branch: no `git log` range).
4. What was not run, and why.
5. The points left open.
6. In a worktree, the landing, registered (**Worktree landing**); then the done footer, one line per commit of the run (in a worktree, the one squashed commit, `· not merged`).

After ` --until-blueprint` or a UX novelty's stop, the next prompt: `/selo-flow:pilot {blueprint} --questions {v}`, with ` --worktree {name}` before ` --questions` when the run was in a worktree (the rules' **The next steps**: the blueprint is committed on its branch alone).

### Stop

The run stops only on a real blocker reported by a subagent: a suite still red after its fix attempt, a broken build, a question with no defensible answer (under `unforeseen` or `business` a business one is asked, **Business questions**), a merge `conflict` or `missing` line, a blueprint that contradicts its Progress, a file held by another session past the five-minute wait. No second subagent on the same step.

On a stop: report the step and the error or open questions as given; revert nothing; say that `/selo-flow:pilot {blueprint} --questions {v}` resumes at Progress once the blueprint exists (a fastlane stop: the same request again, with its ` --mockup {file}`), with ` --worktree {name}` before ` --questions` when the run was in a worktree. The done footer lists the commits made before the stop; none if nothing was committed.

### Rules

- Never a question to the person but the mockup's loop, the **Business questions** and a fastlane's commit yes: every other decision belongs to a subagent.
- The hard rules hold through every subagent: never push, never run `integration_tests`.
- A report that pastes a file is summarised, never acted on line by line.
