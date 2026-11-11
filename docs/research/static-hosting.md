# $0 static hosting for a private repo

Research primer for ticket #11 on the v1 spec map (#1). It covers hosts that can serve the planner, a static site built from a private GitHub repository owned by a personal account, for $0 a month. No tax year applies: every figure is a vendor limit as of the date it was checked. Pages were checked on 2026-11-10 (GitHub Pages limits, GitHub plans, GitHub Actions billing) and 2026-11-11 (everything else). Free tiers change often, so re-check any limit that a decision depends on.

## Findings

1. **GitHub Pages cannot publish from a private repo on GitHub Free.** Pages works from public repos on Free and from private repos on GitHub Pro. A site published from a private repo is still public on the internet, because access-controlled Pages needs an organization on GitHub Enterprise Cloud. GitHub Pages has no per-pull-request previews: the `preview` input of `actions/deploy-pages` is labelled alpha and "not available to the public".
2. **Cloudflare, Netlify, Vercel, Firebase and Azure Static Web Apps can all deploy a private personal-account repo at $0.** Each uses a GitHub App integration or a GitHub Actions workflow, and none of them needs the GitHub plan to change. Render probably can too, but the pages I read do not say so. The Free/Pro difference only matters for GitHub Pages, for branch protection on the private repo, and for GitHub Actions compute: $12 a month of included compute on Free and $18 on Pro, which is about 2,000 and 3,000 Linux minutes at $0.006 a minute.
3. **Every host with free pull-request previews makes them public by default**, at a hard-to-guess URL. Four of them can lock previews down at $0. Cloudflare can put Cloudflare Access in front of Pages previews, Workers Previews, or the whole site. Vercel's Standard Protection, which requires a Vercel login, covers previews on every plan. A private Netlify project hides previews too, but on Free only the team owner can see it. Azure says plainly that its staged versions are open to anyone with the URL.
4. **Four hosts can restrict the production site to named people at $0, each with a catch.**
   - Cloudflare Access, part of Cloudflare's Zero Trust product, asks for payment details at sign-up even on the Free plan, and I could not confirm its free seat count on a Cloudflare page.
   - Vercel's "All Deployments" protection is listed for all plans, but a Hobby account can grant access to only one external user and create only one shareable link.
   - Azure Static Web Apps Free allows 25 custom-role invitations, using the GitHub or Microsoft sign-in that comes built in.
   - GitLab Pages access control is free, but GitLab's pull mirroring from GitHub is a Premium feature.

   Netlify (Credit Pro) and Vercel (a Pro add-on) put password protection behind a paid plan.
5. **Free-tier limits are far above what a two-person household would use.** Cloudflare Pages allows 500 builds a month, 20,000 files and unlimited previews, and static-asset requests on Workers are "free and unlimited". Vercel Hobby includes 100 GB of transfer and 100 deployments a day. GitHub Pages has a soft limit of 100 GB of bandwidth a month and a 1 GB site cap. The one tier that a busy month could exhaust is Netlify Free. It gives 300 credits a month, and each production deploy costs 15 of them. When the credits run out, every project on the account is paused until the next cycle. Previews cost 0 credits.
6. **Vercel's terms let it use Hobby-plan content to train AI models and share it with third parties.** The terms (last updated 2026-10-19) also say "You may opt-out of Model Training at any time by adjusting your Team account settings", but they do not make clear whether Hobby accounts get that opt-out. I found no comparable clause in Netlify's or Cloudflare's subscription terms.
7. **None of the hosts adds analytics to production by default.** Cloudflare Web Analytics, Vercel Web Analytics and Netlify's analytics are all opt-in. Two hosts add a feedback toolbar to previews by default, and both let you turn it off: Netlify (the Netlify Drawer) and Vercel (the Vercel Toolbar). Cloudflare turns Email Address Obfuscation on automatically for a domain added to Cloudflare, and it adds an `email-decode.min.js` script to any page that contains an email address. Every host processes visitor IP addresses. GitHub's documentation says so most plainly: Pages logs and stores each visitor's IP address "for security purposes".
8. **Making the repo public exposes more than the code.** It exposes the full git history on every pushed branch, including the `research/*` branches. It exposes every commit's author name, email address and timestamp, with the time-zone offset. It also exposes every issue and pull-request comment along with its edit history, plus the Actions history and logs. Changing the commit email address affects future commits only. Forks made while the repo is public stay public if it later goes private again. Even after a history rewrite, removed commits can still be reached through forks, cached views and pull-request refs.

## Candidates

The ticket names GitHub Pages, Cloudflare Pages, Netlify and Vercel. I added Cloudflare Workers static assets, Azure Static Web Apps, Firebase Hosting, Render and GitLab Pages. Each of them documents a $0 tier for static sites and a deploy path from GitHub. I left out hosts that need a paid plan or credit after a trial, and hosts without a documented GitHub deploy path.

Some terms used below:

- A **preview deployment** is a temporary copy of the site, built from a branch or pull request so that the change can be seen before merging.
- An **apex domain** is a bare domain such as `example.com`, as opposed to a subdomain such as `plan.example.com`.
- **Cloudflare Access** is Cloudflare's sign-in gate for websites, sold within Cloudflare One, its Zero Trust product.

### Summary table

The table records what each host offers at $0, as documented on the date checked. Detail and sources follow in the sections below it.

| Host | Private personal repo at $0 | Headline free limits | PR previews at $0 | Previews public? | Restrict production at $0 |
|---|---|---|---|---|---|
| GitHub Pages | No on Free (repo must be public); yes on Pro | 1 GB site, 100 GB/month soft bandwidth, 10 builds/hour soft (not for Actions workflows) | None (alpha only) | n/a | No (Enterprise Cloud only) |
| Cloudflare Pages | Yes (GitHub app) | 500 builds/month, 1 concurrent, 20,000 files, 25 MiB/file, 100 custom domains | Yes, unlimited | Yes by default; Access can gate them | Cloudflare Access (Zero Trust Free) |
| Cloudflare Workers + static assets | Yes (Workers Builds) | Static asset requests free and unlimited; 3,000 build minutes/month; 100 Previews per Worker | Yes (`wrangler preview`), PR comment | Yes by default; Access can gate them | Cloudflare Access |
| Netlify (credit-based Free) | Yes (private *organization* repos need Pro) | 300 credits/month; production deploy 15 credits; 20 credits/GB; 2 credits/10k requests | Yes, unlimited, 0 credits | Yes, unless the project is private (owner-only on Free) | Private project, but only the owner can view on Free |
| Vercel Hobby | Yes | 100 GB transfer, 1M CDN requests, 100 deployments/day, non-commercial only | Yes, PR comment | Not if Standard Protection is on (Vercel login) | Vercel Authentication: owner plus one external user |
| Azure Static Web Apps Free | Yes (GitHub Actions workflow) | 100 GB/month, 250 MB/app, 3 preview environments, 2 custom domains | Yes, 3 at a time | Yes ("Anyone can access the staged versions") | Built-in GitHub/Entra sign-in plus 25 role invitations |
| Firebase Hosting (Spark) | Yes (GitHub Action) | 10 GB storage, 10 GB/month transfer | Yes (preview channels), PR comment | Yes ("anyone who knows the URL") | None documented |
| Render | Likely (links a Git repo); private repos not addressed on the pages read | 5 GB/month bandwidth on the Hobby workspace | Yes, free for a free static site | Not stated; `noindex` header set | None documented |
| GitLab Pages | Only if the code is in GitLab (pull mirroring is Premium) | 400 compute minutes/month; 5 users per private namespace | No (parallel deployments are Premium) | n/a | Yes: "Only project members" (Free tier) |

### GitHub Pages

**Plan gating.** GitHub's Pages articles all carry the same availability statement: "GitHub Pages is available in public repositories with GitHub Free and GitHub Free for organizations, and in public and private repositories with GitHub Pro, GitHub Team, GitHub Enterprise Cloud, and GitHub Enterprise Server" ([custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)). The plans page lists Pages under Free only "in public repositories", and lists it with Pro's private-repository tools ([GitHub's plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)). Publishing from a private repo does not make the site private: "GitHub Pages sites are publicly available on the internet, even if the repository for the site is private" ([securing with HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)). Private visibility requires that "your organization must use GitHub Enterprise Cloud". When it is used, only people with read access to the repo can open the site ([changing visibility](https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site)).

So on GitHub Free there are three $0 routes:

- Make the repo public.
- Use a separate public repo that holds only the built site and is published by a workflow in the private repo. This rests on two facts: Pages works for public repos on Free, and Pages can publish from a branch ([publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)). GitHub does not document this as a named pattern; it is my inference from those two facts.
- Use another host.

The price of GitHub Pro was not shown on GitHub's public pricing page when I checked. That page lists Free, Team ($4 per user per month) and Enterprise ($21) ([pricing](https://github.com/pricing)).

**Limits.** These are quoted from [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits):

- The source repo has a recommended limit of 1 GB, and the published site "may be no larger than 1 GB".
- Deployments time out after 10 minutes.
- Bandwidth has a soft limit of 100 GB a month.
- Builds have a soft limit of 10 an hour. That limit "does not apply if you build and publish your site with a custom GitHub Actions workflow".
- HTTP 429 is returned when rate limits apply.

**Deploy path.** Pages publishes either from a branch or from a GitHub Actions workflow ([publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)). A workflow job needs the `pages: write` and `id-token: write` permissions and targets the `github-pages` environment, which can carry deployment protection rules ([custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)).

Standard GitHub-hosted runners are free in public repos. Private repos draw on the account's included compute: $12 a month on Free and $18 on Pro, expressed "as a monetary amount, not a fixed number of minutes". A 2-core Linux runner costs $0.006 a minute. With no payment method on file, "usage is blocked once you consume the included compute usage", so a free account cannot be billed by surprise ([Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)). GitHub's pricing page states the same allowances as 2,000 and 3,000 CI/CD minutes a month ([pricing](https://github.com/pricing)). As an invented example, a build-and-deploy workflow taking 2 minutes, run 100 times a month, would use 200 of the 2,000 minutes.

**Previews.** GitHub Pages has no documented per-pull-request preview. The deploy action has a `preview` input with the note: "This feature is only in alpha currently and is not available to the public!" ([actions/deploy-pages action.yml](https://github.com/actions/deploy-pages/blob/main/action.yml)). A team that wants previews while hosting production on Pages would have to send previews to another host.

**Custom domains and HTTPS.** "All GitHub Pages sites, including sites that are correctly configured with a custom domain, support HTTPS and HTTPS enforcement." The full domain name must be under 64 characters for the certificate to be issued ([securing with HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)).

**Logging and injection.** "When a GitHub Pages site is visited, the visitor's IP address is logged and stored for security purposes, regardless of whether the visitor has signed into GitHub or not" ([about Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages)). The Pages documentation describes no analytics product and no script injection.

**Terms.** Pages is "not intended for or allowed to be used as a free web-hosting service" for running an online business, e-commerce or commercial SaaS. Pages sites "shouldn't be used for sensitive transactions like sending passwords or credit card numbers" ([limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). A personal planner with no data collection is outside both restrictions.

### Cloudflare Pages

**Limits.** These are quoted from [Pages limits](https://developers.cloudflare.com/pages/platform/limits/), page dated 2026-09-05:

- 1 build at a time and 500 builds a month on Free; builds time out after 20 minutes.
- 100 custom domains per project.
- Up to 20,000 files, with a 25 MiB maximum per file.
- "An unlimited number of preview deployments".
- 100 projects per account.
- Unlimited dashboard users.

Static asset requests are free and unmetered. Cloudflare's migration guide says "Like Pages, requests for static assets on Workers are free" ([migrate from Pages](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)).

**Deploy path.** Cloudflare's GitHub integration needs the "Cloudflare Workers & Pages" GitHub App installed on the account that owns the repo, plus an authorization by the user. It reports builds as GitHub check runs ([GitHub integration](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)). Builds run on Cloudflare's own build system and count against the 500 builds a month, not against GitHub Actions compute.

**Previews.** "Every time you open a new pull request on your GitHub repository, Cloudflare Pages will create a unique preview URL." This happens only for pull requests from the repo itself, not from forks. Each deployment gets a hash URL such as `<hash>.<project>.pages.dev`, and each branch also gets an alias such as `<branch>.<project>.pages.dev`. Previews carry an `X-Robots-Tag: noindex` header by default ([preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/)).

**Are previews public?** Yes, by default: "By default, these deployment URLs are public. Enabling the access policy will restrict viewing project deployments to your Cloudflare account." A project setting ("Enable access policy") puts previews behind Cloudflare Access ([preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/)). Extending Access to the `*.pages.dev` production domain is a documented manual step ([known issues](https://developers.cloudflare.com/pages/platform/known-issues/)).

**Custom domains and HTTPS.** A subdomain can point to Pages with a CNAME record from any DNS provider. An apex domain requires adding the domain to Cloudflare as a zone and moving its nameservers ([custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)). A custom domain cannot be added while an Access policy is already enabled on it ([known issues](https://developers.cloudflare.com/pages/platform/known-issues/)).

**Logging and injection.** Web Analytics is opt-in: once you enable it, "Cloudflare will automatically add the JavaScript snippet to your Pages site on the next deployment" ([Pages Web Analytics](https://developers.cloudflare.com/pages/how-to/web-analytics/)). Email Address Obfuscation is a separate concern: "Cloudflare enables email address obfuscation automatically when you sign up". When it rewrites an address, it "injects a small decode script (`email-decode.min.js`)", and it can be turned off in the dashboard ([Email Address Obfuscation](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/)). It is a setting on Cloudflare zones. My reading, which the documentation does not state, is that it matters only for a custom domain whose DNS is on Cloudflare, and only for pages that contain an email address. Cloudflare's privacy policy says it processes data about End Users (visitors to customers' sites), and that this "may include but is not limited to IP addresses, traffic routing data" ([privacy policy](https://www.cloudflare.com/privacypolicy/)).

**Pages compared with Workers.** Cloudflare publishes a migration guide from Pages to Workers. It says Workers has "a distinctly broader set of features" and keeps the same cost structure for static assets ([migrate from Pages](https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/)). I found no statement that Pages is deprecated.

### Cloudflare Workers with static assets

On Workers Free, the 100,000 requests a day apply to Worker invocations. "Requests to static assets are free and unlimited" ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)). Workers Builds, Cloudflare's Git-connected CI for Workers, gives 3,000 build minutes a month on Free, with 1 concurrent build and a 20-minute timeout ([Builds limits](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/)).

On a pull request, Workers Builds posts a comment with the build status and a Preview URL for builds that run `wrangler preview`. Later pushes update the same URL ([Workers Builds GitHub integration](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/github-integration/)). Previews (page dated 2026-09-24) allow 100 per Worker on Free. When the limit is reached, the least recently deployed Preview is deleted. "Preview URLs are public by default. Use Cloudflare Access to require sign-in." The `workers.dev` preview URL carries `X-Robots-Tag: noindex` ([Previews](https://developers.cloudflare.com/workers/previews/)).

The Workers dashboard can turn on Access for previews only or for all traffic, either for one Worker or for every Worker on the account ([Workers and Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)). Cloudflare recommends running production on a route or custom domain rather than on `workers.dev` ([workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)).

### Netlify

**Pricing model.** Netlify moved new accounts to credit-based plans on 2025-09-04. Accounts created before then stay on Legacy plans unless they switch, and a switch "is permanent and irreversible" ([billing FAQ](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/)). The Free plan is "$0 forever" with "300 credit limit" and "Unlimited deploy previews". "Private organization repos" is listed as a Pro feature ($20 a month), which implies that private repos owned by a personal account work on Free ([pricing](https://www.netlify.com/pricing/)).

Credits are charged as follows ([billing FAQ](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/)):

- 15 credits per production deploy.
- 20 credits per GB of bandwidth.
- 2 credits per 10,000 web requests.
- Deploy Previews and branch deploys cost 0 credits, as do failed deploys and rollbacks ([how credits work](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)).

As an invented example: 12 production deploys (180 credits), 4 GB of transfer (80 credits) and 100,000 requests (20 credits) would use 280 of the 300 credits. When credits run out, "all of your web projects (sites/apps) are paused and visitors … will find a `Site not available` page". A Free account then waits for the next cycle or upgrades ([billing FAQ](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/)).

**Previews.** Netlify builds Deploy Previews for pull requests by default, at URLs that contain `deploy-preview-` and the PR number. It adds `X-Robots-Tag: noindex` to them, but warns that this "is not a guarantee" ([deploy overview](https://docs.netlify.com/deploy/deploy-overview/)).

**Are previews public?** Yes, unless the project is private. On credit-based plans, a project can be made private for production and previews separately. "On a Free and Personal plan, private projects can only be seen by the Team Owner." On Pro, unlimited team members can view ([protect deploys](https://docs.netlify.com/deploy/protect-deploys/)). Password protection is a Credit Pro feature ([billing FAQ](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/)). The billing FAQ says "With any plan, you can add unlimited free Reviewer roles". The roles page contradicts it: on credit plans, "you must have a Pro plan or higher to invite someone with the Reviewer role" ([roles and permissions](https://docs.netlify.com/manage/accounts-and-billing/team-management/roles-and-permissions/)).

**Custom domains and HTTPS.** "Netlify offers free HTTPS on all sites, including automatic certificate creation and renewal" ([HTTPS](https://docs.netlify.com/manage/domains/secure-domains-with-https/https-ssl/)).

**Injection and logging.** "By default, the Netlify Drawer is enabled for Deploy Previews". The Drawer is a feedback toolbar, and it can be turned off per project for Deploy Previews and branch deploys ([Netlify Drawer](https://docs.netlify.com/deploy/review-deploys/netlify-drawer-for-feedback/overview/)). Analytics and observability are paid features: "1-day observability" on Personal and "30-day analytics & metrics" on Pro ([pricing](https://www.netlify.com/pricing/)). Netlify's privacy policy says it collects IP address, browser and device data "when you access and use our Services" ([privacy](https://www.netlify.com/privacy/)). Deploy logs for a site linked to a private repo are visible to all site members ([deploy overview](https://docs.netlify.com/deploy/deploy-overview/)).

### Vercel (Hobby)

**Terms.** "You shall only use the Services under a Hobby plan for your personal or non-commercial use" ([terms](https://vercel.com/legal/terms), last updated 2026-10-19). Commercial use means "any Deployment that is used for the purpose of financial gain", such as taking payments or showing ads ([fair use](https://vercel.com/docs/limits/fair-use-guidelines)). The same terms grant Vercel a licence to Your Content (the code and other material a user submits). They add: "if you are on a Hobby plan or trial Pro plan, you agree that we may use Your Content to train our artificial intelligence ('AI') and machine learning models, and we may share Your Content with third parties for the purpose of developing and improving their products". An opt-out "by adjusting your Team account settings" is mentioned straight after the sentence about paid Pro plans ([terms](https://vercel.com/legal/terms)).

**Limits.** Hobby includes the following each month ([Hobby plan](https://vercel.com/docs/plans/hobby)):

- 100 GB of Fast Data Transfer.
- 1,000,000 CDN requests.
- 50,000 Web Analytics events.

Past a limit, "you will have to wait until 30 days have passed before you can use the feature again". Hobby allows 100 deployments a day and 50 domains per project, and serving static files "is not classed as a build" ([limits](https://vercel.com/docs/limits)).

**Deploy path and previews.** Vercel for GitHub deploys every push. "The latest push to any pull request will automatically be made available at a unique preview URL", posted as a comment on the pull request. Pull requests from forks need authorization ([Vercel for GitHub](https://vercel.com/docs/git/vercel-for-github)).

**Are previews public?** That depends on Deployment Protection ([Deployment Protection](https://vercel.com/docs/deployment-protection)). "Standard Protection is available on all plans" and "protects all domains except production domains". "Protecting all deployments is available on all plans", and it covers the production domain too. Password Protection is "Available on Pro for $20 per month per protected project … Not available on Hobby".

Vercel Authentication, the login-based method, is available on all plans. Viewers must be logged-in team or project members, Vercel users who have been granted access, or holders of a Shareable Link. On Hobby, "Those on the Hobby plan can only have one external user per account" ([Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication)), and "Developers on the hobby plan can only create one shareable link in total per account" ([Shareable Links](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links)). I did not find a statement of whether protection is on by default for new Hobby projects.

**Injection and logging.** "The Vercel Toolbar is enabled by default for all preview deployments". It can be turned off for a team, a project or a session, and it is off in production unless added ([Vercel Toolbar](https://vercel.com/docs/vercel-toolbar)). Web Analytics needs to be enabled in the dashboard and the `@vercel/analytics` package added to the app ([Web Analytics quickstart](https://vercel.com/docs/analytics/quickstart)). Vercel's privacy notice treats the site owner as the data controller for its End Users, meaning the site's visitors ([privacy notice](https://vercel.com/legal/privacy-policy)).

### Azure Static Web Apps (Free)

The Free plan is labelled "For personal projects". It includes GitHub integration, free auto-renewing SSL, 3 staging environments, 250 MB per app, 2 custom domains, and "Preconfigured" authentication providers. There is no SLA ([plans](https://learn.microsoft.com/en-us/azure/static-web-apps/plans)). Quotas on Free are 100 GB of included bandwidth a month with overage "Unavailable", 3 preview environments, 15,000 files, and "Authorization (custom roles) via invitations: 25" ([quotas](https://learn.microsoft.com/en-us/azure/static-web-apps/quotas)).

Sign-in with GitHub and Microsoft Entra ID needs no configuration, and "All features listed in this article are available in all Static Web Apps plans" ([authentication and authorization](https://learn.microsoft.com/en-us/azure/static-web-apps/authentication-authorization)). Built-in sign-in plus invitation-based roles is how a Free site can be limited to invited people. The route rules that enforce a role sit in `staticwebapp.config.json`. I did not re-read Microsoft's route-rule page for this primer.

Preview environments are created per pull request, but "Anyone can access the staged versions of your application via their URL, even if your GitHub repo is private" ([pull request environments](https://learn.microsoft.com/en-us/azure/static-web-apps/review-publish-pull-requests)). Password protection is a preview feature that needs the Standard plan ([password protection](https://learn.microsoft.com/en-us/azure/static-web-apps/password-protection)). Deploys run as a GitHub Actions workflow, so in a private repo they use the account's Actions compute.

### Firebase Hosting (Spark)

Hosting storage is free up to 10 GB, and data transfer is free up to 10 GB a month. Past the transfer limit there is "a short grace period but then your sites will be disabled" ([usage and quotas](https://firebase.google.com/docs/hosting/usage-quotas-pricing)). Firebase's GitHub Action "Creates a new preview channel (and its associated preview URL) for every PR" and comments the URL on the pull request ([GitHub integration](https://firebase.google.com/docs/hosting/github-integration)). Preview URLs "are public. So, anyone who knows the URL can access it" ([preview channels](https://firebase.google.com/docs/hosting/test-preview-deploy)). The pages I read document no access control for Hosting.

### Render

"Static sites are fast and free to deploy" ([static sites](https://render.com/docs/static-sites)). They count against the workspace's included bandwidth, which is 5 GB a month on the Hobby workspace ([pricing](https://render.com/pricing)). "If your base service is a free static site, its PR previews are also free", and Render sets `X-Robots-Tag: noindex` on all preview instances ([service previews](https://render.com/docs/service-previews)). I found no access control for static sites at $0.

### GitLab Pages

GitLab Pages access control is available on the Free tier. A project can be set so that "Only project members can browse the website" ([Pages access control](https://docs.gitlab.com/user/project/pages/pages_access_control/)). The catch is getting the code there. Pull mirroring from GitHub is Premium or Ultimate ([pull mirroring](https://docs.gitlab.com/user/project/repository/mirror/pull/)), so the code would need either a push from a GitHub workflow or a move to GitLab. Pages previews ("parallel deployments") are Premium ([parallel deployments](https://docs.gitlab.com/user/project/pages/parallel_deployments/)). Free namespaces get 400 compute minutes a month ([compute minutes](https://docs.gitlab.com/ci/pipelines/compute_minutes/)), and private namespaces are limited to five users ([free user limit](https://docs.gitlab.com/user/free_user_limit/)).

## Restricting access

Real household data never reaches the host. Under the map's fixed points and the AGENTS.md privacy rule, the household profile exists only in the browser at runtime. Restricting access therefore protects the planner's code and interface, not anyone's numbers. Any file a host serves to the public can be downloaded in full, including the JavaScript bundle and any source maps that are published.

These are the $0 options, best documented first:

1. **Cloudflare Access** in front of Pages or Workers can cover previews only, or previews and production, using an email or identity-provider login. Onboarding to Zero Trust requires a plan choice and payment details: "If you chose the Zero Trust Free plan, this step is still needed but you will not be charged" ([Zero Trust setup](https://developers.cloudflare.com/cloudflare-one/setup/)). Each person who authenticates takes up a seat ([seat management](https://developers.cloudflare.com/cloudflare-one/team-and-resources/users/seat-management/)). The plans page renders client-side, and I could not read the free seat count from it. Cloudflare's marketing has commonly cited 50 users, but that is unverified.
2. **Vercel Authentication** with "All Deployments" is available on all plans. Hobby limits it to the owner plus one external user granted through an access request, plus a single shareable link. Access granted through a request lets the user "view the latest deployment from a specific branch" ([Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication)).
3. **Azure Static Web Apps** offers built-in GitHub or Entra sign-in with up to 25 invitation-based roles on Free ([quotas](https://learn.microsoft.com/en-us/azure/static-web-apps/quotas)). Its preview environments remain public.
4. **GitLab Pages**, set to "Only project members", is free, provided the code is on GitLab.
5. **Client-side encryption on any host.** StatiCrypt, an open-source tool, encrypts an HTML file with AES-256 and serves a password prompt that decrypts it in the browser. Its README warns that "brute-force/dictionary attacks would be easy to do at a fast pace: use a long, unusual password" ([StatiCrypt README](https://github.com/robinmoisson/staticrypt)). The README describes encrypting an HTML file. My inference is that separate JS or CSS files would stay readable unless they are inlined into it.
6. **Obscurity only.** Every host's preview URLs carry a random hash, and several add `noindex` headers. Netlify notes that `noindex` "is not a guarantee" ([deploy overview](https://docs.netlify.com/deploy/deploy-overview/)).

These options cost money: GitHub Pages private visibility (Enterprise Cloud), Netlify private projects for more than the owner and password protection (Credit Pro), Vercel Password Protection (Pro, $20 a month per project), and Azure password protection (Standard).

## Going public

Making the repo public, for example to use GitHub Pages on GitHub Free, has these documented consequences ([setting repository visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)):

- "The code will be visible to everyone who can visit GitHub.com", and "Anyone can fork your repository."
- "Actions history and logs will be visible to everyone."
- "All push rulesets will be disabled", "Your changes will be published as activity", and stars and watchers are erased.
- Private forks are detached into standalone private repositories.
- Going back to private later does not reverse the exposure: "Current forks will remain public and will be detached from this repository." On GitHub Free, a published Pages site "will be automatically unpublished". Public repos are part of the GitHub Archive Program, and a repo leaves it when made private.

Further material also becomes readable:

- **Full git history on every pushed branch.** This includes branches that are never merged, such as this map's `research/*` branches, and the commit message trailers this repo uses, such as the agent session links.
- **Commit metadata.** Each commit records an author name and email. Git stores author and committer dates as `<unix-timestamp> <time-zone-offset>` ([git-commit date formats](https://git-scm.com/docs/git-commit#_date_formats)), so every commit reveals the time-zone offset it was made in. Switching to GitHub's noreply address protects only later commits: "Any commits you made prior to changing your commit email address are still associated with your previous email address" ([commit email](https://docs.github.com/en/account-and-profile/setting-up-and-managing-your-personal-account-on-github/managing-email-preferences/setting-your-commit-email-address)).
- **Issues, pull requests and comments, with edit history.** "Anyone with read access to a repository can view a comment's edit history." Comment authors and people with write access can delete individual revisions ([tracking changes in a comment](https://docs.github.com/en/communities/moderating-comments-and-conversations/tracking-changes-in-a-comment)).
- **Anything removed later.** After a history rewrite and force push, commits "may still be accessible elsewhere: In any clones or forks of your repository; Directly via their SHA-1 hashes in cached views on GitHub; Through any pull requests that reference them". GitHub Support removes cached views only for sensitive data that cannot be mitigated by rotating a credential ([removing sensitive data](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)).

The separate-public-repo route described under GitHub Pages would expose only the built site and that repo's own commits. The private repo's history, issues and Actions logs would stay private.

## Open questions and caveats

- **The owner's GitHub plan.** This decides whether GitHub Pages can publish from the private repo, and whether Actions compute is $12 or $18 a month. Run `gh api user --jq .plan.name` or check Settings → Billing. Pro's price was not on GitHub's public pricing page.
- **An existing Netlify account.** An account created before 2025-09-04 is on a Legacy plan, whose limits and Reviewer rules differ from those above. I did not research the Legacy plans in detail.
- **The Cloudflare Zero Trust Free seat count** could not be confirmed on a Cloudflare page. Onboarding asks for payment details even on Free.
- **The Vercel Hobby AI-training opt-out.** The terms mention an opt-out through team settings straight after the paid-Pro sentence, so whether a Hobby account can opt out is unclear. Checking the account settings would settle it.
- **Whether Vercel protection is on by default** for a new Hobby project was not stated on the pages I read.
- **Netlify Reviewer roles on Free.** The billing FAQ and the roles page contradict each other. The roles page says they need Pro on credit plans.
- **Azure route rules on preview environments.** Whether role-restricted route rules in `staticwebapp.config.json` also apply to preview environments was not confirmed. Microsoft's page says staged versions are open to anyone. Whether an Azure subscription for the Free plan needs a payment method was not checked.
- **Visitor logs.** Retention periods for visitor logs, for example how long GitHub keeps Pages visitor IP addresses, are not stated in the pages I read. The privacy policies describe the categories of data, not retention for static-site visitors.
- **Cloudflare Pages and Workers.** Cloudflare is investing in Workers static assets and publishes a migration guide away from Pages. Pages is not marked deprecated, but new features appear on Workers first (for example, Previews with pull-request comments).
- **Sources.** All sources are vendor documentation, pricing pages, terms or the tool's own README. StatiCrypt is a third-party open-source project, cited from its own README. No claim here rests on a third-party write-up, except the unverified 50-seat Cloudflare figure, which is labelled as such.
