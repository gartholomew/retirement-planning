# BC tax rules for a retirement projection, and yearly figures

Research primer for ticket #4. Written 2026-11-11; figures for 2026 and 2027 re-checked against their sources on 2026-11-12. Figures are for the **2026 tax year** unless a different year is named beside them. Every household in this document is fictional and every example figure is invented.

Source labels such as [F1] point to the [Sources](#sources) list at the end. "Computed here" marks a figure this primer derived from sourced inputs; it is not an official figure.

## Findings

- **Income tax is two separate calculations added together.** A BC resident pays federal tax on the federal brackets plus BC tax on the BC brackets, both applied to the same taxable income. For 2026 the federal rates are 14%, 20.5%, 26%, 29% and 33%, and the BC rates are 5.60%, 7.70%, 10.50%, 12.29%, 14.70%, 16.80% and 20.50% [F1][B1].
- **BC changed two things in 2026.** Its lowest rate rose from 5.06% to 5.60% for the 2026 tax year [B1], and it froze indexation of its bracket thresholds and its credit amounts for the 2027 to 2030 tax years, with indexation resuming in 2031 [B1][B2]. The freeze is in the BC Income Tax Act, section 4.52 (4.25) [B3]. Federal thresholds keep rising each January with the Consumer Price Index: 2.0% for 2026 [F2], and 2.6% for 2027. The CRA had not published the 2027 factor on 2026-11-12; 2.6% is computed here from Statistics Canada data [C1] and matches the 2027 credit amounts quoted in the federal Budget 2026 annex [D2].
- **Tax is assessed per person, not per household,** so how income is divided between partners changes the total. Pension income splitting lets one partner allocate up to 50% of eligible pension income to the other [F3]. RRIF payments qualify from age 65; lump-sum RRSP withdrawals, CPP and OAS never qualify [F4][L2].
- **Clawbacks stack on top of the bracket rates.** The OAS recovery tax takes 15% of net income above $95,323 (2026) [L7][F2]. The age amount shrinks by 15% of net income above $46,432 federally and $44,119 in BC [L2][B3][F2][B2]. Both are tested on each person's own net income, and both count the grossed-up value of dividends and the taxable half of capital gains.
- **Investment income is taxed three ways.** Interest is taxed in full, as it accrues [F12]. Half of a realised capital gain is taxed [L4]; a proposed increase to two thirds was cancelled [D4]. Canadian dividends are grossed up (38% eligible, 15% non-eligible) and then earn a federal and a BC dividend tax credit [L5][L6][B2].
- **Withholding is a prepayment, not the tax.** RRSP withdrawals have 10%, 20% or 30% withheld depending on the size of each withdrawal [F6]; RRIF payments have nothing withheld on the yearly minimum and the same rates on any excess [L8]. Final tax is settled on the return, so a yearly projection needs withholding only for cash-flow timing.
- **Payroll deductions for 2026** top out at $4,646.45 of CPP contributions and $1,123.07 of EI premiums per employee [F10]. For 2027 the base CPP rate falls, taking the main employee rate from 5.95% to 5.75% [F8][O1].
- **Two official sources are machine-readable.** The CRA's payroll formulas guide (T4127) publishes its rate and threshold tables as CSV files twice a year [F10], and Statistics Canada serves the Consumer Price Index through a JSON API with open cross-origin headers, from which both indexation factors can be reproduced [C1]. Every other source of yearly figures read for this primer is an HTML table.
- **What moves the result most** (computed here for invented households, 2026 rules): the progressive brackets applied per person, indexation, the OAS recovery tax, pension income splitting (worth about $2,700 to $4,800 a year in two examples) and the capital gains half inclusion. The age amount, dividend treatment, CPP and EI while working, and the BC indexation pause are medium; the pension income amount, BC tax reduction, spouse amount and the 2027 CPP rate cut are small; withholding and instalments only shift timing.
- **Some figures need a finer key than a tax year.** The OAS recovery tax is set by one year's income and collected from payments in a later July-to-June period [S1][L7]. The payroll tables are keyed by edition (January and July), and the July edition can carry catch-up rates that are not the annual rate [F10]. A rate changed mid-year appears on the return as a blended full-year rate [D1].

## Brackets and rates

A **tax bracket** is a range of taxable income taxed at one rate. Rates are **marginal**: each rate applies only to the slice of income inside its bracket, not to all income [F1]. **Net income** is total income less deductions such as RRSP contributions; it is the figure most clawbacks test. **Taxable income** is net income less a few further deductions, and is what the brackets apply to. For most retirees the two are equal.

### Federal, 2026 tax year

| Taxable income | Rate |
| --- | --- |
| $0 to $58,523 | 14% |
| $58,523.01 to $117,045 | 20.5% |
| $117,045.01 to $181,440 | 26% |
| $181,440.01 to $258,482 | 29% |
| Over $258,482 | 33% |

Source: [F1], page dated 2026-06-25. The lowest rate was cut from 15% to 14% effective 1 July 2025, which made the full-year rate 14.5% for 2025 and 14% "for 2026 and future tax years" [D1].

### BC, 2026 tax year

| Taxable income | Rate |
| --- | --- |
| $0 to $50,363 | 5.60% |
| $50,363.01 to $100,728 | 7.70% |
| $100,728.01 to $115,648 | 10.50% |
| $115,648.01 to $140,430 | 12.29% |
| $140,430.01 to $190,405 | 14.70% |
| $190,405.01 to $265,545 | 16.80% |
| Over $265,545 | 20.50% |

Source: [B1], last updated 2026-04-17. The federal page [F1] carries the same BC table. The province that applies is the one the person lives in on December 31 of the tax year [F1].

For comparison, the 2025 BC brackets had the same seven rates except the lowest, which was 5.06%, and thresholds of $49,279, $98,560, $113,158, $137,407, $186,306 and $259,829 [B1].

### How each is indexed

**Indexation** means raising dollar thresholds each year by an inflation factor so that inflation alone does not push people into higher brackets.

- **Federal:** each indexed amount is multiplied by A/B, where A is the average monthly Consumer Price Index for Canada over the 12 months ended September 30 before the tax year, and B is the same average for the 12 months before that. Averages are rounded to three decimals and results to the nearest dollar [L1]. The factor was 2.0% for 2026, 2.7% for 2025, 4.7% for 2024 and 6.3% for 2023 [F2].
- **BC:** the same formula using the Consumer Price Index for British Columbia [B3]. The factor was 2.8% for 2025 and 2.2% for 2026 [B2]. A negative factor is treated as zero [B3].

Both formulas use data that is complete once Statistics Canada publishes the September index in mid-October, so next year's factor is knowable about ten weeks before the year starts. Applying the formula to Statistics Canada's published series reproduces both official 2026 factors (2.0% federal, 2.2% BC) and gives **2.6% for the federal 2027 factor** and 2.4% for the BC factor that would have applied to 2027 without the freeze. Both 2027 values are computed here [C1]; the CRA page still had no 2027 column on 2026-11-12 [F2].

The federal Budget 2026 annex, dated 2026-11-05, corroborates 2.6%. It quotes three Canada caregiver credit figures "for 2027": $9,001, $2,812 and an income threshold of $21,136 [D2]. The CRA's 2026 values are $8,773, $2,740 and $20,601 [F2]. Indexing the unrounded amounts (2025 values times 1.020) by 2.6% reproduces the 2027 figures to within a dollar; 2.5% or 2.7% misses each by $3 to $21 (computed here). The annex also says the $9,001 provides "tax relief of up to $1,260", which is 14% of it, so the federal credit rate stays 14% for 2027.

### The BC freeze

BC Budget 2026 paused indexation for the 2027 to 2030 tax years; indexation resumes for 2031. The BC government's pages say the pause covers:

- the **bracket thresholds** [B1];
- the **basic personal tax credits**, which is the BC government's name for the table of credit amounts that includes the basic personal, spouse, age and disability amounts [B2];
- the **BC tax reduction credit** (see below) [B2].

The statute confirms it. Section 4.52 (4.25) of the BC Income Tax Act reads: "For the purpose of computing the tax payable by an individual for the 2027 to 2030 taxation years, no amount expressed in dollars in a relevant provision is to be adjusted in accordance with subsection (2), except an amount expressed in dollars in section 8.3 (6) [renter's tax credit]." The "relevant provisions" are the brackets, the personal credits, the tax reduction credit, the age credit, the medical expense threshold and the disability credit [B3].

Consequences for a year-by-year projection:

- For tax years 2027 to 2030 the BC thresholds and amounts equal the 2026 values, in nominal dollars. In a projection that works in inflation-adjusted dollars, they shrink in real terms each year of the freeze, so the same real income pays more BC tax.
- **There is no catch-up in 2031.** The indexing formula builds each year's amount from the previous year's amount [B3], so 2031 starts from the frozen 2026 values. The loss of four years of indexation is permanent under the law as written.
- The engine cannot apply one inflation assumption to every threshold. Each jurisdiction needs its own indexation rule per year, including "no change".

### Why this matters to a projection

Brackets set the marginal rate on every extra dollar of income, and so drive most drawdown decisions: whether to withdraw from an RRSP now or later, and which partner should receive income.

## Credits that matter in retirement

A **non-refundable tax credit** reduces tax owing but cannot reduce it below zero. Each is a dollar "amount" multiplied by a credit rate. The federal Act calls that rate "the appropriate percentage" [L2]; the Department of Finance states that "the rate applied to most non-refundable tax credits will continue to be the same as the lowest personal income tax rate" [D1], so 14% for 2026. BC's rule is the same: credits are "calculated by multiplying the base amount by the applicable percentage which is equal to the lowest personal income tax rate in effect for the year" [B2], so 5.60% for 2026.

| Amount | Federal 2026 [F2] | BC 2026 [B2] | BC indexed? [B2] |
| --- | --- | --- | --- |
| Basic personal amount | $16,452, falling to $14,829 at high incomes | $13,216 | Yes, paused 2027 to 2030 |
| Spouse or common-law partner amount, maximum | $16,452 | $11,317, reduced when the partner's income exceeds $1,132 | Yes, paused 2027 to 2030 |
| Age amount (65 or older at year end) | $9,208 | $5,927 | Yes, paused 2027 to 2030 |
| Net income above which the age amount is reduced | $46,432 | $44,119 | Yes, paused 2027 to 2030 |
| Net income at which the age amount reaches zero (computed here) | about $107,819 | about $83,632 | follows the two rows above |
| Pension income amount, maximum | $2,000 [F4][L2] | $1,000 | No |
| Canada employment amount, maximum | $1,501 | none listed | n/a |

What each one is:

- **Basic personal amount:** the income everyone can earn before paying tax. The federal amount shrinks gradually from $16,452 to $14,829 for net incomes between the 29% and 33% bracket thresholds [F2]. Worth up to $2,303 of federal tax and $740 of BC tax in 2026 (computed here: amount times credit rate).
- **Spouse or common-law partner amount:** a credit for supporting a partner with little or no income. It matters in years when one partner has almost no taxable income, for example after retiring early and before any pension starts.
- **Age amount:** an extra amount for people who have reached 65 by the end of the year. It is reduced by 15% of net income above the threshold, under both the federal Act and the BC Act [L2][B3]. The CRA's page for the 2025 return shows the same shape: the full $9,028 at net income of $45,522 or less, and nothing at $105,709 [F5]. Inside the reduction band the age amount adds 15% × 14% = 2.1 points to the federal marginal rate and 15% × 5.6% = 0.84 points to the BC one (computed here).
- **Pension income amount:** a credit on the first $2,000 (federal) or $1,000 (BC) of **eligible pension income**. Neither figure is indexed [L1][B2]. Eligibility is the same test used for pension income splitting, described in the next section. Worth up to $280 federal and $56 BC per person in 2026 (computed here).
- **Transfers between spouses:** a person who cannot use all of their age amount, pension income amount or disability amount, because their own tax is already zero, can transfer the unused part to their spouse or common-law partner [L3][B2]. A projection that computes each partner's tax separately needs this step or it will overstate tax for couples with one low-income partner.

**BC tax reduction credit.** A BC-only non-refundable credit for low net incomes. For 2026 the maximum is $690, reduced by 3.56% of net income above $25,570, reaching zero at $44,952; for 2025 it was $562, reaching zero at $40,807 [B2]. The BC page says Budget 2026 increased it "from $575 to $690 for the 2026 to 2030 tax years" [B2]; $575 is not the 2025 figure, and is presumably what ordinary indexation would have produced for 2026 (an inference, not stated on the page). In the Act the $690 is the base amount with no end date: it was exempted from indexation for 2026, is frozen for 2027 to 2030 like everything else, and so indexes from $690 again from 2031 [B3]. It matters in low-income years such as a gap between stopping work and starting benefits, and its phase-out adds 3.56 points to the BC marginal rate inside that band.

**Not covered here:** the medical expense credit, the disability amount, charitable donations and the caregiver credits exist in both systems [F2][B2] but depend on facts a retirement projection does not usually hold.

## Pension income splitting

**Pension income splitting** is a joint election, made each year on the tax return, that moves part of one partner's eligible pension income onto the other partner's return. "You can allocate up to 50% of your eligible pension income to your spouse or common-law partner" [F3]. The election is made on Form T1032, filed with both returns. Both partners must be resident in Canada on December 31 and not living apart because of a breakdown in the relationship [F3]. No money actually moves: it is a tax-return allocation only.

**What is eligible, and from what age** [F4][L2]:

| Recipient's age at year end | Eligible pension income |
| --- | --- |
| Under 65 | Lifetime benefits from a registered pension plan. Other sources count only if received because a spouse or common-law partner died. |
| 65 or older | The above, plus payments from a RRIF, annuity payments from an RRSP, and similar annuity income, with no death condition. |

**Never eligible** [F4]: Old Age Security, Canada Pension Plan benefits, lump-sum RRSP withdrawals, death benefits and retiring allowances. For OAS and CPP the exclusion is in the Act: pension income and qualified pension income "do not include any amount that is (a) the amount of a pension or supplement under the Old Age Security Act ... (b) the amount of a benefit under the Canada Pension Plan" [L2, s. 118(8)].

The CRA tells RRIF holders the same thing from the other side: RRIF income is reported as pension income, and qualifies for the pension income amount, if the recipient was 65 or older on December 31 or received it because a spouse died [F7].

Why it matters to a projection:

- It is the main tool for evening out two partners' taxable incomes after 65. Because rates are marginal, a couple with equal incomes pays less in total than a couple with the same combined income divided unequally.
- The age-65 test creates a step change: income drawn from an RRSP before 65 cannot be split, while RRIF income from 65 can. For a household without an employer pension, splitting is unavailable before the year the transferring partner turns 65. The test is on the age of the partner who receives the pension, whom the Act calls the "pensioner", not the partner it is allocated to [L9].
- It moves net income, so it also moves each partner's position against the OAS recovery threshold and the age amount threshold.
- The split amount is a choice each year, anywhere from zero to 50%. A projection can search for the best fraction each year or apply a simple rule; that is a fidelity decision for a later ticket.
- CPP and OAS are excluded from this election [L2]. As a result, each partner's own CPP and OAS stay in that partner's net income for the OAS recovery and age amount tests whatever split is chosen. CPP has its own separate sharing arrangement, which the CPP and OAS ticket (#3) reports as the only way to divide CPP between partners; it was not verified here.

## Investment income

Income earned inside an RRSP, RRIF or TFSA is outside this section; the account types ticket (#2) covers those. This section is about **non-registered** accounts, where investment income is taxed in the year it arises.

### Interest

Interest and other investment income "form part of your total income and must be reported on your return" [F12]. Unlike gains and dividends it has no inclusion rate below 100% and no credit, so it is taxed at the person's full marginal rate. Foreign interest is reported in Canadian dollars, and foreign dividends get no dividend tax credit [F12].

Interest is taxed as it is **earned, not when it is paid**. For investments where interest accumulates over more than a year, such as a compound GIC, the person must report "the interest earned during each complete investment year", even without a tax slip [F12]. A projection can therefore tax interest-bearing holdings every year on the accrued interest.

### Capital gains

A **capital gain** is the sale price of a property less its **adjusted cost base**, the tax term for what was paid for it including reinvested amounts. The **inclusion rate** is the fraction of the gain that is added to income. The Act sets it at one half: "a taxpayer's taxable capital gain for a taxation year from the disposition of any property is ½ of the taxpayer's capital gain", and an allowable capital loss is likewise one half of the loss [L4]. The federal indexation page for 2026 says the same in passing: "since ½ of the capital gain is taxable" [F2].

A 2024 federal proposal to raise the inclusion rate from one half to two thirds was first deferred to 1 January 2026, with the CRA reverting to "administering the currently enacted capital gains inclusion rate of one-half" [F14], and then dropped. The federal Budget 2025 lists "Cancelling the Proposed Capital Gains Tax Increase and Related Measures" among its policy actions, and attributes softer personal tax revenue to "the cancellation of the proposed increase in the capital gains inclusion rate" [D4]. The Act as consolidated to 2026-10-19 still says one half [L4], and Budget 2026 does not revive the increase [D2].

Why it matters to a projection:

- Tax arises on **disposition**, meaning sale, not as value grows [L4]. A projection of a non-registered account has to track the adjusted cost base alongside the balance, and decide how much of each withdrawal is gain.
- The taxable half enters net income, so a large one-time gain can trigger the OAS recovery tax and erase the age amount for that year.

### Dividends

Dividends from Canadian corporations get special treatment meant to recognise tax the corporation already paid. An **eligible dividend** is one paid from corporate income taxed at the general rate, typical of large public companies. A **non-eligible dividend** is typically paid by a small private company. The mechanism has two steps: the dividend is **grossed up**, meaning a larger "taxable amount" is added to income, and then a **dividend tax credit** is subtracted from tax.

| | Eligible | Non-eligible |
| --- | --- | --- |
| Gross-up added to the actual dividend [L5] | 38% | 15% |
| Federal credit, as a share of the gross-up [L6] | 6/11 | 9/13 |
| Federal credit, as a share of the taxable amount (computed here) | 15.0198% | 9.0301% |
| BC credit, as a share of the taxable amount, 2026 [B2] | 12% | 1.96% |

The BC Act expresses its credit as a share of the gross-up: 43 11/19% for eligible and 15% for non-eligible dividends [B3], which works out to the percentages the BC government publishes.

Why it matters to a projection:

- At low and middle incomes the credits can exceed the tax on the dividend, so eligible dividends are taxed lightly or not at all.
- **The gross-up inflates net income.** $1,000 of eligible dividends adds $1,380 to net income. Clawbacks test net income, so dividends push a person toward the OAS recovery threshold faster than the cash received would suggest.
- Modelling this needs the mix of investment return (interest, eligible dividends, capital gains) as an assumption. Treating all non-registered return as one kind is a fidelity decision for a later ticket.

## Interactions

### The OAS recovery tax

**Old Age Security (OAS)** is the federal pension paid from age 65 based on years of residence. The **OAS recovery tax**, often called the clawback, takes back OAS from people with higher incomes. The Act sets the tax at the lesser of the OAS received in the year and 15% of the amount by which the person's adjusted income exceeds a threshold. The threshold is written as $50,000 in the Act and is indexed [L7][L1]; for 2026 it is $95,323 [F2].

| Recovery tax period | Based on income year | Minimum threshold | Maximum threshold, age 65 to 74 | Maximum threshold, age 75 and over |
| --- | --- | --- | --- | --- |
| July 2025 to June 2026 | 2024 | $90,997 | $148,451 | $154,196 |
| July 2026 to June 2027 | 2025 | $93,454 | $152,062 | $157,923 |
| July 2027 to June 2028 | 2026 | $95,323 | $155,320 | $161,320 |

Source: [S1], page dated 2026-09-29. The **minimum threshold** is where repayment starts. The **maximum threshold** is the income at which the whole pension has been repaid; it is higher from age 75 because the pension itself is higher. The page notes that the maximum thresholds are estimates from January to September and final from October to December.

Worked example from the source: with 2025 income of $100,000, the excess over $93,454 is $6,546, and 15% of that, $981.90, is repaid during July 2026 to June 2027 [S1].

How the timing works, from the Act [L7]:

- The **tax for a year** is computed on that year's return, from that year's income and that year's OAS.
- Meanwhile, each monthly OAS payment has an amount **withheld** on account of the tax. The withholding is based on an earlier year's income: payments in January to June use income from two calendar years earlier, and payments in July to December use the previous calendar year's income.
- The withholding is credited against the tax when the return is filed, like any other tax withheld.

Why it matters to a projection:

- Between the minimum and maximum thresholds, each extra dollar of net income costs 15 cents of OAS on top of ordinary tax. This is the largest single marginal-rate effect in retirement for a household with substantial registered savings.
- It is tested on each person's own net income, so pension income splitting can move income below the threshold.
- A projection that works in whole calendar years can charge the recovery tax to the income year, which matches the tax owed for that year exactly; only the month-by-month cash flow differs, by six to eighteen months. Modelling the withholding lag is a fidelity decision for a later ticket.

### RRSP and RRIF withholding versus final tax

**Withholding** is tax a financial institution holds back from a payment and sends to the CRA on the person's behalf.

| Payment | Withheld (outside Quebec) | Source |
| --- | --- | --- |
| RRSP withdrawal up to $5,000 | 10% | [F6] |
| RRSP withdrawal over $5,000, up to $15,000 | 20% | [F6] |
| RRSP withdrawal over $15,000 | 30% | [F6] |
| RRIF payment, up to the yearly minimum amount | nothing | [L8] |
| RRIF payment, the part above the yearly minimum | same three rates | [L8] |

The tiers apply to the size of each payment, not to the year's total [L8]. A **RRIF minimum amount** is the smallest sum that must be paid out each year, starting the year after the RRIF is set up; it is calculated from the holder's age at the start of the year, or by election from the spouse's age [F7]. The minimum factors belong to the account types ticket (#2).

The withholding is not the tax. "The tax that was withheld may not always be enough to account for the tax you owe at your tax bracket", and the person "may have to pay more tax on the withdrawal" when it is reported on the return [F6]. The whole withdrawal is added to income, taxed at marginal rates, and the amount withheld is credited.

Why it matters to a projection:

- For yearly totals, withholding can be ignored: the engine computes actual tax for the year from actual income.
- It matters for cash flow. A household that needs a given amount in hand must withdraw more than that, and the gap between withholding and actual tax is settled the following spring as a refund or a balance due.
- A retiree with little withholding may have to pay tax by quarterly **instalments** instead. The federal Budget 2026 proposes raising the instalment threshold from $3,000 to $7,500 of net tax owing for taxation years beginning on or after 1 January 2028 [D2]. Instalments change timing only, not the amount.

### Alternative minimum tax

The **alternative minimum tax (AMT)** is a parallel calculation with fewer deductions and credits. "Taxpayers pay either regular tax or AMT, whichever is higher", and AMT paid above regular tax "can normally be carried forward for up to seven years" as a credit against later regular tax [D2].

- **Federal:** 20.5% of **adjusted taxable income** above an exemption, less a basic minimum tax credit [L12]. The exemption is "the first dollar amount for the year referred to in paragraph 117(2)(d)", which is the threshold where the 29% bracket starts [L12]: $181,440 for 2026 [F2].
- **Capital gains count in full.** In adjusted taxable income the one-half fraction in section 38 is "read as a reference to '1/1'" [L12].
- **BC:** BC minimum tax is 40% of the federal AMT for 2026, and the BC minimum tax credit is 40% of the federal one [B1][B2].

Why it matters to a projection: in ordinary retirement years income is far below the exemption and AMT is zero. In a year with a very large capital gain and modest other income, counting the whole gain instead of half can make AMT exceed regular tax. Because the excess can be credited against regular tax over the following seven years, its cost is largely timing when later years have enough regular tax. The basic minimum tax credit (section 127.531) was not read, so the exact crossover point was not computed. How AMT treats employer stock options belongs to ticket #8.

### In the year of death

The survivor case belongs to ticket #9. Two leads raised on this ticket can be settled here, because they change how the ordinary yearly calculation behaves in the last year.

- **The OAS recovery tax still applies in the year of death.** The CRA's guide to a deceased person's returns lists the line 23500 deduction, which is where the recovery tax is worked out, among the lines claimed on the **final return**, the return for the year of death [F15].
- **Credits are not cut down for a part year.** For the basic personal amount and the age amount the guide says "Claim the full credit on all returns you file"; proration applies only to someone who was a resident for part of the year [F15].
- **Pension income splitting is still available.** The deduction for an elected split-pension amount is listed for the final return [F15].
- **Capital property is deemed sold at death.** "The taxpayer shall be deemed to have, immediately before the taxpayer's death, disposed of each capital property of the taxpayer and received proceeds of disposition therefor equal to the fair market value" [L11]. The CRA puts it as gains on "all belongings, property and investments, which are deemed to be disposed, even if they are not sold" [F16].
- **A spousal rollover switches that off.** When the property passes to a spouse or common-law partner resident in Canada, or to a qualifying trust for them, paragraphs 70(5)(a) and (b), the deemed sale at fair market value, "do not apply in respect of the property" [L11], so the gain is deferred to the survivor.
- **RRSP and RRIF balances appear on the final return** as RRSP income and RRIF income [F16]. When they instead pass to a surviving spouse without tax was not read here.

Why it matters to a projection: without a spouse to roll to, the year of death can be the year with the highest income of the whole projection, because the deemed sale and the registered balances land on one return at once. That return is then taxed at the top brackets and can repay the whole OAS for the year. Modelling this, and the survivor's later years filing alone, is ticket #9's.

## While working

Payroll deductions reduce take-home pay, and so the amount available to save, in every working year. Three apply to an employee in BC.

**Canada Pension Plan (CPP) contributions** have three layers. The **Year's Maximum Pensionable Earnings (YMPE)** is the earnings ceiling for the first two; the **Year's Additional Maximum Pensionable Earnings (YAMPE)** is a higher ceiling for the third.

| CPP, employee share | 2026 [F10] | 2027 [F8] |
| --- | --- | --- |
| Basic exemption | $3,500 | $3,500 |
| YMPE | $74,600 | $76,700 |
| Rate on earnings between the exemption and the YMPE | 5.95% | 5.75% |
| Maximum contribution at that rate | $4,230.45 | $4,209.00 |
| YAMPE [F13] | $85,000 | $87,400 |
| Rate on earnings between the YMPE and the YAMPE ("CPP2") [F13] | 4% | 4% |
| Maximum CPP2 contribution [F13] | $416.00 | $428.00 |

The 5.95% is a 4.95% **base** contribution plus a 1% **first additional** contribution; from 2027 it is 4.75% plus 1%. The two parts are treated differently on the return:

- Only the **base** part earns a non-refundable credit, to a maximum of $3,519.45 for 2026 [B2]. For 2027 that maximum would be $3,477.00 (4.75% of $73,200, computed here).
- The **additional** parts, the employee contributions under subsections 8(1.1) and (1.2) of the Canada Pension Plan, are **deducted** in computing net income instead [L10]. At the maximums that is $711 plus $416 = $1,127 for 2026 and $732 plus $428 = $1,160 for 2027 (computed here from the rates above). A deduction is worth the person's marginal rate, a credit only the lowest rate, so this matters slightly more for higher earners.

**The 2027 rate cut.** The base CPP rate paid by employees (and matched by employers) falls from 4.95% to 4.75% on 1 January 2027, on the same band of earnings, under Division 5 of Part 3 of Bill C-30, the Spring Economic Update 2026 Implementation Act [O1]. The bill received royal assent on 18 June 2026 [P1]. The CRA's table already shows the resulting 5.75% for 2027 [F8]. The Chief Actuary's report says other CPP provisions are unchanged [O1].

**Employment Insurance (EI) premiums** [F10][F9]:

| EI, employee share | 2026 | 2027 |
| --- | --- | --- |
| Maximum insurable earnings | $68,900 | $70,800 |
| Rate | 1.63% | 1.64% |
| Maximum premium | $1,123.07 | $1,161.12 |

**Income tax withheld from pay** follows the same brackets and credits as the final tax, spread over pay periods. For a projection it is enough to compute the year's actual tax.

Why it matters to a projection:

- Both CPP and EI are capped. Above about $85,000 of salary they are a fixed $5,769.52 a year per person for 2026 (computed here: $4,230.45 + $416.00 + $1,123.07), so they weigh more on a middle income than a high one.
- They stop when employment stops, so the first retirement year has a different relationship between gross and net income than the last working year.
- Employment income also earns the Canada employment amount, $1,501 for 2026 [F2], a small credit that ends with employment.
- CPP contributions also build the CPP pension; that side belongs to the CPP and OAS ticket (#3).

## Materiality

This section ranks the rules by how much they move a two-income household's yearly result, so that fidelity can be scoped later. The dollar figures are **computed here** with a throwaway sketch of the 2026 federal and BC calculation built from the figures in this primer. They are not official, and they leave out the alternative minimum tax, the top-up tax credit and minor credits. Every household and amount in the examples is invented. The example OAS of $9,000 a year is a round placeholder; ticket #3 owns OAS amounts.

### The marginal-rate stack

The **effective marginal rate** is the share of one extra dollar of income lost to tax and clawbacks together. For a 67-year-old with $9,000 of OAS, drawing extra RRIF income, 2026:

| Net income | Effective marginal rate | Made up of (rounded) | Same income, under 65, no OAS |
| --- | --- | --- | --- |
| $20,000 | 0% | income below the credits | 14.0% |
| $30,000 to $44,952 | 23.2% | 14% federal + 5.6% BC + 3.56% BC tax reduction phase-out | 23.2% |
| $50,000 | 22.5% | 14% + 2.1% federal age clawback + 5.6% + 0.84% BC age clawback | 19.6% |
| $60,000 to $83,632 | 31.1% | 20.5% + 2.1% + 7.7% + 0.84% | 28.2% |
| $100,000 | 40.8% | 15% OAS recovery, plus 85% of (20.5% + 2.1% + 7.7%) because the recovery tax is deductible | 28.2% |
| $120,000 | 42.9% | 15% OAS recovery, plus 85% of (20.5% + 12.29%) | 38.3% |
| $150,000 | 49.6% | 15% OAS recovery, plus 85% of (26% + 14.7%) | 40.7% |

The recovery tax is deductible in computing net income: the Act deducts "the amount of the taxpayer's tax payable under Part I.2", which is the OAS recovery tax [L10][L7]. So between $95,323 and the point where the whole OAS has been repaid (about $155,000 in the example), the recovery tax adds 15 points less the bracket tax it shields: about 9 to 11 points net, depending on the bracket. The age amount clawback adds 2.94 points (2.1 federal, 0.84 BC) in a lower band.

### Ranking

| Rule | Typical size, per person per year, 2026 | When it bites | Materiality |
| --- | --- | --- | --- |
| Progressive brackets, applied to each person separately | The whole tax bill; marginal rates from 0% to about 50% above | Every year | **Large** |
| Indexation of thresholds and credit amounts | Over a multi-decade projection in nominal dollars, failing to index would push every threshold steadily lower in real terms | Every year | **Large** |
| OAS recovery tax | Up to the whole OAS, about $9,000 in the example. At $110,000 of net income it is $2,202 | Net income above $95,323 | **Large** for households with large RRSP or RRIF balances or a big one-time gain; zero otherwise |
| Pension income splitting | Saved $2,705 a year for example partners with $81,000 and $25,000 of income, and $4,822 for $120,000 and $30,000, where it also avoided most of the OAS recovery tax | Both 65 or older (for RRIF income) with unequal incomes | **Large** |
| Capital gains half inclusion, and tracking cost base | Halves the tax on a realised gain; timing of sales sets the year | Non-registered accounts, downsizing a non-principal property, employer shares | **Large** when non-registered assets are large |
| Age amount and its clawback | Worth up to $1,289 federal plus $332 BC; adds about 2.9 points to the marginal rate in its phase-out band | 65 or older with net income under about $108,000 | **Medium** |
| Dividend gross-up and credit | $10,000 of eligible dividends on top of $50,000 of other income cost $7 of extra tax against $2,552 for the same interest; on top of $90,000 they cost $1,389, almost all of it OAS recovery triggered by the gross-up | Non-registered accounts holding Canadian shares | **Medium**; depends on the assumed mix of returns |
| CPP and EI while working | $5,769.52 a year at or above about $85,000 of salary | Working years | **Medium**: fixed and simple, but it sets how much can be saved |
| BC indexation pause, 2027 to 2030 | For a constant real income and an example BC inflation of 2.4% a year: $163 to $605 more BC tax in 2030, in 2026 dollars, for real incomes of $40,000 to $120,000; the gap continues after 2031 | Every year from 2027 | **Small to medium** |
| Spouse amount; transfer of unused credits | Up to $2,303 federal plus $634 BC for the spouse amount | Only when one partner's income is near zero, for example a gap year | **Small** for a two-income household |
| Pension income amount | $280 federal plus $56 BC | 65 or older with eligible pension income | **Small** |
| BC tax reduction credit | Up to $690 | Net income under $44,952 | **Small** |
| Canada employment amount | $210 federal ($1,501 × 14%) | Working years | **Small** |
| 2027 base CPP rate cut | About $146 less contribution and $29 less credit at the maximum, so about $118 more take-home pay | Working years from 2027 | **Small** |
| Top-up tax credit; alternative minimum tax | Zero in ordinary years | Credit amounts above $58,523; a very large capital gain with modest other income | **Small**; AMT is mostly timing, since the excess is creditable over seven years |
| Withholding on RRSP and RRIF withdrawals; OAS recovery withholding; instalments | No effect on the year's tax; shifts cash by months | Every withdrawal year | **Timing only** |

### What the ranking suggests about fidelity, as facts for the later decision

- The large effects all come from **per-person** calculation: brackets, clawbacks and splitting depend on how income is divided between the partners. A household-level shortcut (one bracket table for combined income) would miss all of them.
- The clawbacks and the dividend gross-up act through **net income**, so the engine has to compute net income per person before it computes tax.
- Several small items are cheap to model exactly, because each is one formula on net income. The items that need data the household profile may not hold (the mix of investment returns, cost base, the split fraction each year) are where simplification choices lie.

## Sources of yearly figures

Yearly figures fall into three kinds, and each kind comes from a different place:

1. **Fixed by statute** until a law changes them: the rates, the capital gains inclusion rate, the dividend gross-up and credit fractions, the $2,000 and $1,000 pension income amounts, the 15% recovery and reduction rates. The statutes are the owning source [L1]–[L9][B3].
2. **Indexed by formula:** bracket thresholds, credit amounts and the OAS recovery threshold. The statutes hold only the base-year dollar figures, for example $6,408 for the federal age amount that is $9,208 in 2026 [L2][F2]. The current values come from the agencies' pages, or can be computed from the Consumer Price Index.
3. **Set by a separate yearly process:** CPP earnings ceilings and EI premiums, announced each autumn.

| Source | What it publishes | When | Format | Could a program read it? |
| --- | --- | --- | --- | --- |
| CRA, T4127 Payroll Deductions Formulas [F10][F11] | Federal and every province's rates, thresholds and bracket constants (Table 8.1); basic amounts, index rates and the BC tax reduction figure (Table 8.2); CPP, CPP2 and EI rates and maximums (Tables 8.3 to 8.7) | Two editions a year, effective 1 January and 1 July. The files for the January 2026 edition were last modified 18 November and 2 December 2025; those for July 2026 on 21 May 2026. No January 2027 edition was listed on 2026-11-11 | HTML, PDF and **CSV** | **Yes.** Plain CSV over HTTPS. The first reading reported `access-control-allow-origin: *`, which would let a browser page on another site fetch it; the header was not re-checked on 2026-11-12. See the cautions below |
| CRA, indexation adjustment page [F2] | The federal indexation factor and every indexed federal amount, four tax years side by side, including the age amount and the OAS recovery threshold | Page dated 2026-03-12; still no 2027 column on 2026-11-12 | HTML tables | By scraping only |
| CRA, current-year rates and brackets [F1] | Federal brackets and rates, and every province's, for the current tax year | Page dated 2026-06-25 | HTML tables | By scraping only |
| BC government, tax rates [B1] and basic credits [B2] | BC brackets, rates, every credit amount, whether each is indexed, the indexation factor, the tax reduction credit, dividend tax credit rates; current and prior year, with archive pages for earlier years | Updated 17 and 20 April 2026, after the February budget | HTML tables | By scraping only |
| Service Canada, OAS recovery tax [S1] | Recovery thresholds by income year and recovery period, three periods at a time | Page dated 2026-09-29; maximum thresholds are final from October | HTML table | By scraping only |
| CRA, CPP [F8] and EI [F9] rate pages | Earnings ceilings, rates and maximums, many years in one table | The CPP page showed 2027 figures and was dated 2026-11-09 | HTML tables | By scraping only |
| Statistics Canada, Consumer Price Index [C1] | Monthly all-items index for Canada and for BC | Monthly; the September figure was released 2026-10-19 | **JSON API** | **Yes.** Served with `Access-Control-Allow-Origin: *`. Lets a program compute both indexation factors itself |
| Justice Laws [L1]–[L9] and BC Laws [B3] | The statutes: formulas, rates, fractions and base-year amounts | Consolidated continuously; the federal Act was current to 2026-10-19 and the BC Act to 2026-11-03 | HTML | By scraping; holds rules, not current indexed dollar values |
| Parliament of Canada, LEGISinfo [P1] | Status of each federal bill, including royal assent dates; tells whether an announced federal change is law | Updated as bills move | HTML and **JSON** | **Yes**, for status only; it holds no tax figures |
| Budget documents [D2][D3] | Proposed changes before they are law; occasionally next year's indexed amounts, as the Budget 2026 annex does for the 2027 caregiver credit | Federal: irregular in 2026 (a spring update in April, a budget with a tax annex dated 2026-11-05). BC: February | HTML, PDF | No |

**Cautions about the T4127 CSV files**, from reading them [F10]:

- **They are payroll tables, not tax-return tables.** When a rate changes mid-year, the July edition carries a catch-up rate. The July 2026 file lists BC's first-bracket rate as 6.14%, not 5.60%. That is consistent with employers withholding at the old 5.06% for the first half of the year and 6.14% for the second, which averages 5.60%; the January file was not read to confirm it. The BC tax reduction figure is likewise 805 in the July file against a statutory $690; 805 averaged with the $575 the BC page mentions [B2] is 690. A program that reads the July file as the annual rate will be wrong.
- **They cover only what payroll needs.** They hold no age amount, pension income amount, OAS threshold or dividend rate.
- **They are laid out for people.** Label rows, blank cells, thousands separators inside quoted strings, ISO-8859-1 encoding, and placeholders such as `BPAF` where the basic personal amount is a formula.
- **File names change each edition** (for example `rates-income-thresholds-constants-26e.csv` under a `t4127-jul` folder), so a program needs the edition's index page to find them.

**What this means for the engine's data,** as facts for the later decision:

- No single official source has every figure. A complete yearly record for this projection draws on at least the CRA indexation page, the BC rates and credits pages, the OAS recovery page and the CPP and EI tables.
- The figures arrive across about three months: CPI-based factors are knowable from mid-October, CPP ceilings by early November, payroll tables from mid-November to early December, and BC's budget changes not until February to April of the tax year itself, which is how BC's 2026 rate change arrived.
- A projection runs decades past the last published year. The engine therefore needs both a table of known years and a rule for projecting later years from an inflation assumption, and the BC freeze shows the rule can differ by jurisdiction and by year.

## Announced for 2027

| Item | 2027 status | Source |
| --- | --- | --- |
| Federal brackets and credit amounts | Indexed; factor not yet published by the CRA. 2.6% computed here, and consistent with the 2027 caregiver amounts in the Budget 2026 annex | [F2][C1][D2] |
| Federal lowest rate and credit rate | 14%, unchanged | [D1][D2] |
| BC brackets and credit amounts | Frozen at 2026 values through 2030 | [B1][B2][B3] |
| BC lowest rate | 5.60% in the current Act | [B3] |
| BC tax reduction credit | $690 through 2030 | [B2] |
| CPP | YMPE $76,700; employee rate 5.75%; maximum $4,209.00. Base rate cut in law since 18 June 2026 | [F8][O1][P1] |
| CPP2 | YAMPE $87,400; rate 4%; maximum $428.00 | [F13] |
| EI | Maximum insurable earnings $70,800; rate 1.64%; maximum $1,161.12 | [F9] |
| OAS recovery threshold for 2027 income | Not published. About $97,800 if indexed by 2.6% (computed here) | [F2][C1] |
| Filing and balance-due date | Proposed to move to May 15 for all individuals from the 2027 tax year | [D2] |
| Instalment threshold | Proposed to rise from $3,000 to $7,500 for taxation years beginning on or after 1 January 2028 | [D2] |
| "RRSP for life" | A stated intent, under consultation until 8 January 2027, to merge RRSP and RRIF rules and remove the conversion at age 71 while keeping minimum withdrawals after 71. No effective date | [D2] |

The federal Budget 2026 tax annex, as read, proposes no change to brackets, rates, the basic personal amount, the age amount, the pension income amount, pension income splitting, the capital gains inclusion rate, the dividend tax credit, OAS or CPP [D2]. The Spring Economic Update 2026 tax annex likewise touches none of them [D3].

## Open questions and caveats

About the materiality figures:

1. **The materiality examples come from a sketch,** not from the CRA's calculator or a tax return. Its marginal rates were checked by hand against the bracket and clawback rates, but no example was reconciled with official software. They rank effects; they are not test cases.

Could not confirm, or not read:

2. **The federal top-up tax credit: whether it is law.** Budget 2025 proposed a non-refundable "Top-Up Tax Credit" that "would effectively maintain the current 15-per-cent rate for non-refundable tax credits claimed on amounts in excess of the first income tax bracket threshold", for the 2025 to 2030 taxation years, because the credit rate fell to 14% [D5]. Whether it has been enacted was not checked. It matters only in a year when a person's credit amounts exceed $58,523 (2026), for example with very large medical expenses.
3. **The EI page's date.** The CRA EI page shows a 2027 row but its "date modified" reads 2025-09-16 [F9]. The 2027 figures are consistent with each other (1.64% of $70,800 is $1,161.12), but the page date cannot be used to tell when they appeared.
4. **BC Budget 2026 itself** was not read. The freeze and rate change are cited to the BC government's tax pages, which name Bill 2, the Budget Measures Implementation Act, 2026, as the legislation [B1][B2], and to the consolidated Act, which already contains them [B3].
5. **Alternative minimum tax detail.** The rate, exemption and full inclusion of gains are sourced to the Act [L12], but the basic minimum tax credit (section 127.531) and the other adjustments in section 127.52 were not read, so no example of when AMT applies was computed.
6. **Tax forms.** The return's schedules and worksheets (the federal worksheet and form BC428, both named on the pages read [F5][B2]) define the calculation line by line and would be the natural source of test cases. They were not read.
7. **OAS maximum thresholds in the latest row.** The Service Canada table's last row (2026 income) shows round maximum thresholds of $155,320 and $161,320 [S1]. They depend on OAS amounts for 2027 to 2028 that are not yet set, so treat them as estimates. The page's note on when maximum thresholds become final was not matched to specific rows.

Ambiguous or needing care:

8. **The 2027 federal indexation factor of 2.6%** is computed here, not published by the CRA. The Act allows the index to be "adjusted in such manner as may be prescribed" [L1]. The computation reproduces the published 2026 factors, and the 2027 caregiver amounts in the Budget 2026 annex match it [D2], but the CRA's figure governs once published.
9. **Summarised pages.** Canada.ca pages were read through a fetch tool that returns a summary. Figures were cross-checked where a second source existed: brackets against the T4127 CSV and the BC page, the age amount against the Act, CPP and EI against the CSV and the BC page. On 2026-11-12 the CRA indexation, CPP and EI pages [F2][F8][F9] were re-read, and the BC pages [B1][B2], the BC Act [B3], the Budget 2026 annex [D2], the Chief Actuary's report [O1] and Regulation 103 [L8] were read as full text. The pension income eligibility table [F4], the interest page [F12], the 2027 CPP2 row [F13] and the CRA capital gains notice [F14] rest on a single summarised reading each; the Budget 2025 pages [D4][D5] and the Act [L10] were read as full text.
10. **The eligibility table for pension income** is condensed from a longer CRA table of tax-slip boxes [F4]. A build should work from the CRA table, not from this summary.
11. **The pension income amount page** [F4] describes the 2025 return. The $2,000 maximum is fixed in the Act [L2] and is not on the list of indexed amounts [L1].
12. **Budget 2026 measures are proposals,** not law, as of the annex dated 2026-11-05 [D2].

Outside this ticket, noted so they are not lost:

13. **Tax at death and the survivor's return** (ticket #9; the basics are under "In the year of death" above, but when RRSP and RRIF balances roll to a spouse without tax was not read), **the principal residence exemption on downsizing** (ticket #10) and **stock option taxation** (ticket #8) are tax rules the projection will need but are not in this ticket's coverage list.

## Sources

Federal, Canada Revenue Agency:

- [F1] "Current year tax rates and income brackets (2026)", page dated 2026-06-25. https://www.canada.ca/en/revenue-agency/services/tax/individuals/tax-rates-brackets/current-year.html
- [F2] "Indexation adjustment for personal income tax and benefit amounts", page dated 2026-03-12, re-read 2026-11-12. https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
- [F3] "Pension income splitting", page dated 2026-01-20. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/pension-income-splitting.html
- [F4] "Line 31400 – Pension income amount", page dated 2026-01-20. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-31400-pension-income-amount.html
- [F5] "Line 30100 – Age amount", page dated 2026-07-29, describing the 2025 return. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-30100-amount.html
- [F6] "Tax rates on withdrawals", page dated 2026-01-29. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/making-withdrawals/tax-rates-on-withdrawals.html
- [F7] "Receiving income from a RRIF", page dated 2026-01-06. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-retirement-income-fund-rrif/receiving-income-a-rrif.html
- [F8] "CPP contribution rates, maximums and exemptions", page dated 2026-11-09. https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html
- [F9] "EI premium rates and maximums", page dated 2025-09-16 although it carries a 2027 row, read 2026-11-11 and 2026-11-12. https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/payroll-deductions-contributions/employment-insurance-ei/ei-premium-rates-maximums.html
- [F10] "T4127-JUL Payroll Deductions Formulas – 123rd Edition – Effective July 1, 2026", page dated 2026-06-03, with its CSV files. https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas/t4127-jul.html
  - Table 8.1, rates, income thresholds and constants: https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4127-jul/rates-income-thresholds-constants-26e.csv
  - Table 8.2, other rates and amounts: https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4127-jul/other-rates-amounts-26e.csv
  - Table 8.3, CPP contribution rates and amounts, 2026: https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4127-jan/cpp-qpp-ttl-01-26e.csv
  - Table 8.6, second additional CPP, 2026: https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4127-jan/cpp-qpp-scnd-addntl-01-26e.csv
  - Table 8.7, Employment Insurance, 2026: https://www.canada.ca/content/dam/cra-arc/formspubs/pub/t4127-jan/ei-01-26e.csv
- [F11] "T4127 Payroll Deductions Formulas", index of editions, page dated 2026-05-21. https://www.canada.ca/en/revenue-agency/services/forms-publications/payroll/t4127-payroll-deductions-formulas.html
- [F12] "Line 12100 – Interest and other investment income", page dated 2026-01-20, describing the 2025 return. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12100-interest-other-investment-income.html
- [F13] "Second additional CPP contribution rates and maximums", page dated 2026-11-09. https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html
- [F14] "Update on the Canada Revenue Agency's administration of the proposed capital gains taxation changes", tax tip dated 2025-01-31. https://www.canada.ca/en/revenue-agency/news/newsroom/tax-tips/tax-tips-2025/update-cra-administration-proposed-capital-gains-taxation-changes.html
- [F15] "Claim deductions and tax credits – Prepare tax returns for someone who died", page dated 2026-01-20. https://www.canada.ca/en/revenue-agency/services/tax/individuals/life-events/doing-taxes-someone-died/prepare-returns/credits-deductions.html
- [F16] "Report income, transfers, and dispositions – Prepare tax returns for someone who died", page dated 2026-01-20, with subpages for capital gains, RRSP and RRIF income at death (not read). https://www.canada.ca/en/revenue-agency/services/tax/individuals/life-events/doing-taxes-someone-died/prepare-returns/report-income.html

Federal, other departments:

- [S1] Service Canada, "Old Age Security pension recovery tax", page dated 2026-09-29. https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/recovery-tax.html
- [D1] Department of Finance, "Delivering a middle-class tax cut", page dated 2025-05-27. https://www.canada.ca/en/department-finance/news/2025/05/delivering-a-middle-class-tax-cut.html
- [D2] Department of Finance, Budget 2026, "Tax measures: Supplementary information", date modified 2026-11-05. https://budget.canada.ca/2026/report-rapport/tm-mf-en.html
- [D3] Department of Finance, Spring Economic Update 2026, "Tax measures: Supplementary information", 2026-04-28. https://budget.canada.ca/update-miseajour/2026/report-rapport/tm-mf-en.html
- [D4] Department of Finance, Budget 2025, "Annex 1: Details of economic and fiscal projections", date modified 2025-11-04: the revenue outlook and Table A1.18, "Policy Actions Since FES 2024". https://budget.canada.ca/2025/report-rapport/anx1-en.html
- [D5] Department of Finance, Budget 2025, "Tax measures: Supplementary information", date modified 2025-11-04: "Top-Up Tax Credit". https://budget.canada.ca/2025/report-rapport/tm-mf-en.html
- [O1] Office of the Chief Actuary, "33rd Actuarial Report supplementing the Revised 32nd Actuarial Report on the Canada Pension Plan", signed 28 May 2026, page dated 2026-06-08. https://www.osfi-bsif.gc.ca/en/oca/actuarial-reports/33rd-actuarial-report-supplementing-revised-32nd-actuarial-report-canada-pension-plan
- [P1] Parliament of Canada, LEGISinfo, Bill C-30 (45th Parliament, 1st session), "Spring Economic Update 2026 Implementation Act": royal assent 2026-06-18, S.C. 2026, c. 22. https://www.parl.ca/legisinfo/en/bill/45-1/c-30 (also served as JSON at the same address with `/json` appended)
- [C1] Statistics Canada, Web Data Service, Consumer Price Index all-items series for Canada (vector 41690973) and British Columbia (vector 41692462), monthly to September 2026, released 2026-10-19. Endpoint: https://www150.statcan.gc.ca/t1/wds/rest/getDataFromVectorsAndLatestNPeriods

Federal legislation, Justice Laws website, Income Tax Act current to 2026-10-19:

- [L1] Income Tax Act, section 117.1, annual adjustment. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
- [L2] Income Tax Act, section 118, personal credits, including subsections (2) age, (3) pension, (7) definitions and (8) exclusions from pension income. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.html
- [L3] Income Tax Act, section 118.8, transfer of unused credits to spouse or common-law partner. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-118.8.html
- [L4] Income Tax Act, section 38, taxable capital gain and allowable capital loss. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-38.html
- [L5] Income Tax Act, section 82, taxable dividends received. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-82.html
- [L6] Income Tax Act, section 121, deduction for taxable dividends. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-121.html
- [L7] Income Tax Act, section 180.2, tax on Old Age Security benefits. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-180.2.html
- [L8] Income Tax Regulations, section 103, lump sum payments. https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._945/section-103.html
- [L9] Income Tax Act, section 60.03, pension income splitting. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-60.03.html
- [L10] Income Tax Act, section 60, other deductions, including paragraphs (e.1) enhanced CPP contributions and (w) tax under Part I.2. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-60.html
- [L11] Income Tax Act, section 70, death of a taxpayer, subsections (5) deemed disposition and (6) transfer to a spouse or spouse trust. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-70.html
- [L12] Income Tax Act, sections 127.51 (minimum amount: rate and exemption), 127.52(1)(d) (capital gains in adjusted taxable income) and 117(2)(d) (the 29% bracket threshold, $177,882 before indexing). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-127.51.html , https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-127.52.html , https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.html

British Columbia:

- [B1] Province of British Columbia, "Personal income tax rates", last updated 2026-04-17. https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/tax-rates
- [B2] Province of British Columbia, "B.C. basic personal income tax credits", last updated 2026-04-20. https://www2.gov.bc.ca/gov/content/taxes/income-taxes/personal/credits/basic
- [B3] Income Tax Act (British Columbia), RSBC 1996, chapter 215, current to 2026-11-03: sections 4.1 (rates), 4.301 (tax reduction credit), 4.31 (age credit), 4.32 (pension credit), 4.52 (indexing and the 2027 to 2030 pause), 4.65 (transfer of unused credits), 4.69 (dividend tax credit). https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01

Notes on the sources:

- Regulation 103 states the federal share of lump-sum withholding for provinces other than Quebec as 7%, 13% and 20% [L8]; the CRA page states the combined rates a BC resident sees, 10%, 20% and 30% [F6]. The table above uses the combined rates.
- No secondary source is relied on for any figure. A web search surfaced secondary write-ups of the CPP rate cut; they were used only to find [O1].
