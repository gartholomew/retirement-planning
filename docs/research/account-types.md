# Account types: RRSP, TFSA, RRIF and non-registered

How the accounts a BC couple saves and retires with work, going in and coming out, as the rules stand for the **2026 tax year**, with anything already announced for 2027. Researched 2026-11-12 for [issue #2](https://github.com/gartholomew/retirement-planning/issues/2).

This primer is about account mechanics. Three sibling primers cover the neighbouring topics, and this one points to them rather than repeating them:

- Tax rates, credits, the taxation of interest, dividends and capital gains, withholding rates and pension income splitting: the BC tax primer, `docs/research/bc-tax-rules.md` on branch `research/bc-tax-rules`.
- CPP and OAS: `docs/research/cpp-oas.md` on branch `research/cpp-oas`.
- Which account to draw from first: `docs/research/drawdown-and-benefit-timing.md` on branch `research/drawdown-and-benefit-timing`.

Every example figure below is invented, for a fictional household.

## Findings

- **RRSP room is per person and comes from last year's pay.** Each year's new room is the lesser of 18% of the previous year's earned income and the RRSP dollar limit, less the previous year's pension adjustment; unused room carries forward without limit [L1]. The dollar limit is $33,810 for 2026, $35,390 for 2027 and $36,390 for 2028 [C1]. Because room is based on the previous year, the last working year still creates room that can be used the year after retiring, and then new room stops.
- **An employer match into a group RRSP is taxable pay that the employee then deducts.** The employer's contribution is a taxable benefit, reported on the T4 under code 40 [C2][C3]. The employer need not withhold income tax on it when it has reasonable grounds to believe the employee can deduct it [C3], so with enough room the match is tax-neutral in the year. It uses the employee's own RRSP room. It is pensionable for CPP, and insurable for EI only when the employee can withdraw it [C3]. A projection can model it as extra employment income plus an equal RRSP contribution by that person, drawn from that person's room. A match paid into a deferred profit sharing plan (DPSP) instead is not taxable pay but reduces the next year's room through the pension adjustment [L11][L12][L1], so which plan receives the match is a household fact the planner has to ask for.
- **Contributing and deducting are separate events.** Contributions made up to 60 days after year end count for the year [L1]; a contribution need not be deducted in the year it is made and can be carried forward [C4]. Up to $2,000 over the limit is tolerated; beyond that the excess is taxed at 1% a month [C4]. Withdrawals do not restore RRSP room [L1].
- **A spousal RRSP moves future income to the other partner, with a three-year attribution rule.** The contributor uses their own room and takes the deduction; the partner owns the account and is taxed on withdrawals. If the contributor paid into any spousal RRSP for that partner in the year of a withdrawal or the two years before, the withdrawal is taxed to the contributor, up to the amount of those contributions [L1][C4]. Once the money is in a spousal RRIF, payments up to the yearly minimum are exempt from this rule [L2].
- **An RRSP must become a RRIF, an annuity or cash by 31 December of the year its owner turns 71** [L1][C4]. A RRIF then has a yearly minimum withdrawal: the 1 January value times a factor for the owner's age on 1 January, which is 1 ÷ (90 − age) below 71, 5.28% at 71, rising to 20% from 95 [L2][L3]. There is no minimum in the year the RRIF is opened, and the owner can elect, before the first payment, to use a younger spouse's age [L2][C4]. The factors are fixed in regulation, unchanged since 2015.
- **At the first death, registered accounts can pass to the surviving spouse without tax.** Otherwise the whole value of an RRSP or RRIF is taxed as the deceased's income in the year of death [L1][L2]. A spouse can continue a RRIF as successor annuitant, or receive an RRSP or RRIF and deduct it by transferring it to their own plan [L2][C4]. A spouse can become successor holder of a TFSA, or receive it and re-contribute it without using their own room by the end of the following year [L14][L4]. The BC tax primer covers non-registered property at death (a deemed sale, except on transfer to a spouse).
- **Federal Budget 2026 proposes ending the conversion at 71.** It announces an intention to merge the RRSP and RRIF into a single "RRSP for life", keep minimum withdrawals after 71, and consult on a spousal successor-holder feature and direct tax-free transfers at death; comments close 8 January 2027 [D1]. Nothing is drafted or in force.
- **TFSA room is $7,000 for 2026, and $109,000 in total for someone who has been 18 or older and resident in Canada every year since 2009** [L4][C5]. Withdrawals are added back to room on 1 January of the following year [C5]. Income and withdrawals are tax-free and do not affect OAS, GIS, EI, the Canada child benefit, the Canada workers benefit or the GST credit [C6]. The 2027 limit was not yet published on 2026-11-12; by the statutory formula it will be $7,000 or $7,500 [L4].
- **In a non-registered account, tax follows whose money it was, not whose name is on the account.** Income on a joint account is split by contribution [C7]. Income and capital gains on property one spouse gives or lends to the other are taxed back to the giver [L5][L6], except for fair-value sales, loans at the prescribed rate (3% in the fourth quarter of 2026), spousal RRSP premiums and TFSA contributions [L7][C8]. Cost base is averaged across identical holdings [L8].
- **The engine needs few yearly figures for accounts, and most are fixed in law.** Only the RRSP dollar limit (published by the CRA years ahead) and the TFSA dollar limit (published each November for the next year) change annually; the RRIF factors, withholding rates, the 18% rate, the $2,000 cushion and the 1% penalties are statutory. Per-person figures come from each person's own documents: RRSP deduction limit from the notice of assessment, pension adjustment from the T4, TFSA room from the CRA.

## Terms

- **Registered account:** an account registered with the CRA under the Income Tax Act, which gives it special tax treatment. RRSPs, RRIFs and TFSAs are registered; a non-registered account is an ordinary taxable investment account.
- **Annuitant / holder:** the person an RRSP or RRIF belongs to for tax purposes is its *annuitant*; the owner of a TFSA is its *holder*. The Act defines each of these as a single individual, so every registered account belongs to one person and there are no joint RRSPs, RRIFs or TFSAs [L1][L2][L14].
- **Contribution room / deduction limit:** the most a person can put in (TFSA) or deduct (RRSP) for a year without penalty.
- **Earned income:** the income that creates RRSP room, defined in the Act. Mainly employment income, self-employment income and net rental income [L1]. Pensions, RRIF income, CPP and OAS retirement benefits, interest, dividends and capital gains are not earned income.
- **Pension adjustment (PA):** a figure on the T4 (box 52) that measures the value of benefits earned in an employer pension plan or DPSP that year. It reduces the next year's RRSP room [L1][C4].
- **Fair market value (FMV):** what a property would sell for on the open market.

## RRSP

A **registered retirement savings plan (RRSP)** is a tax-deferred account. Contributions are deductible from income, growth inside the account is not taxed, and every dollar withdrawn is taxed as ordinary income in the year it comes out.

### Contribution room

The Act defines a person's **RRSP deduction limit** for a year as [L1]:

> unused room at the end of last year
> \+ the lesser of (the RRSP dollar limit for this year) and (18% of last year's earned income), less last year's pension adjustment
> \+ any pension adjustment reversal, less any past service pension adjustment

The last line only arises for members of employer pension plans, which v1 does not model.

| Year | RRSP dollar limit | Earned income in the previous year needed to reach it | Source |
| --- | --- | --- | --- |
| 2025 | $32,490 | $180,500 | [C1] |
| 2026 | $33,810 | $187,833 | [C1] |
| 2027 | $35,390 | $196,611 | [C1] |
| 2028 | $36,390 | $202,167 | [C1] |

The middle column is the dollar limit divided by 18%, computed here. The Act sets each year's RRSP dollar limit equal to the previous year's **money purchase limit**, a figure defined for employer pension plans [L1], which is why the CRA can publish it one to two years ahead [C1].

Unused room carries forward indefinitely: the definition of unused room simply rolls last year's balance into this year's [L1]. A person finds their figure on their latest notice of assessment [C4].

**Example (invented):** a partner earned $90,000 of salary in 2025 and has no pension adjustment. Their new room for 2026 is 18% × $90,000 = $16,200, which is below the $33,810 cap. If they had $20,000 of unused room at the end of 2025, their 2026 deduction limit is $36,200.

**Why it matters to a projection:**

- Room must be tracked per person per year, because it determines how much of each year's saving can go into an RRSP and how much must go to a TFSA or non-registered account.
- New room lags earned income by a year. A person who stops work part-way through year Y earns room in year Y+1 from their year-Y pay, and none after that. Phased retirement (part-time earnings) keeps creating smaller amounts of room.
- Withdrawals do not restore room. The unused-room formula has no term that adds withdrawals back [L1]. This is the main structural difference from a TFSA.
- The starting balance of unused room is a household-profile input, not something the engine can derive.

### The deduction

Contributions reduce taxable income through a deduction on line 20800 of the return [L1][C4]. Three timing rules matter:

- **The 60-day window.** Contributions made up to 60 days after the end of a year can be deducted for that year [L1]. For the 2026 tax year that is 1 March 2027 (computed here; the CRA's own statement of the 2026 date was not read). For 2025 the CRA gave 2 March 2026 [C4].
- **Deferring the deduction.** A contribution does not have to be deducted in the year it is made. Undeducted contributions "may be carried forward and claimed for future years" [C4]. A household might contribute while working but deduct later, in a higher-income year. The deduction is worth the person's marginal rate in the year it is claimed (see the BC tax primer).
- **Age limit.** "The year you turn 71 is the last year in which you can make a contribution to your RRSP" [C4]. A person older than 71 who still has room can contribute to a spousal RRSP until the end of the year their spouse turns 71 [C4].

### Over-contribution

Contributions beyond the deduction limit are tolerated up to a cumulative $2,000 (for people 18 or older); the excess above that is taxed at 1% per month until it is withdrawn or absorbed by new room [C4]. Mandatory contributions to a group RRSP are not subject to the 1% tax in the year they are made, though they may be the following year [C4]. A projection can treat the deduction limit as a hard cap and ignore the $2,000 cushion.

### Employer match in a group RRSP

A **group RRSP** is a set of individual RRSPs that an employer arranges with one financial institution, with contributions taken through payroll. Each member's account is still their own RRSP. A common arrangement is for the employer to match some fraction of the employee's own contribution.

**How the employer's contribution is taxed** [C3]:

- "Contributions you make to your employee's RRSP ... are considered to be a taxable benefit for the employee." Amounts deducted from the employee's own pay and remitted for them are the employee's own contribution, not a benefit.
- The employer reports the benefit on the T4 under code 40 [C2], as part of employment income.
- **Income tax:** the employer does not have to withhold income tax on the contribution if it has reasonable grounds to believe the employee can deduct it for the year [C3].
- **CPP and EI:** employer contributions "are generally paid in cash and are pensionable and insurable". They are non-cash, and not insurable for EI, if the employee cannot withdraw the money from the group RRSP before retiring or leaving the job (apart from Home Buyers' Plan and Lifelong Learning Plan withdrawals) [C3]. The guide does not say whether such restricted contributions remain pensionable for CPP.

**How it counts against room:** the Act allows a deduction for premiums "paid by the taxpayer" to an RRSP of which the taxpayer is the annuitant, capped by the taxpayer's RRSP deduction limit [L1]. The employer's contribution goes into the employee's own RRSP and is taxed as the employee's pay, so it is treated as a premium paid on the employee's behalf. The CRA's withholding rule assumes exactly this: the employer may skip income tax because "the employee can deduct the contribution" [C3]. The income inclusion and the deduction cancel, and matched dollars and the employee's own dollars draw on the same room. No CRA page read for this primer says in so many words that the employer's contribution is the employee's premium (see Open questions).

**A match into a DPSP is different.** Some employers pay the matching portion into a deferred profit sharing plan rather than the group RRSP. The Act excludes from taxable employment benefits any benefit "derived from the contributions of the taxpayer's employer to or under a deferred profit sharing plan" (a list that includes registered pension plans but not RRSPs) [L11]. Instead, the employee's "pension credit ... under a deferred profit sharing plan" is part of their pension adjustment [L12], reported in box 52 of the T4 [C4], which reduces the employee's RRSP room the following year [L1]. The DPSP contribution limit is half the money purchase limit: $17,695 for 2026 [C1]. Vesting rules for DPSPs were not researched here.

**What a planner needs to model a group RRSP match** (facts for the later fidelity decision):

- Per person: the employee contribution rate, the employer match formula (for example 50% of employee contributions up to 4% of salary, invented), and whether the match goes into the RRSP or a DPSP.
- For an RRSP match: add the match to that person's employment income, add it to that person's RRSP contributions, and subtract it from that person's room. Net income tax effect in the year: none, if room allows.
- For a DPSP match: add it to a separate account (or the RRSP balance, if fidelity allows), do not add it to income, and reduce the next year's room by the same amount.
- The match only exists while the person is employed, so it ends at each person's retirement date.
- Small second-order effects: an RRSP match is pensionable, so it raises CPP contributions slightly and, below the earnings ceiling, future CPP. It also counts as earned income, so it creates 18% of itself in next year's room (both follow from the match being employment income [C3][L1]).

### Spousal RRSP and attribution

A **spousal RRSP** is an RRSP owned by one partner (the annuitant) to which the other partner (the contributor) contributes. The contributor deducts the contribution, up to the contributor's own deduction limit less what the contributor deducted for their own RRSP [L1]. The money and all future withdrawals belong to the annuitant and are taxed as the annuitant's income. The point is to even out the partners' retirement incomes, so that both use the lower brackets.

**The attribution rule** [L1]: if the annuitant withdraws from a spousal RRSP, the contributor must include in their own income the lesser of

- the total the contributor paid into any spousal RRSP for that partner in the year of the withdrawal and the two preceding years, and
- the amount withdrawn.

The rule does not apply when the partners are living apart because of a breakdown of the relationship, when either is non-resident, in the year the contributor dies, or to the deemed income at the annuitant's death [L1][C4]. The same rule carries over to a spousal RRIF, but only to the part of a year's withdrawals above the RRIF minimum [L2].

The Act's general rule that income on money given to a spouse is taxed back to the giver (see Non-registered accounts) explicitly does not apply to deductible spousal RRSP premiums [L7].

**Why it matters to a projection:**

- A spousal RRSP moves future retirement income from the contributor to the annuitant. This is separate from pension income splitting (BC tax primer): splitting is an annual election available only on eligible pension income, which for RRIF income starts at 65; a spousal RRSP shifts all withdrawals, at any age, but has to be arranged years in advance.
- The three-year window makes withdrawals soon after the last spousal contribution taxable to the higher earner. A projection that models early RRSP withdrawals from a spousal plan needs the last three years of spousal contributions.

### Withdrawals and withholding

Every RRSP withdrawal is added in full to the annuitant's income for the year [C4]. The financial institution withholds tax at 10%, 20% or 30% depending on the size of each withdrawal; this is a prepayment, settled on the return. The BC tax primer covers the rates and why a yearly projection can ignore withholding except for cash-flow timing.

The Home Buyers' Plan and the Lifelong Learning Plan allow tax-free withdrawals that must be repaid. Neither is covered here.

## RRIF

A **registered retirement income fund (RRIF)** is the payout form of an RRSP. Money moves into it from an RRSP without tax [C4]; inside, it keeps growing tax-free; every payment out is taxed as income. The difference from an RRSP is that a RRIF accepts no new contributions (other than transfers from registered plans) and must pay out at least a minimum amount each year.

### The conversion deadline

An RRSP cannot continue past "the end of the year in which the annuitant attains 71 years of age" [L1]. By then the owner must choose, in any mix, to [C4]:

- transfer the RRSP to a RRIF (no immediate tax),
- use it to buy an annuity (no immediate tax), or
- withdraw it as cash (fully taxable that year).

A person can convert earlier, at any age. Converting earlier than 71 gives access to RRIF treatment, which matters for two reasons covered in the BC tax primer: RRIF payments from 65 count as eligible pension income (for the pension income amount and for pension income splitting), whereas lump-sum RRSP withdrawals never do; and RRIF payments up to the minimum carry no withholding.

### Minimum withdrawals

The Act defines the **minimum amount** for a RRIF as nil in the year the fund is opened, and for each later year [L2]:

> minimum = fair market value of the fund on 1 January × the prescribed factor

The factor depends on the annuitant's age in whole years on 1 January. If the annuitant elects, before any payment is made, the factor uses the age of their spouse or common-law partner instead [L2]; the CRA adds that the election is made on the original application and cannot be changed [C4]. Electing a younger spouse's age lowers the minimum.

The factors are in section 7308 of the Income Tax Regulations [L3]:

| Age on 1 January | Factor | Age | Factor | Age | Factor |
| --- | --- | --- | --- | --- | --- |
| under 71 | 1 ÷ (90 − age) | 79 | 6.58% | 87 | 9.55% |
| 71 | 5.28% | 80 | 6.82% | 88 | 10.21% |
| 72 | 5.40% | 81 | 7.08% | 89 | 10.99% |
| 73 | 5.53% | 82 | 7.38% | 90 | 11.92% |
| 74 | 5.67% | 83 | 7.71% | 91 | 13.06% |
| 75 | 5.82% | 84 | 8.08% | 92 | 14.49% |
| 76 | 5.98% | 85 | 8.51% | 93 | 16.34% |
| 77 | 6.17% | 86 | 8.99% | 94 | 18.79% |
| 78 | 6.36% | | | 95 or older | 20.00% |

Under 71 the formula gives 4.00% at 65 and 5.00% at 70. A separate, slightly different table in subsection 7308(3) applies only to funds that have accepted no new money since 1992 [L3]; a new projection can ignore it. The current table dates from 2015 (2015, c. 36, s. 23) [L3]. The Act also carried one-off reduced minimums for 2008 and 2020 [L2], so a past precedent exists for temporary changes in a market downturn.

**Example (invented):** a RRIF worth $400,000 on 1 January 2026, owner aged 74 on that date, no spousal election: minimum for 2026 = $400,000 × 5.67% = $22,680.

**Why it matters to a projection:**

- The minimum is a floor on taxable income every year after conversion, whatever the household spends. It is the main reason RRIF balances become taxable whether or not the money is needed.
- The minimum is computed once a year from the 1 January value, so a yearly engine that steps from 1 January to 31 December matches the rule naturally.
- The engine needs the conversion year as a lever (any year up to 71) and the spouse's-age election as a per-RRIF flag.

### What counts as eligible pension income

RRIF payments are eligible pension income for the pension income amount and pension income splitting when the recipient is 65 or older at year end, or at any age when received because of a spouse's death. Lump-sum RRSP withdrawals never qualify. The BC tax primer covers this in full, with its sources.

### At death

When the last annuitant of a RRIF dies, they are deemed to have received the whole fair market value of the fund immediately before death, which is taxed on their final return [L2], unless the fund passes to a spouse:

- **Successor annuitant:** if the owner elected it (in the contract or will), or the executor consents and the carrier agrees, the surviving spouse simply becomes the annuitant and payments continue to them [L2][C4]. Nothing is taxed at the first death.
- **Spouse as beneficiary:** the spouse receives the funds, includes them in income and can deduct an equal amount by transferring them to their own RRSP or RRIF [C4].

An RRSP works the same way at death: the fair market value is included in the deceased's income [L1], with an offsetting deduction when the funds pass to a surviving spouse who transfers them to their own RRSP or RRIF [C4].

## TFSA

A **tax-free savings account (TFSA)** is funded with after-tax money. Contributions are not deductible; growth and withdrawals are never taxed.

### Contribution room

The Act defines **unused TFSA contribution room** at the end of a year as [L4]:

> last year's unused room + withdrawals made last year + this year's TFSA dollar limit − this year's contributions

The dollar limit is credited for every year in which the person is 18 or older and resident in Canada at any time, starting in 2009 [L4]. Room accrues whether or not a TFSA is opened. Unused room carries forward [C5].

| Years | Dollar limit each year | Source |
| --- | --- | --- |
| 2009–2012 | $5,000 | [L4][C1] |
| 2013–2014 | $5,500 | [L4][C1] |
| 2015 | $10,000 | [L4][C1] |
| 2016–2018 | $5,500 | [C1] |
| 2019–2022 | $6,000 | [C1] |
| 2023 | $6,500 | [C1] |
| 2024–2026 | $7,000 | [C1][C5] |
| 2027 | not yet published | [C1] |

The total for a person who has qualified every year since 2009 is $109,000 by 2026 (computed here from the table).

**How the limit is set:** from 2016, the limit is $5,000 indexed to inflation for each year after 2009 under the Act's general indexing rule, rounded to the nearest $500 [L4]. It only moves when cumulative inflation crosses a $500 step.

**Over-contribution:** any excess is taxed at 1% of the highest excess in each month it exists [L9]. There is no $2,000 cushion.

### Withdrawals and re-contribution

Withdrawing does not reduce room permanently: "you will regain the same amount as new available contribution room on January 1 of the following year" [C5]. Re-contributing the same amount in the same year, without other room, is an over-contribution.

**Why it matters to a projection:** the engine has to track TFSA room per person, add withdrawals back the following January, and cap contributions at room. Strategies that move RRIF money into a TFSA (see the drawdown primer) depend on exactly this room.

### Tax and benefits

Income earned and amounts withdrawn are "generally tax-free, even when you make a withdrawal" [C6]. TFSA income and withdrawals do not affect eligibility for Old Age Security, the Guaranteed Income Supplement, Employment Insurance, the Canada child benefit, the Canada workers benefit or the GST credit [C6]. Because TFSA withdrawals are not income, they also do not count toward the OAS recovery tax threshold or the age amount (both tested on net income; see the BC tax primer).

### Between spouses

The attribution rules described under Non-registered accounts do not apply to money one spouse gives the other to contribute to the other's TFSA, while it stays in the TFSA [L7]. So a higher-earning partner can fund both TFSAs, up to each partner's own room, without tax consequences.

### At death

A surviving spouse can take over a TFSA in one of two ways:

- **Successor holder:** the Act treats the survivor as the account's holder "at and after the death" if they acquire all of the deceased's rights as holder [L14], which happens when the contract or will names them as the new holder [C9]. The account continues as the survivor's TFSA.
- **Beneficiary:** the account ends, and the survivor receives a payment out of it. The survivor can put that payment into their own TFSA as an **exempt contribution**, which uses none of their own room, up to the amount received, by the end of the calendar year after the death, by designating it on a prescribed form within 30 days of contributing [L4][C9].

Either way the survivor can end up holding both partners' TFSA savings tax-free, without needing extra room. How income earned in the account between the death and the payout is taxed was not researched (see Open questions).

## Non-registered accounts

A **non-registered account** is an ordinary brokerage or bank account. Anyone can contribute any amount; there is no deduction and no shelter. Investment income is taxed every year, and gains are taxed when an investment is sold.

### Adjusted cost base

The **adjusted cost base (ACB)** of an investment is, for tax purposes, what it cost, adjusted by the rules in section 53 of the Act [L10]. A **capital gain** is the sale proceeds less the ACB (and selling costs). When a person holds several identical units (shares of the same company, units of the same fund) bought at different prices, the Act averages them: after each purchase, every unit's ACB is the total cost of all units held divided by the number held [L8]. Selling some units does not change the ACB per unit of the rest.

**Example (invented):** buy 100 units at $10 and later 100 at $14. ACB per unit = ($1,000 + $1,400) ÷ 200 = $12. Selling 50 units at $15 realises a gain of 50 × ($15 − $12) = $150, of which half is taxable.

**Why it matters to a projection:** to tax a sale, the engine needs the ACB of what is sold. A simple model keeps one pooled ACB per non-registered account per person, adds contributions and reinvested distributions to it, and on each withdrawal treats the ACB share as proportional (average cost). Each holding's ACB at the start of the projection is a household-profile input.

### How interest, dividends and capital gains are taxed

The BC tax primer covers the rates; in brief, with that primer's sources:

- **Interest** is taxed in full every year as it is earned, even if it is not paid out (for example compound GICs) [C7].
- **Canadian dividends** are grossed up and earn a dividend tax credit; the gross-up raises net income for the OAS recovery tax and the age amount.
- **Capital gains** are taxed only when realised, at one half; gains accrued but unrealised are taxed on death unless the property passes to a spouse.

For a projection this means the yearly return on a non-registered account has to be split into its components (interest, eligible dividends, realised gains, unrealised growth), because each is taxed differently and at a different time. How finely to split it is a fidelity decision for a later ticket.

### Joint ownership

Unlike registered accounts, non-registered accounts can be held jointly. For tax, what counts is whose money went in: for joint bank accounts and joint investments, "generally you report your share of the interest based on how much you contributed" [C7]. A joint account funded entirely by one partner is taxed entirely to that partner, whatever the account title says.

### Attribution between spouses

**Attribution** is the rule that taxes income on money one spouse gives or lends to the other back to the one who gave it.

- **Income:** if a person transfers or lends property to their spouse or common-law partner, any income or loss from that property (or property substituted for it) is taxed as the transferor's [L5].
- **Capital gains:** taxable capital gains and allowable losses on transferred or lent property are likewise taxed to the transferor [L6].

A related rule sets the tax cost of a gift between spouses. When one spouse transfers capital property (such as shares) to the other, both resident in Canada, the property is deemed sold at its ACB and acquired by the recipient at that same ACB, unless the transferor elects otherwise on their return [L13]. So a gift between spouses triggers no gain at the time, and the eventual gain is attributed back to the giver.

The main exceptions to attribution [L7]:

- **Sale at fair value:** the transferor receives property worth at least as much, and elects out of the rollover at cost just described, so any gain to date is taxed to the transferor at the time of the sale.
- **Loan at the prescribed rate:** interest is charged at least at the CRA's prescribed rate in force when the loan was made (or an arm's-length rate, if lower), and each year's interest is paid within 30 days after year end. The prescribed rate for such loans is 3% for the fourth quarter of 2026 [C8]; the rate is locked for the life of the loan.
- **Spousal RRSP premiums** that are deductible, and **contributions to the spouse's TFSA** while the money stays in the TFSA.
- Income attribution stops for any period the partners are living apart because of a relationship breakdown; capital-gains attribution also stops then, if they jointly elect it (subsection 74.5(3)).

**Why it matters to a projection:** a household where one partner earns much more will often hold non-registered savings that were built from the higher earner's pay. If the planner lets the user put such savings in the lower earner's name, it will understate tax unless it models attribution. The options for a later ticket range from treating the account's owner as the taxpayer (simple, and correct when each partner saved from their own income) to tracking the source of each account's money.

## Yearly figures and where they are published

| Figure | 2026 | 2027 | How it changes | Published by | Format |
| --- | --- | --- | --- | --- | --- |
| RRSP dollar limit | $33,810 | $35,390 (2028: $36,390) | Equals the previous year's money purchase limit | CRA limits page [C1] | HTML table, one to two years ahead |
| RRSP rate on earned income | 18% | 18% | Statutory | Income Tax Act s. 146(1) [L1] | Statute |
| RRSP over-contribution cushion and penalty | $2,000; 1% a month | same | Statutory | Guide T4040 [C4] | HTML guide |
| DPSP limit (half the money purchase limit) | $17,695 | $18,195 | Follows the money purchase limit | CRA limits page [C1] | HTML table |
| TFSA dollar limit | $7,000 | not yet published | $5,000 indexed from 2009, rounded to $500 | CRA limits page [C1] and room page [C5]; formula in s. 207.01(1) [L4] | HTML; usually announced in November |
| RRIF minimum factors | table above | same | Statutory; last changed 2015 | Income Tax Regulations s. 7308(4) [L3] | Statute |
| RRSP and RRIF withholding rates | 10%, 20%, 30% | same | Statutory | See the BC tax primer | Statute and CRA page |
| Prescribed interest rate (spousal loans) | 3% (Q4 2026) | not yet published | Set each quarter | CRA prescribed rates page [C8] | One HTML page per quarter |

Per-person figures that are not published but come from each person's own records, and so belong in the household profile:

- **RRSP deduction limit and unused contributions**, from the latest notice of assessment [C4].
- **Pension adjustment**, from box 52 of the T4, if the person is in a DPSP or employer pension plan [C4].
- **TFSA room**, from the CRA's online account or the person's own records; the CRA's calculation page explains the arithmetic [C5].
- **ACB** of each non-registered holding, from the brokerage or the household's own records.
- **Three years of spousal RRSP contributions**, if any spousal RRSP withdrawals are planned soon.

## Open questions and caveats

1. **The employee's deduction of a group RRSP match was not stated in words by any page read.** The conclusion that the employer's contribution is deducted by the employee, out of the employee's own room, rests on the Act (a premium to the employee's RRSP) [L1] and the T4130 rule that the employer need not withhold tax when it believes "the employee can deduct the contribution" [C3]. Guide T4040 and the line 20800 page, as read, do not mention group RRSP employer contributions. The final third of T4040 (characters 200,000 onward) was not read.
2. **CPP treatment of a restricted group RRSP match.** T4130 says contributions the employee cannot withdraw before retirement or leaving are "not insurable" for EI, but does not say whether they are pensionable for CPP; the benefits chart, as extracted, was ambiguous [C2][C3]. The effect is small.
3. **Group RRSP versus DPSP is a household fact to collect.** Some employers pay the match into a DPSP alongside the group RRSP. Employer pensions are out of v1 scope, but a DPSP match produces a pension adjustment that reduces RRSP room. Whether v1 models a DPSP is a scope question for the map.
4. **The 2027 TFSA limit was not published on 2026-11-12.** By the formula [L4] it is $7,000 or $7,500. A rough calculation here, using historical indexation factors not re-verified and the 2.6% factor for 2027 that the BC tax primer computed (itself not yet published by the CRA), gives an unrounded $7,372, which would round to $7,500. Treat that as an estimate until the CRA publishes it, usually in late November.
5. **"RRSP for life" is proposed, not law.** Budget 2026 announces the intention and consults until 8 January 2027 [D1]. If enacted, the conversion at 71 would go, minimum withdrawals after 71 would stay, and death rules might change (a spousal successor holder for RRSPs, direct transfers to a survivor's plans). No draft legislation or effective date exists. An engine that treats "convert by 71" and "minimum from the year after conversion" as separate rules would adapt more easily.
6. **2026 RRSP contribution deadline.** 1 March 2027 is computed here from the 60-day rule [L1]; the CRA's statement of the 2026-year date was not read.
7. **Not traced to a primary source:** how return-of-capital distributions reduce ACB, the superficial loss rule, and whether income earned on attributed income ("second-generation income") is itself attributed. The archived CRA bulletin IT-511R covers the attribution points but was not read.
8. **TFSA at death, remaining gaps.** The successor-holder and exempt-contribution rules are sourced [L4][L14][C9], but how income earned after death and before payout is taxed, and the CRA's subpages for successor holders and beneficiaries, were not read. The CRA notes that whether a successor holder designation works also depends on provincial succession law [C9].
9. **CRA guides read are for the 2025 tax year.** Guide T4040 is Rev. 25, for 2025 returns [C4]. The rules quoted from it are unchanged in the Act as consolidated to 2026-10-19 [L1][L2], but its dated examples (such as the 2 March 2026 deadline) are for 2025.
10. **Out of scope here:** the Home Buyers' Plan and Lifelong Learning Plan, locked-in accounts, FHSAs, employer pension plans and pension adjustment reversals.

## Sources

Canada Revenue Agency:

- [C1] "MP, DB, RRSP, DPSP, ALDA, TFSA limits, YMPE and the YAMPE", page dated 2026-10-28. https://www.canada.ca/en/revenue-agency/services/tax/registered-plans-administrators/pspa/mp-rrsp-dpsp-tfsa-limits-ympe.html
- [C2] "Determine if a benefit is taxable" (benefits chart), page dated 2026-08-21: row "Contributions to savings and pension plans". https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/benefits-allowances/benefits-allowances-chart.html
- [C3] Guide T4130, "Employers' Guide – Taxable Benefits and Allowances", section "Registered retirement savings plans (RRSPs)" and its "Payroll deductions" subsection. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4130/employers-guide-taxable-benefits-allowances.html
- [C4] Guide T4040, "RRSPs and Other Registered Plans for Retirement", Rev. 25 (2025 tax year): chapter 2 (contributions, age limit, excess contributions, deduction limit), maturity, spousal withdrawals, death of an annuitant, and RRIF chapters. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4040/rrsps-other-registered-plans-retirement.html
- [C5] "Calculate your TFSA contribution room", page dated 2026-02-20. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account/contributing/calculate-room.html
- [C6] "What is a TFSA", page dated 2026-09-17. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account/what.html
- [C7] "Line 12100 – Interest and other investment income", page dated 2026-01-20. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12100-interest-other-investment-income.html
- [C8] "Prescribed interest rates, fourth calendar quarter 2026", page dated 2026-08-28. https://www.canada.ca/en/revenue-agency/services/tax/prescribed-interest-rates/2026-q4.html
- [C9] "What happens when a TFSA holder dies", page dated 2026-10-06. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account/death-of-holder/what-happens.html

Department of Finance:

- [D1] Budget 2026, "Tax measures: Supplementary information", section "Registered Retirement Savings Plan", date modified 2026-11-05. https://budget.canada.ca/2026/report-rapport/tm-mf-en.html

Legislation, Justice Laws website, current to 2026-10-19:

- [L1] Income Tax Act, section 146 (RRSPs): definitions of earned income, RRSP deduction limit, RRSP dollar limit, unused RRSP deduction room and spousal plan in subsection (1); maturity by 71 in paragraph (2)(b.4); deductions in subsections (5) and (5.1); spousal attribution in subsections (8.3) to (8.7); death in subsection (8.8). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.html
- [L2] Income Tax Act, section 146.3 (RRIFs): definitions of annuitant and minimum amount in subsection (1); spousal attribution in subsections (5.1) to (5.5); death in subsection (6). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.3.html
- [L3] Income Tax Regulations, section 7308 (prescribed RRIF factors), current to 2026-10-19. https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._945/section-7308.html
- [L4] Income Tax Act, section 207.01 (TFSA definitions: TFSA dollar limit, unused TFSA contribution room; survivor as successor holder in subsection (3)). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.01.html
- [L5] Income Tax Act, section 74.1 (attribution of income from property transferred or lent to a spouse). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-74.1.html
- [L6] Income Tax Act, section 74.2 (attribution of capital gains). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-74.2.html
- [L7] Income Tax Act, section 74.5 (exceptions: fair market consideration (1), loans at the prescribed rate (2), spousal RRSP premiums and TFSA contributions (12)). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-74.5.html
- [L8] Income Tax Act, section 47 (averaging the cost of identical properties). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-47.html
- [L9] Income Tax Act, section 207.02 (tax on excess TFSA amount). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-207.02.html
- [L10] Income Tax Act, section 54 (definition of adjusted cost base). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-54.html
- [L11] Income Tax Act, paragraph 6(1)(a), subparagraph (i) (benefits from employer contributions to a DPSP and other listed plans excluded from employment income). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-6.html
- [L12] Income Tax Regulations, subsection 8301(1) (pension adjustment includes the pension credit under a DPSP). https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._945/section-8301.html
- [L13] Income Tax Act, subsections 73(1) and (1.01) (transfer of capital property to a spouse deemed at adjusted cost base unless the transferor elects otherwise). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-73.html
- [L14] Income Tax Act, subsection 146.2(1), definition of holder (a survivor who acquires all the holder's rights becomes the holder). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-146.2.html

Notes on the sources:

- canada.ca pages were read with a fetch tool that summarises long pages; figures were taken only where the summary quoted them, and the statutes were read directly from the Justice Laws website.
- No secondary source is relied on for any figure. Web searches surfaced secondary pages on the group RRSP match and the 2027 TFSA limit; they were used only to locate the CRA pages above.
