# Research primers

How a research agent answers a domain question that feeds a decision ticket with a **primer**: a Markdown file for the owner, on a throwaway branch. The brief supplies the question; everything else is here. A one-off question, about tooling for example, gets a plain report instead, with no branch.

## Writing a brief

A brief names:

- the question, and the ticket whose decision it feeds;
- what is already decided that the answer must fit, linking those tickets (the map's Decisions so far indexes them);
- the options to compare at minimum, and the criteria to judge them on;
- the primer's `<name>`, which names both the file and the branch;
- any sibling agents running alongside, so each notes interactions and leaves the other's topic to it.

Start each research agent in its own worktree.

## Steps

1. Read `AGENTS.md`, whose Privacy section binds every file, commit and branch you write, then the tickets the brief links.
2. Call the Skill tool with `research` and follow its method, doing the reading yourself: you are the background agent it describes.
3. Branch `research/<name>` from `origin/main`. Keep scratch files in `<name>/` inside your scratchpad, since sibling agents share it.
4. Write `docs/research/<name>.md`. Commit and push (`git push -u origin research/<name>`) as soon as the draft covers most of the brief, then push after each addition: a usage limit can stop you at any moment, and only pushed work survives. Open no pull request; the branch is never merged.
5. You are done when every option and criterion in the brief is either covered or listed under "Not verified", and your last commit is pushed.
6. Reply in under 450 words: the findings, the comparison in brief, your recommendation, the primer's URL (`https://github.com/gartholomew/retirement-planning/blob/research/<name>/docs/research/<name>.md`), and what you could not verify.

## The primer

- Opens with a short numbered findings list, then a side-by-side comparison table when options are compared, then a recommendation for this project with reasons, then the details.
- Defines each term on first use: the owner is new to the domain.
- Cites primary sources inline (specs, official docs, source code, release notes, the npm registry, CRA and Service Canada pages) ahead of any write-up of them.
- Checks current versions and status against those sources, and states the date they were checked and the tax year any figures apply to.
- Measures what can be measured (sizes, package counts, timings) and says how.
- Uses invented example figures only.
