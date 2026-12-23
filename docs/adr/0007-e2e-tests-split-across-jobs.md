# The e2e tests are split across jobs, all on one built image

A pull request's checks should finish within 4 minutes of the push, and stay there as new screens add e2e tests. In December 2026 they took 6 to 9 minutes, 5 to 8 of them in the e2e tests. So one job builds the image, and four jobs test that same image side by side, one per Playwright project: Chromium and Firefox, each at desktop and phone size. Each has 2 Playwright workers and runs tests from the same file side by side. A last job, `image`, passes only if they all did, or if the pull request changes nothing the image is built from. So the ruleset on `main` still requires just that one name. The image still builds without a layer cache.

An e2e job whose tests take over 2.5 minutes puts a warning on the pull request. **Answer the warning by splitting the slowest job again**, such as with Playwright's `--shard`. It's a warning and not a failure, because identical runs differ by up to a third: some of GitHub's runners are slower than others.

This replaces [ADR 0003](0003-image-job-builds-without-a-layer-cache.md), whose runners had 2 cores. A public repository's have 4.

## Considered options

The times for split jobs already include the other speed-ups: browsers installed without Ubuntu's packages, animations finished at once, and setup reused between tests.

- **4 workers in one job:** the whole suite took 370s and 376s, against 355s to 482s with 2 workers, and a test failed in both runs. Running tests from the same file side by side as well brought it to 283s to 333s, still too slow for one job.
- **4 workers in each split job:** the Firefox tests took 92s and 130s, against 128s with 2 workers. That gains too little for the added load.
- **Three jobs, with Chromium's two sizes in one:** Chromium's tests took 137s to 187s and usually finished last, and four runs of the checks took 236s to 296s.
- **Two jobs, one per browser:** Firefox at both sizes took 241s and 254s with 4 workers, over the 4 minutes by themselves.
- **No trace for each test:** 348s and 368s, against 355s to 482s with one. The gain is unclear, and a failure then has no trace to read.
- **Docker's layer cache:** ADR 0003 measured it. Restoring the cached packages took half as long as installing them, but later steps slowed down by about as much. The build takes about 35s.

## Consequences

- Each e2e job spends 19s to 43s on everything but its tests, so each split gains less than the one before.
- A new project in `playwright.config.ts` runs on CI only if a job in `ci.yml` names it.

Measured in [#320](https://github.com/gartholomew/retirement-planning/pull/320), and the three jobs in [#333](https://github.com/gartholomew/retirement-planning/pull/333) and [#334](https://github.com/gartholomew/retirement-planning/pull/334).
