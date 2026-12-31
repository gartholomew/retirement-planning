# Retirement Planning

A planner a household uses to explore when and how its members stop working, and how they fund the years after, by comparing scenarios.

## Language

### Plans

**Plan**:
A household profile and its saved scenarios together: what a plan link carries.
_Avoid_: Household (for the two together), file, workspace

**Stored plan**:
Everything one browser keeps for the household: the plan, when its latest change was made, the balances last updated, the last share, and a key made from the plan passphrase, never the passphrase itself.
_Avoid_: Saved plan, local plan

**Household profile**:
The facts about a household that a projection starts from, such as ages, account balances, incomes and debts. Private to the household.
_Avoid_: Our numbers, inputs, personal data

**Household draft**:
A household profile still being entered: any of its facts may still be blank, and it has no balance date yet.
_Avoid_: Form state, partial profile

**Household setup**:
Entering a household draft for the first time, one topic a step and then a review, until it's the household profile a new stored plan starts from.
_Avoid_: Onboarding, registration, household steps

**Workspace**:
The screen where the household changes a scenario's levers and sees its projection, with a tab for each saved scenario.
_Avoid_: Dashboard, main screen

**Balance date**:
The latest month that any balances were last updated, taken as at its end. Projections start from it, and older balances count as current.
_Avoid_: As-of date, snapshot date, stamp

**Balances last updated**:
The month a person's balances, or the mortgage balance, were last updated. The latest one is the balance date.
_Avoid_: Update month, as-of date, stamp

**Assumption**:
A belief about the world that the household does not control, such as investment returns, inflation, or how long each person lives.
_Avoid_: Parameter, setting

**Default assumption**:
The value an assumption takes in a new scenario, shown with its source.
_Avoid_: Preset, standard assumption

**Source**:
Why a default assumption has its value: the reasoning, with its page numbers and arithmetic, and the citations it rests on.
_Avoid_: Source label

**Citation**:
A document a source rests on, named by its publisher, title and year, with a link.
_Avoid_: Reference

**Lever**:
A choice the household controls, such as which headline to solve for, each person's retirement date, spending level, drawdown strategy or benefit timing.
_Avoid_: Dial, knob, option

**Scenario**:
A named set of lever and assumption settings, and one-time events, applied to a household profile.
_Avoid_: Path, run, what-if

**Scenario limits**:
The lowest and highest value each lever, assumption and one-time event in a scenario can take for a household, or none when it doesn't apply.
_Avoid_: Valid ranges, bounds, constraints

**Refusal**:
A value the planner won't accept, with where it is and why, such as a retirement date after the year a person turns 70. A stored plan with one is never saved or projected.
_Avoid_: Validation error, error, invalid value

**Knock-on change**:
A change the planner makes to a saved scenario to bring it back inside its scenario limits after the household profile changes: a value changed to its nearest limit or to what a new scenario has, or a one-time event dropped.
_Avoid_: Move (for the change itself), adjustment, correction

**Baseline**:
The saved scenario another scenario is compared with, solved the same way.
_Avoid_: Reference scenario, benchmark

**Employer shares**:
The shares a person holds in a company they work or worked for.
_Avoid_: Equity, stock, holdings, lot

**Equity payout**:
A one-time sale for cash of all the shares one person holds in their employer, for an assumed amount in an assumed year.
_Avoid_: Exit, liquidity event, windfall

**One-time event**:
An equity payout, a prepayment or a one-time cost: an amount a scenario places in a single year.
_Avoid_: Lump sum, windfall, event

### Projections

**Projection**:
The year-by-year calculation of a scenario's incomes, taxes, spending and account balances, from the opening year until the last death.
_Avoid_: Simulation, forecast, model run

**Projection year**:
A year of a projection, from the opening year to the year of the last death.
_Avoid_: Period, projection period

**Opening year**:
A projection's first year, from the end of the balance date's month to the next 31 December: 1 to 12 months.
_Avoid_: First period, first year, partial year, stub year

**Audit view**:
A scenario's projection laid out as a table, one row per projection year, for the household to check its figures.
_Avoid_: Ledger, cash-flow table, detail view

### Sharing the plan

**Plan link**:
A link that carries a plan, locked with the plan passphrase. It is how a plan moves between devices and partners, and the copy that survives if a browser loses its own.
_Avoid_: Household link, share link, save file, export, backup

**Share**:
A plan and when the plan link that carries it was made.
_Avoid_: Backup, export

**Last share**:
The plan as last shared, by copying or sending its plan link or showing its QR code, when that link was made, and when the first unshared change was made.
_Avoid_: Last backup, last export

**Latest change**:
The last change made to the plan in this browser. A plan taken from a plan link counts as last changed when the link was made, and a new plan when household setup finishes.
_Avoid_: Last edit, last modified, last saved

**Unshared change**:
A difference between the plan and the plan as last shared. The household profile counts once if anything in it differs, and each scenario added, changed or deleted counts once.
_Avoid_: Unsaved change, pending change

**Share reminder**:
The banner, amber chip and amber status box that ask the household to share the plan. They show when the plan was never shared, or has had an unshared change for more than 7 days. The save warning takes the banner's place.
_Avoid_: Time to share, backup reminder, alert, nudge

**Save warning**:
The red banner that says this browser can't save the plan. It shows from the time a save fails until a later save succeeds, and asks the household to share the plan unless the plan link has the latest plan.
_Avoid_: Save error, unsaved plan banner

**Sharing status**:
When the plan was last shared, what has changed since, and whether the share reminder is due.
_Avoid_: Backup status, sync status

**Plan passphrase**:
The secret both partners know that opens a plan link.
_Avoid_: Household passphrase, password, encryption key

### Retirement and death

**Retirement date**:
The date a person leaves their career job. Any part-time work after it is phased retirement.
_Avoid_: Stop date, exit date

**Retirement**:
The household's years from the first retirement date to the last death.
_Avoid_: Retirement phase, decumulation

**Phased retirement**:
A span of part-time paid work that starts at a person's retirement date and lasts a set number of years.
_Avoid_: Semi-retirement, bridge job, part-time retirement

**Death age**:
The age a scenario assumes a person dies at, on 31 December of the year they reach it.
_Avoid_: Life expectancy, lifespan, end age

**Planning age**:
The age a projection runs to, set so there is only a one-in-four chance of living longer. For a couple, it is set on the chance that either partner is still alive.
_Avoid_: Life expectancy, end age

### Surplus and shortfall

**Pay**:
What a person's job pays them, before tax: career pay until their retirement date, and any part-time pay after it.
_Avoid_: Earned income, employment income, salary

**Cash income**:
What a person receives in a year from outside their accounts, before tax: pay, CPP, OAS and any equity payout.
_Avoid_: Cash flow, net income

**Costs**:
What the household pays for in a year: spending, mortgage payments, prepayments and one-time costs. Tax and payroll deductions are separate.
_Avoid_: Expenses, outgoings

**Net cash**:
A year's cash income and RRIF minimums, minus its costs, tax and payroll deductions. The tax already counts the year's RRSP contributions and withdrawals. Above $0 it is a surplus, and below $0 a shortfall.
_Avoid_: Cash flow, net income, balance

**Surplus**:
The part of a year's cash income and RRIF minimums left after its costs, tax and payroll deductions. All of it goes into the accounts.
_Avoid_: Savings, excess

**Shortfall**:
The part of a year's costs, tax and payroll deductions that its cash income and RRIF minimums don't cover. It is withdrawn from the accounts.
_Avoid_: Deficit, gap

**Shortfall left**:
The part of a year's shortfall the investments can't pay, because they have run out.
_Avoid_: Unpaid spending, unfunded spending

**Drawdown strategy**:
The rule for which accounts fund a year's shortfall, and in what order.
_Avoid_: Income strategy, withdrawal order, decumulation plan

**Saving order**:
The rule for which accounts receive a year's surplus, and in what order.
_Avoid_: Contribution strategy, savings plan

### Accounts

**Account**:
Where a person holds investments. Each person has three: an RRSP or the RRIF it becomes, a TFSA, and a non-registered account.
_Avoid_: Pot, bucket, fund

**Registered account**:
An RRSP, a RRIF or a TFSA: an account whose contributions the law limits. A non-registered account has no limit.
_Avoid_: Tax-sheltered account, plan

**Contribution room**:
The most a person can still contribute to their RRSP or their TFSA. RRSP contribution room and TFSA contribution room are separate, and each can grow on 1 January. It is below $0 for someone who has contributed too much, and a screen then shows $0.
_Avoid_: Room, contribution limit, allowance

**Stated contribution room**:
The contribution room the CRA shows for a person's RRSP or TFSA. It can be out of date, because the CRA learns of a contribution only later, and shows what 1 January added to RRSP contribution room only once it has assessed the tax return of the year before.
_Avoid_: Deduction limit, available room

**Uncounted contributions**:
The contributions to a person's RRSP or TFSA that the CRA hasn't subtracted from the stated contribution room yet. Taking them from it gives the contribution room, without any 1 January addition the CRA doesn't show yet.
_Avoid_: Recent contributions, unused contributions

**RRSP deadline**:
The last day in a year to contribute to an RRSP for the tax return of the year before: day 60 of the year, or the next Monday if day 60 is on a weekend.
_Avoid_: Contribution deadline, RRSP season

**RRIF conversion**:
A person's RRSP becoming a RRIF, on 1 January of the year they turn 65 or reach their retirement date, whichever is later, and no later than the year they turn 71. From then on it takes no contributions.
_Avoid_: Rollover, maturity

**RRIF minimum**:
The least a person must withdraw from their RRIF in a year: its value at the start of the year times the RRIF factor. There's none in the year of the RRIF conversion.
_Avoid_: Mandatory withdrawal, minimum payment

**RRIF payments**:
Everything a person takes out of their RRIF in a year: the RRIF minimum and any more they withdraw.
_Avoid_: RRIF income

**RRSP dollar limit**:
The most a year adds to a person's RRSP contribution room, whatever their pay the year before.
_Avoid_: RRSP limit, contribution limit

**TFSA dollar limit**:
The most a year adds to a person's TFSA contribution room, not counting the year before's withdrawals.
_Avoid_: TFSA limit, contribution limit

**TFSA rule**:
How the law sets a year's TFSA dollar limit: a base amount raised by each year's federal indexation factor since 2009, then rounded. A change in the law can set a year's limit apart from it, as it did for 2015.
_Avoid_: TFSA formula

**RRIF factor**:
The share of a RRIF's value at the start of a year that its owner must withdraw during the year, set by their age then.
_Avoid_: RRIF rate, withdrawal rate

### CPP, OAS and EI

**Payroll deductions**:
The CPP contributions and EI premium taken from a person's pay in a year.
_Avoid_: Withholding, source deductions

**CPP contributions**:
What a person pays into CPP out of their pay, until the end of the month they turn 70. Base contributions and first additional contributions are on pay from the basic exemption to the YMPE, and second additional contributions are on pay from the YMPE to the YAMPE.
_Avoid_: CPP premiums, enhanced contributions, CPP2

**EI premium**:
What a person pays into Employment Insurance out of their pay.
_Avoid_: EI contribution

**Benefit timing**:
The ages at which each person starts their government retirement benefits (CPP and OAS).
_Avoid_: Pension start, claiming age

**Earnings record**:
A person's CPP pensionable earnings for each past year, as their Statement of Contributions from Service Canada shows them.
_Avoid_: Earnings history, contribution history, CPP statement

**Earnings table**:
The text an earnings record is read from: the table pasted from the Statement of Contributions, or typed lines of a year and an amount.
_Avoid_: Paste, raw record

**Flagged earnings table row**:
A row of an earnings table the planner can't read. The earnings table is refused until every such row is fixed or the table is cleared.
_Avoid_: Bad line, invalid row, error

**Contributory period**:
The months a CPP pension is worked out over: from the month after a person's 18th birthday, or January 1966 if later, to the month before the pension starts, and never past the month they turn 70.
_Avoid_: Contribution years, working years

**Base part**, **first additional part**, **second additional part**:
The three parts of a CPP pension. The base part counts earnings up to the YMPE in every year, the first additional part counts the same earnings from 2019, and the second counts earnings between the YMPE and the YAMPE from 2024.
_Avoid_: Enhanced CPP, CPP2

**Drop-out**:
The months with the lowest earnings that the base part leaves out of its average: one for each month after 65, the over-65 drop-out, then a share of the rest, the general drop-out.
_Avoid_: Excluded years

**Start-age factor**:
What starting CPP at an age multiplies the pension by: less than 1 before 65, 1 at 65, and more than 1 after.
_Avoid_: Actuarial adjustment, early or late penalty

**CPP at 65**:
The monthly CPP pension a person's earnings record alone gives, as if it started the month after the balance date at the age-65 factor. The months of the balance date's year count as having no earnings. It compares with the age-65 estimate in My Service Canada Account.
_Avoid_: CPP estimate, projected CPP

**Post-retirement benefit**:
A lifelong top-up to a person's CPP pension, earned by each year they work while receiving it.
_Avoid_: PRB, CPP top-up

**Survivor's pension**:
The CPP pension paid to a surviving partner, based on the deceased partner's CPP pension and reduced when the survivor also draws their own.
_Avoid_: Widow's pension, spousal benefit, survivor benefit

**YMPE**:
The year's maximum pensionable earnings: the most of a year's earnings that the base part and the first additional part of CPP count.
_Avoid_: CPP limit, earnings cap

**YAMPE**:
The year's additional maximum pensionable earnings: the most of a year's earnings that the second additional part of CPP counts, from 2024.
_Avoid_: Second ceiling

**MPEA**:
The maximum pensionable earnings average: the average YMPE of the year a CPP pension starts and the four years before. Each past year's earnings are revalued to it.
_Avoid_: Average wage

**Phase-in rate**:
The share of a year's earnings up to the YMPE that the first additional part of CPP counts. The share rises each year from 2019 to 2023.
_Avoid_: Ramp, transition rate

**Basic exemption**:
The earnings a year must be above to count for CPP. A year at or below it counts as zero, and CPP contributions are paid only on the earnings above it.
_Avoid_: CPP minimum

**CPP contribution rates**:
The share an employee pays of the earnings each kind of CPP contribution is charged on: one rate for base contributions, one for first additional and one for second additional.
_Avoid_: CPP premium rate

**Maximum insurable earnings**:
The most of a year's pay that EI premiums are charged on.
_Avoid_: EI limit, EI ceiling, MIE

**EI premium rate**:
The share of their pay, up to the maximum insurable earnings, that an employee pays in EI premiums.
_Avoid_: EI contribution rate

### Spending and outcomes

**Retirement spending**:
The household's yearly living spending from the first retirement date on, in today's dollars, apart from mortgage payments and one-time costs.
_Avoid_: Budget, withdrawal, income need

**Survivor spending**:
Retirement spending after the first death, as a share of the couple's.
_Avoid_: Widow's budget, single spending

**Sustainable spending**:
The highest retirement spending that lasts until the last death, given each person's retirement date.
_Avoid_: Safe spending, safe withdrawal amount, FI spending

**Earliest retirement date**:
The earliest pair of retirement dates, a set gap apart, at which a given retirement spending lasts until the last death.
_Avoid_: FIRE date, FI date, freedom date

**Headline**:
The answer a scenario is solved for: its sustainable spending or its earliest retirement date.
_Avoid_: Result, answer, FI number

**Plain projection**:
A scenario solved for neither headline, so its levers set the retirement spending and every retirement date.
_Avoid_: Unsolved scenario, fixed projection

**Lowest point**:
The smallest the household's investments get, in today's dollars, between the first retirement date and the last death. It is $0 when the money runs out.
_Avoid_: Low point, trough, minimum balance

**What's left**:
The household's investments at the last death, in today's dollars, before estate costs and before the tax owed on RRSPs and RRIFs at that death.
_Avoid_: Estate, legacy, ending balance, terminal value

**Spending rule**:
How retirement spending responds to investment results, for example a cut after a market fall.
_Avoid_: Withdrawal strategy, guardrails, flexible spending

### The mortgage

**Prepayment**:
A one-time payment against the mortgage balance, on top of the regular payments and within the prepayment privilege.
_Avoid_: Payoff, lump-sum payoff, extra payment

**Prepayment privilege**:
The most the mortgage contract lets the household prepay in a year without a penalty.
_Avoid_: Prepayment limit, lump-sum allowance

**Renewal rate**:
The interest rate assumed for every mortgage term after the current one.
_Avoid_: Future mortgage rate, renewal assumption

### Markets and uncertainty

**Investments**:
Every account of both partners: their RRSPs or RRIFs, TFSAs and non-registered accounts.
_Avoid_: Portfolio, savings, assets, nest egg

**Today's dollars**:
An amount expressed in the purchasing power of the balance date's year, with assumed inflation taken out of later years' amounts.
_Avoid_: Real dollars, constant dollars, inflation-adjusted dollars

**Future dollars**:
An amount as it will actually be paid in its own year, with inflation left in.
_Avoid_: Nominal dollars, current dollars

**Price index**:
A projection year's prices as a multiple of the balance date's year's, such as 1.05 after one year of 5% inflation. An amount in today's dollars times the price index is in future dollars.
_Avoid_: Inflation index, deflator

**Investment return**:
The yearly rate the household's investment accounts earn, with inflation left in.
_Avoid_: Growth rate, yield, rate of return

**Real return**:
The investment return with inflation taken out.
_Avoid_: Inflation-adjusted return, net return

**Stress test**:
A scenario rerun with one assumption made worse in a named way, such as a market fall in the first year of retirement.
_Avoid_: Stress scenario, adverse case, what-if

**Required return**:
The steady investment return at which a scenario's money only just lasts until the last death.
_Avoid_: Break-even return, hurdle rate, minimum rate of return

### Yearly figures

**Yearly figure**:
An amount the law sets for one year, such as a tax bracket, basic personal amount, contribution limit or benefit maximum.
_Avoid_: Rule data, parameter, constant

**Indexation**:
The yearly increase the law applies to a yearly figure, in line with prices or wages.
_Avoid_: Inflation adjustment, escalation

**Indexation factor**:
How much a year's indexation raises an amount that grows with prices, as a share of the year before's. Each jurisdiction publishes its own.
_Avoid_: Indexation rate, inflation factor

**Rule book**:
Every year's yearly figures under the inflation and wage growth assumed for each year: as published up to their last published year, and estimated after it.
_Avoid_: Rule set, tax tables

**Last published tax year**:
The last tax year whose yearly figures are all published. Later years' figures are estimated.
_Avoid_: Current tax year, latest year

### Tax

**Net income**:
A person's income for a year as the tax return counts it, with any capital gain counted at the capital gains inclusion rate, and less their RRSP contributions, the additional CPP deduction and the OAS recovery tax. It is never below $0. It decides how much of a shrinking credit a person keeps.
_Avoid_: Take-home pay, after-tax income

**Additional CPP deduction**:
The first additional and second additional CPP contributions, which come off a person's income before tax. Their base contributions are a credit amount instead.
_Avoid_: Enhanced CPP deduction

**Taxable income**:
A person's net income less the return's last deductions, such as the lifetime capital gains exemption. The tax brackets apply to it.
_Avoid_: Assessable income

**Capital gains inclusion rate**:
The share of a capital gain that counts as income.
_Avoid_: Taxable portion

**Tax bracket**:
A slice of taxable income taxed at one rate. Its threshold is the taxable income it starts above.
_Avoid_: Tax band, tax tier

**Credit amount**:
An amount that lowers a person's tax by its value times the credit rate: at a rate of, say, 10%, a credit amount of $1,000 takes off $100. The BC tax reduction credit isn't one, because it comes straight off the tax.
_Avoid_: Tax credit, claim amount

**Credit rate**:
What each dollar of a credit amount takes off a person's tax: the lowest tax bracket's rate.
_Avoid_: Appropriate percentage

**Non-refundable credits**:
A person's credit amounts added up and multiplied by the credit rate. They come off the person's tax, and never take it below $0.
_Avoid_: Tax refund

**Basic personal amount**:
The credit amount everyone gets, which leaves about that much of their income untaxed. The federal one falls from a maximum to a minimum as net income passes through the fourth tax bracket.
_Avoid_: Personal exemption, tax-free amount

**Age amount**:
A credit amount, federal and BC, for a person who is 65 or older by the end of the year. It shrinks to nothing as net income rises.
_Avoid_: Seniors' amount, age credit

**Pension income amount**:
A credit amount, federal and BC, for a person who is 65 or older by the end of the year and has a RRIF: the year's RRIF payments, up to a maximum that never grows. CPP, OAS and RRSP withdrawals don't count for it.
_Avoid_: Pension credit, pension amount

**Seniors' credit amounts**:
The age amount and the pension income amount, which a person can get from the year they turn 65.
_Avoid_: Senior credits

**Canada employment amount**:
A federal credit amount for a person with pay: the pay itself, up to a yearly maximum.
_Avoid_: Employment credit, work expenses

**BC tax reduction credit**:
A credit that takes a set number of dollars off BC tax for a person with a low net income, and shrinks to nothing as net income rises.
_Avoid_: Low-income credit

**OAS recovery tax**:
The tax that takes back part or all of a person's OAS pension: a share of their net income above the OAS recovery threshold, before the tax itself comes off that income, and never more than the year's OAS.
_Avoid_: OAS clawback, clawback

**OAS recovery threshold**:
The net income, before the OAS recovery tax comes off it, above which a person pays that tax. It grows with prices.
_Avoid_: Clawback threshold, minimum income recovery threshold

**Pension income splitting**:
The yearly election by which a couple moves part of one partner's eligible pension income onto the other partner's tax return.
_Avoid_: Pension splitting, income splitting
