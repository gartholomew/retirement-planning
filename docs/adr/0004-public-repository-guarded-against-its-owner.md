# The repository is public, and `main` is guarded against the owner's own account

The repository is public, to show the project, with its whole history: issues, pull requests and research branches. The code is under the MIT licence. The copyright line names the GitHub account rather than a person, following the privacy rule in `AGENTS.md`. Only collaborators can open issues and pull requests.

Being public also lets GitHub Free apply a ruleset to `main`. Changes arrive only by pull request, with 0 approvals. `check`, `image` and `title` must pass. Force pushes and deleting `main` are blocked, and merges are squash only. Nobody can bypass it. Every agent session acts as the owner's account, so a bypass for the owner would be a bypass for every agent. 0 approvals is the only number that works, since GitHub won't let an account approve its own pull request.

That leaves merging unguarded. Deny rules in `.claude/settings.json` stop agents running `gh pr merge` or pushing to `main`.

## Considered options

- **A fresh public repository holding only `main`:** a clean start, but it loses the issue and pull request trail that shows how the project was built.
- **Staying private on GitHub Pro:** rulesets without going public, at a monthly cost.
- **No licence:** the code could be read but not reused, and nothing would say it comes "as is".
- **GitHub's temporary interaction limit:** it would also stop strangers commenting, but it lapses within six months.

## Consequences

- The ruleset stops accidents, not misuse. An agent acting as the owner's account could edit it, and the deny rules match only the commands Claude usually writes.
- A rare job that must push to `main`, such as a history rewrite, means the owner switches the ruleset off by hand, then on again.
- Strangers can still comment on existing issues and pull requests.
- A copy taken while the code is under MIT stays under MIT, even if the licence changes later.
- The privacy check blocks when its denylist is missing, so a new machine or cloud session creates one before it can publish anything.

Decided in [Go public: open the repo and the planner](https://github.com/gartholomew/retirement-planning/issues/199).
