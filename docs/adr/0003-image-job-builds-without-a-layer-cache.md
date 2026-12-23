---
status: superseded by ADR-0007
---

# The image job builds without a layer cache, on Playwright's default workers

CI's image job builds the image with a plain `docker build` that starts from nothing, and runs the e2e tests on Playwright's default number of workers. It usually takes ~130s: ~50s to build and ~50s to test. Three speed-ups were tried on real CI runs, and none made the job faster. A local benchmark predicted one of them would help, so a speed-up counts only once CI runs show it.

## Considered options

- **Docker's layer cache, stored in GitHub's cache:** with a new commit and the same lockfile, the build still took 49s. Restoring the cached packages took 17s instead of `npm ci`'s 35s, but copying the source and building the site slowed down by about as much. Each lockfile change also adds ~50s to write the cache.
- **`docker/build-push-action`, with its own BuildKit builder and the same cache:** with a new commit and the same lockfile, the build took 36–43s, but starting the builder costs ~17s on every run, so the job took 135–141s. Restoring the packages still took ~19s. Storing the cache as zstd instead of gzip didn't change that: writing the files to disk is the slow part, not decompressing them. A run that missed the cache took 192s.
- **2 Playwright workers instead of 1:** CI's runner has 2 cores, and Playwright's default of half the cores runs 1 worker. On 2 cores locally, 2 workers cut the tests from ~53s to ~41s. On CI they took 44–61s, against 39–62s for 1 worker.

## Consequences

- Two speed-ups are left untried. Installing the browsers takes ~36s alongside the build, so it becomes the slowest step once the build gets faster than that. Building the site on the runner and copying it into the image saves at most ~14s, but the Dockerfile would no longer build the site by itself.

Measured in [#185](https://github.com/gartholomew/retirement-planning/pull/185) and [#186](https://github.com/gartholomew/retirement-planning/pull/186).
