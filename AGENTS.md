## Privacy

Everything this project publishes describes a **fictional household**: code, fixtures, docs, commit messages, issues and comments, research notes, and the deployed site. A real household's details exist only in its own browser at runtime.

- **Write** generic capabilities ("supports a mortgage"), the jurisdiction (Canada, BC), and invented example figures.
- **Never write** a real person's name, age, employer, pension plan, balance, income, spending, property value or personal date. This covers the owners and anyone whose planner inspired this one.
- Real details learned in a conversation or from a local file stay in that conversation.

## Commits

Write commit messages as Conventional Commits: `type(scope): summary`, the summary imperative and starting lowercase, the scope optional and one lowercase word (`docs(glossary): add household link`).

## Writing

Only these are written in ASD-STE100 Simplified Technical English, with the terms in `GLOSSARY.md`:

- the prose in issue and pull request bodies, and in comments on them
- new text in ADRs and research primers
- questions that ask the owner for a decision

Everything else keeps its usual style. Code review leaves STE100 out of its findings.

## Coding standards

Reviewers read all of `docs/agents/coding-standards.md` before they start. Authors look up a section when a question comes up, and don't wait for one in three cases:

- Before writing an engine rule, a yearly figure or a test's reference value, read the standards' Sources section.
- Before changing `package.json`, read the standards' Dependency versions section.
- Before writing on-screen text, read `docs/agents/ui-copy.md`.

The other sections of the standards cover names, modules and imports, order within a file, tests, styling and comments.

## Pull requests

Claim an issue before writing code for it. If `gh issue view <n> --json title,body,assignees,comments` lists any assignee, the issue is taken: stop and ask the owner. Otherwise make `gh issue edit <n> --add-assignee @me` the session's first write. Every session acts as the owner's GitHub account, so an assignee that is that account still means taken.

An issue is done when its pull request is open. Rebase onto `origin/main`, rename a worktree's `worktree-<name>` branch to the pull request's name (`git branch -m <name>`), and push it: the pre-push hook runs `npm run check`, every gate but the e2e tests, which CI runs, and refuses the push if one fails. Then open the pull request with `Closes #<n>`. The owner reviews and merges.

When an issue will run past about 400 lines, count its ideas before writing code: a rule with its tests is one idea, and so is a rename across many files. Work with more than one goes up as a `gh stack`: build one layer per idea, in order, each passing `npm run check` and giving every export it adds a caller in the app, and run the `mattpocock-skills:code-review` skill on each layer against the one below it.

Before the review of a branch that changes the engine, run `npm run mutate`. It makes small breaks in the engine lines the branch changed, and lists the breaks no test catches. When the branch changed only a test, or part of an expression that runs over several lines, name the engine file to break the whole of it: `npm run mutate -- <file>`. It skips code that runs only as a file loads, such as a table or a schema, so check that code's tests by reading them. It never changes a number or removes a function call, so break those by hand. Write the missing test, or leave a break that changes no result, such as `<=` for `<` where both give the same figure.

Act on every finding the `mattpocock-skills:code-review` skill reports, judgement calls included, before opening the pull request. Brief the reviewers to report a finding that disputes the issue, marked as such: a reviewer told to skip the issue's choices hid a repeated pattern the owner then found. Fix a finding whose fix stays in code the change already touches, however small the gain: the owner has overruled most findings declined as not worth it, and fixing one found a bug. A finding you think is mistaken, one whose fix reaches code the change doesn't touch, one that disputes a choice the issue made, or a name the reviewer couldn't improve goes to the owner in the message that hands over the open pull request, with the code left as it is until they answer. If no fix you try passes `npm run check`, decline the finding with a line at hand-over, not a question. A private name or a code sample in the issue isn't a choice the issue made: rename it or depart from it, and say so at hand-over. A name nobody can improve is a design question, not a naming one.

A leftover use of a word the change renames or narrows counts as code the change touches, wherever it is. So does a sentence, wherever it is, that the change makes untrue or misleading. Fix either without asking, test names included, even when the issue says existing tests pass unchanged.

Answer a review in one round: act on or reply to every comment, then run the `mattpocock-skills:code-review` skill's Standards axis on the new commits before pushing them. Fixes for the skill's own findings, before the pull request opens or after, go up without another review. Push the fixes as new commits on top of the reviewed ones, so the owner reviews only what changed; squash-merging tidies them up. Once a branch is pushed, bring in the one below it with a merge commit. When a stack's layer merges, GitHub rebases the layers above it, so merge main into the next layer only if GitHub couldn't. A force-push needs the owner's approval each time.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for gartholomew/retirement-planning, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Uses the five default triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
