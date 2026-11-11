# Existing planners and reference calculators

Research primer for ticket #7. Observed on 2026-11-10 and 2026-11-11. Tax figures are for the **2026 tax year** unless a row says otherwise. Every household mentioned is fictional and every example figure is invented.

## Findings

- **No surveyed tool is a verified baseline for a whole projection.** The only official multi-year tool, the Government of Canada's Canadian Retirement Income Calculator, works before tax, for one person at a time, and its start page was last modified in 2019. A whole after-tax projection for a couple can only be cross-checked between independent implementations, not checked against an authority.
- **Each building block has an official reference.** Tax brackets and credit amounts (CRA and the BC government), RRIF minimum factors (CRA), CPP and OAS maximums and start-age adjustments (Service Canada), the OAS recovery tax thresholds, and contribution limits are all published as plain tables. An engine can be checked quantity by quantity even though it cannot be checked end to end.
- **The Every Dollar Counts (EDC) FIRE calculator can be read, not just used.** Its engine is served as unminified JavaScript with a JSON tax dataset, so its rules are inspectable. It is a deterministic year-by-year projection with one return rate and one inflation rate.
- **EDC's figures are real official figures, but several are from the wrong year, and two matter for BC.** Its "2026" dataset uses BC's 2025 lowest tax rate (5.06%, official 2026 rate 5.60%) and BC's 2025 basic personal amount ($12,932, official 2026 amount $13,216). Its OAS recovery tax thresholds are the 2024 income-year row ($90,997 against $95,323 for 2026). Its payroll constants are 2025 values. Federal brackets, the RRIF factor table, the CPP and OAS start-age adjustments, and the RRSP and TFSA limits agree with the official sources.
- **EDC is a weak reference for a couple.** It pools both partners' accounts into one set of household balances, attributes taxable withdrawals to partners by their share of the spending input rather than by ownership, stops all saving when the first partner retires, and pays no survivor benefit. It also omits the age amount, pension income splitting and the BC tax reduction credit.
- **The paid Canadian planners (Adviice, Optiml, MayRetire) cover the same ground and publish no reproducible methodology.** All three model per-province tax, CPP and OAS benefit timing, and drawdown strategies such as the RRSP meltdown. Their public pages describe features, not formulas, so they are black-box cross-checks. MayRetire has a free tier with no time limit.
- **Deterministic projection is the core everywhere; randomness is a layer on top.** Every planner starts with a year-by-year deterministic cash-flow projection. Monte Carlo simulation, historical backtests and named stress tests are added to produce a "success rate", and are usually a paid feature.
- **For tax owing there are three usable references, with different reach.** Hand calculation from the official tables (any year, slow), the TaxTips.ca calculator (2025 and 2026, two spouses with pension splitting, third-party), and NETFILE-certified tax software (exact, but certified only up to tax year 2025 as of this writing).
- **One open-source Canadian planner is active.** RetireePlan (MIT licence, TypeScript, with a separate pure-TypeScript finance engine package) was created in March 2026 and is unverified, but its source is a readable second implementation.
- **BC changed its rules in 2026 in ways a generic tool can miss.** The lowest rate rose from 5.06% to 5.60%, the BC tax reduction credit rose to $690, and indexation of BC's basic personal credits is paused for 2027 to 2030. The CRA's payroll calculator lists prorated 2026 values for BC from 1 July 2026, so a pay-period result does not annualise to the tax a full-year return would show.

## Terms used

- **RRSP / RRIF:** a Registered Retirement Savings Plan is a tax-deferred account; it must be converted, usually to a Registered Retirement Income Fund, which then forces a minimum withdrawal each year.
- **TFSA:** Tax-Free Savings Account; withdrawals are not taxed.
- **CPP / OAS:** the Canada Pension Plan (earnings-based) and Old Age Security (residence-based) government retirement benefits.
- **OAS recovery tax ("clawback"):** repayment of 15% of net income above a yearly threshold, up to the whole OAS pension.
- **Basic personal amount (BPA):** income on which no tax is paid, delivered as a credit at the lowest bracket rate.
- **YMPE / YAMPE:** the two earnings ceilings for CPP contributions.
- **Deterministic projection:** one path, with fixed return and inflation assumptions.
- **Monte Carlo simulation:** many paths with randomly drawn returns, summarised as the share that succeed.
- **Historical backtest:** the plan replayed over each real past sequence of returns.
- **FIRE number:** "financial independence, retire early"; the portfolio at which spending is considered funded, classically annual spending divided by a **safe withdrawal rate** such as 4%. **Coast FIRE** is the smaller amount that would grow to the FIRE number with no further saving.
- **RRSP meltdown:** drawing the RRSP down early, before benefits start, to smooth lifetime tax.
- **NETFILE:** the CRA's electronic filing service; software must be certified each tax year to use it.

## Survey

The table lists what each tool's own pages state. "Not stated" means the page read did not say; it is not a claim that the feature is missing.

| Tool | Kind, cost | Questions it answers | Approach | Couple | Leaves out |
|---|---|---|---|---|---|
| Canadian Retirement Income Calculator | Government, free | Will my income from CPP, OAS, employer pension and savings meet a before-tax income goal? | Deterministic | "Use the calculator separately" for each partner | Tax, drawdown strategy, any joint view |
| OAS Benefits Estimator | Government, free | How much could I get from OAS benefits? | Rule lookup at current-quarter rates | Asks marital status and partner details | CPP; future years |
| My Service Canada Account | Government, sign-in | What is my CPP estimate from my contribution record? | Official record | Per person | Anything but CPP; not usable for fictional cases |
| CRA Payroll Deductions Online Calculator | Government, free | What tax, CPP and EI come off a pay cheque? | Rule calculation per pay period | One employee | Retirement income; annual return |
| NETFILE-certified tax software | Commercial, some free | What is the tax owing on a full return? | Full return calculation | Linked spousal returns | Any year not yet certified; projection |
| TaxTips.ca Canadian Income Tax Calculator | Third party, free | What tax does a person or couple pay on a given income mix? | Single-year rule calculation | Two spouses, pension splitting up to 50% | Quebec; projection; "does not include every available tax credit" |
| Every Dollar Counts FIRE calculator | Third party, free, no account | When can I stop saving, when can I retire, does the portfolio last? | Deterministic | Optional partner; pooled accounts | See the in-depth section |
| PERC | Free | What retirement income can a household sustain? | Not confirmed | Spouse supported (per review) | Not confirmed |
| cppestimate.ca | Free | What does CPP pay at 60, 65 or 70, and when does waiting pay off? | CPP rule calculation | Per person | Everything but CPP and QPP |
| MayRetire | Free tier; Plus $79 a year | Tax-efficient drawdown, estate value, survivor outcome | Deterministic; Plus adds Monte Carlo, stress tests, backtests | Separate accounts per partner, pension splitting, CPP sharing, survivor check | Not stated |
| Adviice | $9 a month or $49 a year | Is retirement on track, how much can we spend, how to draw down? | "Success rate modelling" and a stress test; method not stated | Couple examples; mechanics not stated | Not stated |
| Optiml | $99, $249 or $499 a year; 14-day trial | Which drawdown order and benefit timing maximise spending, estate, or minimise tax? | Optimiser; Monte Carlo "Success Score" on higher tier | Couple examples; mechanics not stated | Not stated |
| ProjectionLab | Free basic tier; Premium | Chance of success, net worth path, cash flow | Monte Carlo and historical backtest | "Plan as a couple" | CPP and OAS not mentioned on its Canada page |
| FI Calc | Free, donations | Does a drawdown strategy survive history? | Historical backtest | Not stated | Canadian accounts and tax not mentioned |
| RetireePlan | Open source (MIT), self-hosted | Full household plan, with insights and a readiness score | Deterministic; Monte Carlo and historical replay | Per-member ownership and tax attribution | Still marks CPP and OAS optimisers "in progress" |
| forecaster | Open source, Python | Canadian retirement forecasting | Not read | Not read | Last pushed January 2022 |

### Government tools

The **Canadian Retirement Income Calculator** is the only official tool that projects income over the years of retirement. It asks for birth month and year, sex, current income, a retirement income goal "before tax, in today's dollars", and an age to stop income (65 to 110, with a suggested life expectancy). It then walks through modules for CPP, employer pension, retirement savings, other income and OAS, and ends with a table by age of estimated annual income from each source against the goal. The overview page says it takes about 30 minutes, needs the person's CPP Statement of Contributions, collects no identifying information, and tells partners to run it separately and compare. The pages read do not state its inflation or return assumptions. The start page shows a last-modified date of 2019-03-01.

The **OAS Benefits Estimator** asks for age, net income, residence history, marital status and partner details, and takes 5 to 10 minutes. It uses the current quarter's rates (October to December 2026 when read) and says it does not include CPP.

**My Service Canada Account** shows a person's own CPP estimate from their contribution record. It sits behind a sign-in and holds real personal records, so it cannot produce a figure for a fictional household.

The **Payroll Deductions Online Calculator** computes federal and provincial tax (not Quebec), CPP and EI for a pay period. When read it applied rates effective 1 July 2026 and listed prorated 2026 values for British Columbia.

**NETFILE-certified tax software** computes a complete return. The CRA's list was headed "Certified tax software for 2025", and names free products including Wealthsimple Tax and GenuTax Standard.

### Free third-party calculators

**TaxTips.ca** offers a single-year calculator for 2025 and 2026 covering every province and territory but Quebec. It takes a taxpayer and a spouse, splits eligible pension income up to 50%, and accepts employment income, CPP, OAS, RRSP and RRIF withdrawals, pension income, capital gains and both kinds of dividends. It applies the basic personal, age and pension amounts, computes the OAS clawback, and reports federal and provincial tax payable. It says its rates were known as of 7 July 2026 and that some 2026 credit amounts stay unverified until December 2026. The site is run by Boat Harbour Investments Ltd.

**PERC** (the Personal Enhanced Retirement Calculator) renders entirely in the browser; a fetch of its site returns only its name. Third-party coverage, chiefly a MoneySense column seen only as search excerpts, says it is free, takes a spouse's details, handles tax automatically from pre-tax inputs, and assumes spending falls behind inflation in later years.

**cppestimate.ca**, which Adviice's site links to as its CPP calculator, estimates CPP and QPP from a birth year or an uploaded statement of earnings. It says it models the enhanced benefit that began in 2019, dropout years and the start-age adjustments, and that results can differ from a Service Canada estimate.

**FI Calc** describes itself as "a calculator that utilizes backtesting to evaluate different withdrawal strategies". It represents the historical approach and is not Canadian.

### Paid Canadian planners

**MayRetire** states the most about its mechanics. The free tier covers RRSP and RRIF, locked-in accounts, TFSA and non-registered accounts, with CPP, OAS, GIS and benefit timing. It tracks separate accounts for each partner, applies pension income splitting and CPP sharing, takes separate life expectancies, and runs a "Survivor Safety Check". Drawdown features include RRSP meltdown, OAS clawback prevention and a target after-tax estate, including zero. Figures are in real (inflation-adjusted) dollars. Plus adds Monte Carlo simulation, named stress tests (an early crash, stagflation, a lost decade) and historical backtesting, and its return defaults reference the FP Canada guidelines described under Patterns. It compares up to five scenarios side by side and exports to Excel and PDF.

**Adviice** says it models tax brackets, credits and legislation for every province and territory; RRSP, RRIF, locked-in, TFSA and non-registered accounts; spending phases; real estate and debt. It reports a success rate, extra sustainable spending, after-tax estate value, lifetime tax and a year-by-year withdrawal plan.

**Optiml** is built around an optimiser that picks the drawdown order and benefit timing for one of three goals: the most after-tax spending, the largest after-tax estate, or the least lifetime tax. Its Monte Carlo score and CPP and OAS optimiser are on the $249 tier.

**ProjectionLab** is an international planner with Canadian account types and tax presets. Its Canada page mentions Monte Carlo, historical backtesting, cash-flow diagrams and planning as a couple, and does not mention CPP or OAS.

### Open-source projects

**RetireePlan** (github.com/JoeRegnier/retiree-plan) describes a deterministic year-by-year engine, 1,000-trial Monte Carlo runs with normal, log-normal or historical-bootstrap returns, and replay against market data from 1970 to 2024. Its tax engine claims all 13 provinces and territories, CPP, EI, the OAS clawback, capital gains inclusion, dividend credits, pension income splitting and RRIF minimums. It tracks account ownership per member and reports per-member tax. The engine is a separate package, `packages/finance-engine`, and the project lists Vitest unit tests and Playwright end-to-end tests. The repository was created on 2026-03-15, last pushed on 2026-10-26, and had 17 stars when read. It needs a server and database, so it is not a static page.

**forecaster** (github.com/ChrisCScott/forecaster) is a Python library described as "a personal finances forecasting tool for Canadian retirement planning". It was last pushed in January 2022 and its licence is not a standard one. Its code was not read.

## Every Dollar Counts FIRE calculator, in depth

### What was read

The page at `everydollarcounts.ca/calculators/fire` loads version `1.0.10` of four modules: `fire/ui.js`, `fire/sim.js`, `take-home-pay/app.js` and `take-home-pay/tax.js`, plus `utils/retirement-benefits.js` and the dataset `/data/taxRates2026.json`. All are unminified and commented. Everything below comes from that source and from the page's own "Assumptions and methodology" section. **The calculator was not run**, so no computed output was observed.

### Questions, inputs and outputs

It answers four questions: the age at which saving can stop (Coast FIRE), the age at which work can stop (FIRE), the portfolio required, and whether the portfolio lasts to life expectancy.

Inputs, each for "self" and an optional partner: current age, retirement age, life expectancy, gross income, savings rate or amount, and TFSA, RRSP and non-registered balances. Then province, one expected return, one inflation rate, a contribution strategy (priority rank or percentage split), annual retirement spending, CPP amount (average, maximum or custom) with start age 60 to 70, years in Canada and OAS start age 65 to 70, an employer pension, one-time windfalls and recurring taxable income, and a drawdown strategy.

Outputs: FIRE age, Coast FIRE age, "retirement success" (either "Portfolio lasts through plan" or "Shortfall at age N"), the traditional FIRE number, portfolio needed, portfolio at retirement, amount left at life expectancy, a chart of account balances by age, and a stacked chart of yearly retirement income by source with taxes. Inputs are kept in the page URL, so a scenario can be shared as a link. The code contains a per-year CSV export (`fire-simulation-results.csv`), but the button that triggers it was not present in the page as served on 2026-11-11.

### How the engine works

- **One loop, yearly.** From the first person's current age to the later life expectancy. The same inflation factor grows income, savings, tax brackets, credit amounts, contribution limits, benefit amounts, the OAS thresholds and spending.
- **Growth.** One nominal return applies to every account. There is no asset mix, fee, or yearly tax on interest or dividends in the non-registered account; its growth is taxed only as a capital gain when withdrawn, at a 50% inclusion rate, using an averaged cost base.
- **Contribution room.** TFSA room adds $7,000 a person a year and RRSP room adds the lesser of $33,810 and 18% of the previous year's income, both inflated. Room starts at zero; starting balances and existing unused room are not inputs. Overflow goes to the non-registered account.
- **Working-year tax.** Bracket tax less the basic personal amount, a credit for CPP and EI premiums, and the Canada employment amount, with RRSP contributions deducted. It is computed once on the household's combined income.
- **Retirement-year tax.** Per person: bracket tax on employment income, recurring income, CPP, employer pension, OAS after clawback, a share of RRSP withdrawals, and half of a share of realised gains, less the basic personal amount.
- **Drawdown.** The default strategy solves, by bisection, for the gross withdrawal whose after-tax cash meets the spending target. The alternatives are a fixed percentage of the portfolio at retirement, or a fixed amount. Accounts are drawn by percentage split, by fixed amounts, or "tax optimised", which means RRSP first, then TFSA, then non-registered.
- **RRIF.** From age 71 the minimum withdrawal is the start-of-year RRSP balance times the factor for that age, and no new RRSP room is added.
- **FIRE numbers.** The traditional number is spending divided by the safe withdrawal rate. The "CPP/OAS-adjusted" number adds the present value of the shortfall in the years before benefits start to the later shortfall divided by the safe withdrawal rate, discounted at the real return. Coast FIRE discounts that target back to today. These targets compare spending with gross benefits and take no account of tax; only the year-by-year projection does.

### How it handles a couple

- **Accounts are pooled.** Partner balances are added to the first person's, giving one TFSA, one RRSP and one non-registered balance for the household.
- **Withdrawals are attributed by spending share.** RRSP withdrawals and capital gains are divided between retired partners in proportion to each one's spending input, not by who owns the account. With the default partner spending of zero, all taxable withdrawals fall on one person.
- **The first retirement ends saving.** Once either partner retires, the household is in the "retirement" phase: contributions stop for both, and the working partner's income is taxed without payroll deductions.
- **The RRIF minimum follows the first person's age,** applied to the pooled RRSP.
- **Death is an exit, not an event.** A partner past life expectancy stops contributing income, benefits and spending. There is no survivor pension, and no account transfer because the accounts were never separate.

### What agrees with the official sources

| Item | Calculator value | Official value, as read | Result |
|---|---|---|---|
| Federal brackets | 14% to $58,523; 20.5% to $117,045; 26% to $181,440; 29% to $258,482; 33% above | Same (CRA 2026 page) | Agrees |
| Federal basic personal amount | $16,452 | $16,452 maximum | Agrees at the maximum |
| Canada employment amount | $1,501 | $1,501 | Agrees |
| BC bracket thresholds | $50,363; $100,728; $115,648; $140,430; $190,405; $265,545 | Same | Agrees |
| BC rates above the first bracket | 7.7%, 10.5%, 12.29%, 14.7%, 16.8%, 20.5% | Same | Agrees |
| Ontario and Alberta brackets | Spot-checked | Same | Agrees |
| RRIF minimum factors | 5.28% at 71 rising to 18.79% at 94; 20% from 95 | Identical to the CRA chart, "all other RRIFs" column | Agrees |
| CPP start-age adjustment | Minus 0.6% a month before 65; plus 0.7% a month after, to 70 | Same; 36% maximum reduction, 42% maximum increase | Agrees |
| OAS deferral | Plus 0.6% a month after 65, to 70 | Same; 36% maximum | Agrees |
| Partial OAS | Years in Canada after 18, divided by 40 | Same | Agrees |
| OAS recovery rate | 15% | 15% | Agrees |
| Pension income amount | $2,000 | Lesser of $2,000 and eligible pension income | Amount agrees |
| RRSP dollar limit | $33,810 | $33,810 for 2026 | Agrees |
| TFSA annual limit | $7,000 | $7,000 for 2026 | Agrees |
| CPP contribution rate and exemption | 5.95%; $3,500 | Same | Agrees |
| Capital gains inclusion rate | 50% | "Fifty percent of the capital gain would be taxable" (CRA, 2025 example) | Agrees |

### What disagrees

| Item | Calculator value | Official 2026 value | What happened |
|---|---|---|---|
| BC lowest bracket rate | 5.06% | 5.60% | The 2025 rate. Both the CRA and the BC government pages show 5.60% for 2026. |
| BC basic personal amount | $12,932 | $13,216 | The 2025 amount. |
| OAS recovery threshold | $90,997, with full repayment at $148,451 (65 to 74) and $154,196 (75 and over) | $95,323, with $155,320 and $161,320 | The income-year 2024 row of the official table. The calculator's threshold is $4,326 too low. The official page footnotes the two upper 2026 figures as estimates until the year's last quarter. |
| CPP earnings ceilings | $71,300 and $81,200 | $74,600 and $85,000 | 2025 values. |
| EI | 1.64% on $65,700 | 1.63% on $68,900 | 2025 values. |
| Maximum CPP at 65 | $1,507.67 a month | $1,507.65 | Two cents out. |
| Average CPP at 65 | $925.35 a month | $858.34 (new beneficiaries, July 2026) | A snapshot. An archived copy of the official page from 2026-04-24 shows $925.35 for January 2026; the copy from 2026-02-18 shows $803.76 for October 2025. The figure moves by more than 10% between quarters. |
| Maximum OAS | $743.05 (65 to 74) and $817.36 (75 and over) a month | $762.50 and $838.75 for October to December 2026 | The April to June 2026 figures, now about 2.6% low. OAS is re-indexed every quarter. |

As an invented example of the BC effect: on $60,000 of taxable income, BC tax after only the basic personal credit is $2,822 on the official 2026 figures and $2,636 on the calculator's, about $186 lower. The gap is the same for each person with taxable income of $50,363 or more, and smaller below that.

The payroll differences touch only the working-year net income display and the RRSP refund estimate, because saving is a share of gross income.

### What the rules include that the calculator does not

These follow from the source code, set against the official pages read.

- **Age amount.** Not modelled. The official 2026 amounts are $9,208 federally (reduced above $46,432 of net income) and $5,927 in BC (reduced above $44,119).
- **Pension income amount, as applied.** The CRA allows it on RRIF income from age 65, per person. The calculator applies it once for the household, federally only, and only from age 71. BC's own $1,000 pension credit is omitted.
- **Pension income splitting.** Not modelled; the spending-share attribution stands in for it without the eligibility rules.
- **BC tax reduction credit.** Not modelled. BC's page says Budget 2026 raised it from $575 to $690 for 2026 to 2030.
- **Reduction of the federal basic personal amount.** The CRA reduces it from $16,452 to $14,829 between $181,440 and $258,482 of net income. The calculator uses the maximum throughout.
- **CPP earned, not assumed.** The CPP amount is a preset or a typed figure. The methodology page itself says it "does not yet reduce CPP for fewer contribution years when someone leaves work earlier".
- **RRIF timing details.** The CRA uses the age at the start of the year, requires no minimum in the year a RRIF is set up, and allows the younger partner's age to be elected. The calculator applies the age-71 factor in the year labelled 71. Whether that is a year early depends on what its age label means, which the source does not settle.
- **Full repayment of a deferred OAS pension.** The calculator removes the whole pension at the published upper thresholds, which are derived from an undeferred pension.
- **Credits that do not rise with inflation.** The calculator inflates every bracket and credit by the inflation assumption each year. BC's page says Budget 2026 "paused the indexation of basic personal tax credits for the 2027 to 2030 tax years", resuming in 2031.

### What could not be verified

- **Inflation presets** (2.6363%, 2.1650% and 2.4245% for the last 10, 20 and 40 years to 2025). The cited Bank of Canada page is an interactive calculator; the averages were not reproduced.
- **Return presets** (for example 8% to 9% nominal for the S&P 500 over 20 years). The page calls them "planning assumptions built into the calculator" and cites no source.
- **Savings-rate presets** (4.4% attributed to Statistics Canada for the fourth quarter of 2025; 15% attributed to Fidelity Canada). Not checked.
- **The 4% rate on the second CPP ceiling, and the FHSA limits.** Not checked against an official page in this pass. The FHSA inputs are hidden on the page.
- **Who maintains the site.** The About page names no person or organisation and states no licence for the code.

## References: what can check an engine, and how

A later ticket decides how a new engine is tested. This table lists what each candidate can check and how to get a comparable number from it.

| Quantity | Reference | How to get a comparable number | Limits |
|---|---|---|---|
| Income tax owing, one person, one year | CRA and BC rate and credit tables | Apply brackets to taxable income, subtract each credit amount times the lowest rate | By hand; the calculation order comes from the return forms, which were not read here |
| Income tax owing, person or couple, one year | TaxTips.ca calculator | Choose 2025 or 2026 and BC; enter each spouse's income by type; read federal tax, provincial tax and OAS clawback | Third party, "cannot guarantee" accuracy; 2026 rates as of 7 July 2026 |
| Income tax owing, exact | NETFILE-certified software | Enter a fictional 2025 return; read federal and BC tax | Tax year 2025 only for now; data entry per case |
| Working-year tax, CPP and EI | CRA payroll calculator | Enter salary, BC and a pay date; read each deduction | Withholding, not final tax; BC 2026 values are prorated from 1 July |
| CPP and EI premiums | CRA rate tables | Rate times earnings between the exemption and the ceiling | The second-ceiling rate was not confirmed here |
| CPP at a start age, given the age-65 amount | Service Canada | Multiply by 1 minus 0.6% for each month before 65, or 1 plus 0.7% for each month after | Simple; says nothing on the age-65 amount itself |
| CPP age-65 amount from an earnings history | cppestimate.ca; the government income calculator | Enter a birth year or earnings history; read the estimate | Method unpublished; My Service Canada Account is exact but exists only for real people |
| OAS amount | Service Canada quarterly maximums | Maximum times years in Canada over 40, times 1 plus 0.6% for each month deferred | Changes every quarter; pick the quarter |
| OAS after the recovery tax | Recovery tax table; OAS Benefits Estimator | 15% of net income above the threshold for the income year; or enter age, income, residence and marital status in the estimator | The table lags: each recovery period uses the previous income year |
| RRIF minimum | CRA prescribed factors | Start-of-year balance times the factor for the age at the start of the year; under 71, 1 divided by (90 minus age) | None; a pure table lookup |
| Contribution limits | CRA limits table | Read the RRSP, TFSA, YMPE and YAMPE rows for the year | Shows 2027 for RRSP ($35,390), YMPE and YAMPE; TFSA 2027 not shown |
| Whole projection, before tax, one person | Canadian Retirement Income Calculator | Complete all modules; read the table of income by source and age | No tax, no couple, assumptions not stated |
| Whole projection, after tax, household | EDC; MayRetire Free; RetireePlan; Adviice or Optiml | Enter the same fictional household in each; compare yearly balances, tax and income | None is verified. EDC shows yearly values only in charts. The others need an account or a local install |

Two points stand out for the testing ticket. First, the references divide cleanly into **rules that are table lookups** (RRIF factors, benefit adjustments, limits, brackets), which can be asserted exactly, and **composed results** (tax owing, a projection), where independent tools will differ by small amounts for documented reasons. Second, a disagreement between two unverified projections does not say which is wrong; the per-quantity references above are what settle it.

## Patterns

### Recurring features

- **A deterministic yearly cash-flow table** underneath everything, with tax computed each year.
- **Per-province tax**, with CPP and OAS benefit timing as an explicit lever.
- **A drawdown strategy chooser**, nearly always including the RRSP meltdown and avoidance of the OAS clawback.
- **A randomised or historical layer** for sequence-of-returns risk: Monte Carlo, backtest, or named stress tests.
- **Scenario comparison** side by side (MayRetire allows five).
- **Today's dollars** as the display basis, or a toggle between real and nominal.
- **Spending that changes with age** (Adviice's "go-go", "slow-go" and "no-go" phases; PERC's slower growth in late life, per its review).
- **No account linking**, with exports to PDF, Excel or CSV.

### Recurring outcome measures

- **Success rate:** the share of simulated paths in which money lasts.
- **Shortfall age:** the first age at which spending cannot be met, used by deterministic tools.
- **Sustainable spending:** "how much can we spend?"
- **After-tax estate value** at the end of the plan.
- **Lifetime tax paid.**
- **FIRE age and FIRE number**, in tools aimed at early retirement.

### Ones that stand out

- **EDC's benefit-adjusted FIRE number**, which separates the "bridge" years before benefits start from the years after.
- **Optiml's goal-first framing:** choose maximum spending, maximum estate or minimum tax, and the tool derives the drawdown strategy.
- **MayRetire's Survivor Safety Check and target estate**, including a plan that aims to end at zero.
- **RetireePlan's composite readiness score** (weighted from success rate, income replacement, tax efficiency and diversification) and its ranked, dollar-valued suggestions.
- **A shared source of assumptions.** FP Canada and the Institute of Financial Planning publish Projection Assumption Guidelines each year, and MayRetire cites them for its defaults. The 2026 edition, effective 2026-04-30, is reported as 2.1% inflation, 6.4% for Canadian equities, 6.6% for US and international developed-market equities, 3.2% for fixed income and 2.4% short term.

## Open questions and caveats

- **No tool was run.** Every description rests on public pages or source code. The paid planners sit behind sign-up, so their actual tax and benefit calculations are unknown. EDC's behaviour is inferred from source at version 1.0.10 and may change without notice.
- **Landing pages are marketing.** Adviice, Optiml, MayRetire and ProjectionLab were each described from a single page. Which MayRetire features, including exports, are in the free tier was not confirmed.
- **PERC** rests on search excerpts of third-party coverage; its own site could not be read, and the review itself was not opened.
- **Projection Assumption Guidelines figures** come from search summaries of the Institute's announcement. The official PDF could not be converted to text here, so the figures were not read from the document.
- **OAS Benefits Estimator.** Its landing page does not say which benefits it covers or whether it handles deferral.
- **The return forms were not read.** The exact order of calculation on the federal return and the BC form, and when the 2026 versions and 2026 software certification appear, are for the tax ticket.
- **BC indexation.** BC's credits page says indexation of the basic personal tax credits, and of the tax reduction credit, is paused for 2027 to 2030. Whether BC's bracket thresholds keep rising in those years was not established; the rates page says only that the 2026 brackets rose by 2.2%. How other planners handle the pause is unknown.
- **EDC reuse.** No licence was found for EDC's code. It was read to understand the calculator, not as code to copy.
- **Tools not surveyed.** Bank calculators, adviser-only software, and US planners were left out. `forecaster` was identified but not read.
- **Official pages move.** Canada.ca pages are edited in place; the dates below are the "date modified" shown when read.

## Sources

Read on 2026-11-10 and 2026-11-11.

Every Dollar Counts

- FIRE calculator page, methodology and FAQ: https://everydollarcounts.ca/calculators/fire
- Engine source, version 1.0.10: https://everydollarcounts.ca/js/calculators/fire/sim.js , https://everydollarcounts.ca/js/calculators/fire/ui.js , https://everydollarcounts.ca/js/calculators/take-home-pay/app.js , https://everydollarcounts.ca/js/calculators/take-home-pay/tax.js , https://everydollarcounts.ca/js/calculators/utils/retirement-benefits.js
- Tax dataset: https://everydollarcounts.ca/data/taxRates2026.json
- About page: https://everydollarcounts.ca/about

Official rules and figures

- CRA, 2026 tax rates and income brackets (modified 2026-06-25): https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html
- CRA, indexation of personal income tax and benefit amounts (modified 2026-03-12): https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
- BC, personal income tax rates (updated 2026-04-17): https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/tax-rates
- BC, basic tax credits (updated 2026-04-20): https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/basic
- CRA, RRIF prescribed factors (modified 2025-10-01): https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/t4rsp-t4rif-information-returns/payments/chart-prescribed-factors.html
- CRA, minimum amount from a RRIF (modified 2026-01-07): https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/completing-slips-summaries/t4rsp-t4rif-information-returns/payments/minimum-amount-a-rrif.html
- CRA, RRSP options when you turn 71 (modified 2026-01-29): https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/rrsp-options-when-you-turn-71.html
- CRA, line 31400 pension income amount (modified 2026-01-20): https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html
- CRA, calculating and reporting capital gains and losses (modified 2026-02-05): https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/calculating-reporting-your-capital-gains-losses.html
- CRA, RRSP, TFSA, YMPE and YAMPE limits (modified 2026-10-28): https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
- CRA, CPP contribution rates (modified 2026-11-09): https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
- CRA, EI premium rates (modified 2025-09-16): https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
- Service Canada, CPP payment amounts (modified 2026-09-29): https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html
- The same page as archived on 2026-02-18 and 2026-04-24: http://web.archive.org/web/20260218073855/https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html , http://web.archive.org/web/20260424063419/https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html
- Service Canada, when to start CPP (modified 2026-10-02): https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-benefit/when-start.html
- Service Canada, how much CPP you could receive (modified 2026-10-13): https://www.canada.ca/en/services/benefits/publicpensions/cpp/amount.html
- Service Canada, OAS payment amounts, October to December 2026 (modified 2026-09-29): https://www.canada.ca/en/services/benefits/publicpensions/cpp/old-age-security/payments/tab4-41.html
- Maximum benefit amounts, April to June 2026: https://www.canada.ca/en/employment-social-development/programs/pensions/pension/statistics/2026-quarterly-april-june.html
- Service Canada, when to start OAS (modified 2026-10-02): https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/when-start.html
- Service Canada, OAS recovery tax (modified 2026-09-29): https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html

Government tools

- Canadian Retirement Income Calculator, overview (modified 2025-11-25): https://www.canada.ca/en/services/benefits/publicpensions/cpp/retirement-income-calculator.html
- Canadian Retirement Income Calculator, start page (modified 2019-03-01): https://srv111.services.gc.ca/GeneralInformation/Index
- OAS Benefits Estimator: https://estimateursv-oasestimator.digital.service.canada.ca/en
- Payroll Deductions Online Calculator (modified 2026-06-12): https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-businesses/payroll-deductions-online-calculator.html
- NETFILE-certified software (modified 2026-04-07): https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-individuals/netfile-overview/certified-software-netfile-program.html

Other tools, each from its own site unless marked

- TaxTips.ca calculator: https://www.taxtips.ca/calculators/canadian-tax/canadian-tax-calculator.htm
- MayRetire: https://mayretire.com/
- Adviice: https://www.adviice.ca/
- Optiml: https://optiml.ca/
- ProjectionLab, Canada page: https://projectionlab.com/canada
- cppestimate.ca: https://cppestimate.ca/
- FI Calc: https://ficalc.app/about
- PERC: https://perc-pro.ca/ (site not readable); third-party review: https://www.moneysense.ca/columns/retired-money/retirement-income-for-life-by-frederick-vettese
- RetireePlan: https://github.com/JoeRegnier/retiree-plan
- forecaster: https://github.com/ChrisCScott/forecaster
- Projection Assumption Guidelines 2026 (figures from search summaries, not from the document): https://institutpf.org/en/projection-assumption-guidelines , https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026.pdf
