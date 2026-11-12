# Startup options and shares: tax and uncertain payouts

Research primer for ticket #8. Written 2026-11-12. Figures are for the **2026 tax year** unless another year is named beside them. Every person, company and amount in this document is fictional; every example figure is invented.

Source labels such as [L1] point to the [Sources](#sources) list at the end. "Computed here" marks a figure this primer derived from sourced inputs; it is not an official figure. The general rules for brackets, credits, capital gains inclusion and the alternative minimum tax are in the sibling primer for ticket #4 [R1]; this one covers how they apply to employee equity.

## Findings

- **An employee stock option is taxed as employment income, not as a capital gain, on the spread.** When an employee acquires shares under an option, the value of the shares at that moment minus the price paid is deemed a benefit "received ... because of the employee's employment" [L1, s. 7(1)(a)]. Only growth after that moment is a capital gain. The shares' adjusted cost base (tax cost) is the price paid plus that benefit [L8][F5].
- **The company type decides *when* the benefit is taxed.** If a Canadian-controlled private corporation (CCPC) granted the option, the benefit is taxed in the year the employee *sells* the shares, not the year they exercise [L1, s. 7(1.1)][F2]. For any other company (a public company, or a private company controlled by non-residents or public companies, or a foreign parent) it is taxed in the year of exercise, with income tax and CPP withheld by the employer [F2].
- **A deduction of one half usually applies, which makes the benefit taxed like a capital gain.** The deduction is 1/2 of the benefit if the shares are ordinary common-type shares, the exercise price was at least the share's fair market value when the option was granted, and the employee dealt at arm's length with the employer [L2, s. 110(1)(d)][L13]. A CCPC employee who misses those conditions still gets 1/2 by holding the shares two years after exercise [L2, s. 110(1)(d.1)]. Since July 2021, large non-CCPC employers (group revenue above $500 million) can grant at most $200,000 of options vesting per year that qualify [L2, s. 110(1.31)][F2]; a typical startup is far below that size, so the cap rarely bites.
- **The deduction lowers taxable income but not net income.** The full benefit counts in net income, so income-tested amounts that use net income (the OAS recovery tax, the age amount) see all of it [L2, s. 110(1)][R1]. The alternative minimum tax (AMT) counts 100% of the option benefit (the deduction is disallowed) and 100% of capital gains, except that only 30% of a gain sheltered by the lifetime exemption counts [L5, s. 127.52(1)(h)][R1]. In invented cases computed here, AMT stayed below regular tax in working years but exceeded it by about $28,000 federally when a person with $40,000 of other income realised a $1 million exempt gain.
- **Startup shares can be sheltered by the lifetime capital gains exemption (LCGE): $1,275,000 of gains for 2026 per person.** The share must be a "qualified small business corporation share": a CCPC with nearly all its assets in an active business mainly in Canada at the time of sale, more than half throughout the prior 24 months, and owned by nobody but the seller or a related person for those 24 months [L3][F1][F5]. Newly issued shares, such as shares from an option exercise, count as owned by a stranger before issue, so the 24-month clock starts at exercise [L3, s. 110.6(14)(f)]. Shares of a public company or a foreign-controlled company do not qualify.
- **How a payout is taxed depends on the event and on what the employee holds when it happens.** Cash for unexercised options is employment income (the 1/2 deduction needs the employer to give up its own deduction) [L1, s. 7(1)(b)][L2, s. 110(1.1)][F2]. Cash for shares is a capital gain, plus the deferred CCPC benefit if any [L1, s. 7(1.1)]. Acquirer shares for target shares can roll over tax-free if the acquirer is a Canadian corporation and nothing else is received [L6, s. 85.1]; a foreign acquirer's shares do not qualify for that rollover. Options swapped for acquirer options carry over untaxed [L1, s. 7(1.4)]. A company buying back its own shares produces a deemed dividend above paid-up capital, not a capital gain [L11, s. 84(3)].
- **BC adds no separate stock option rule.** BC tax uses federal taxable income [B1, s. 1], so the federal deductions and the LCGE flow through; BC minimum tax is 40% of the federal AMT for 2026 [B1, s. 4.8][R1]. BC's one employee-specific measure is a 20% tax credit, up to $2,000 a year, for buying newly issued shares through an employer's registered employee share ownership plan held three years [B1, s. 13.1][B2].
- **Proposals have come and gone.** A 2024 plan to cut the option deduction to 1/3 above $250,000 was dropped on 2025-03-21 [F2]; the Canadian Entrepreneurs' Incentive was cancelled in Budget 2025 [D1]; the LCGE rise to $1.25 million was kept, enacted in 2026 and indexed from 2026 [L3][L4][F1]. Budget 2026 proposes a new Canada Growth Incentive exemption of up to $15 million per person per business for qualifying CCPC shares issued from Budget Day to 2036 and held 36 months, including shares issued for employment services [D3]; it is not law.
- **No planner found models a startup payout as uncertain.** Planners read for this primer enter it as a one-time lump sum or a planned asset sale at a chosen date with a chosen tax character [P1][P2][P4]; dedicated equity tools compare exercise choices but do not weight outcomes by probability [P3]. Research on venture-backed companies found founders received nothing in almost three quarters of outcomes [A1][A2], so the expected value is a figure that rarely happens. Reasonable simplifications are a plan that excludes the equity, a few named payout scenarios (nothing, modest, large), or a random exit event in a Monte Carlo layer.

## Terms used throughout

- **Employee stock option** (the Act says "agreement to sell or issue securities"): a right granted by an employer to buy its shares at a fixed **exercise price** (also called strike price). **Vesting** is when the right becomes usable; **exercise** is buying the shares.
- **Spread:** the share's value minus the exercise price at a given moment. "In the money" means the spread is positive.
- **Canadian-controlled private corporation (CCPC):** a private corporation that is a "Canadian corporation" and is not controlled, directly or indirectly, by non-residents, by public corporations, or by any combination of them, and has no shares listed on a designated stock exchange [L12, s. 125(7)]. A Canadian startup can stop being a CCPC by listing, by being acquired by a public or foreign company, or by taking on enough non-resident investors that they would control it if their shares were pooled [L12].
- **Fair market value (FMV):** the price a share would fetch between willing, informed, unrelated parties. For a private company there is no market price, so FMV is an estimate.
- **Adjusted cost base (ACB):** the tax cost of a property; a capital gain is proceeds minus ACB [R1].
- **Net income versus taxable income:** net income is total income after a few deductions; taxable income is net income less further deductions in Division C of the Act, which include the stock option deduction and the LCGE [L2][L3]. Tax brackets apply to taxable income; clawbacks and income tests use net income [R1].
- **Liquidity event:** an event that lets holders turn shares or options into cash or tradeable shares: an acquisition, a secondary sale, or an initial public offering (IPO).

## Employee stock options

### The employment benefit and when it is taxed

The charging rule is section 7(1) of the Income Tax Act. When an employee acquires shares under an option, a benefit equal to "the value of the securities at the time the employee acquired them" minus the amount paid for them (and anything paid for the option itself) "is deemed to have been received, in the taxation year in which the employee acquired the securities, by the employee because of the employee's employment" [L1, s. 7(1)(a)]. The same section taxes the other ways an option can end:

- **Selling or cashing out the option** without exercising: the consideration received is the benefit, taxed in that year [L1, s. 7(1)(b), (b.1)]. A cash payment when options are cancelled under their terms is treated the same way [L1, s. 7(1.7)].
- **Death while holding options:** the value of the right immediately after death is a benefit in the year of death [L1, s. 7(1)(e)].
- **Leaving the employer** does not stop section 7 from applying to options exercised later [L1, s. 7(4)].
- **Nothing is taxed at grant or at vesting** for an ordinary option: section 7(3) says the employee is deemed to have received no benefit under the agreement except as section 7 provides [L1, s. 7(3)].

**Why it matters to a projection.** The benefit is employment income in the year it is recognised. It goes into net income in full, it can push a person into a higher bracket for that one year, and its timing is something the employee partly controls by choosing when to exercise.

### The CCPC deferral

Section 7(1.1) changes one phrase for options granted by a CCPC: the benefit is taxed in "the taxation year in which the employee disposed of or exchanged the securities" instead of the year they acquired them [L1, s. 7(1.1)]. Two conditions are in the text: the corporation granting the option (and the employer, if different) must be a CCPC when it "has agreed to sell or issue" the share, and the employee must have dealt at arm's length with those corporations "immediately after the agreement was made" [L1, s. 7(1.1)]. The CRA's employer page states the result plainly: for a CCPC the benefit is included when the employee "disposed of the shares"; for other employers, when the employee "acquired the shares" [F2].

Consequences that follow from the text:

- **Exercising a CCPC option costs only the exercise price.** No tax arises until the shares are sold. The CRA says a CCPC employer withholds no income tax, CPP or EI on the benefit [F2], so tax on a later sale is settled when the return is filed.
- **The benefit is still measured at exercise.** The amount deferred is the spread on the day of exercise. If the shares later fall below that value, the benefit is still taxed in the year of sale and the fall is a capital loss [L1, s. 7(1)(a)][L8, s. 53(1)(j)]. A capital loss offsets only capital gains, unless it qualifies as a business investment loss (see [Shares](#shares)).
- **The deferral survives a share-for-share exchange.** If CCPC-option shares are exchanged solely for shares of the same company, a successor, or a company that controls it after the exchange, and the new shares are worth no more than the old, section 7 treats them as the same shares and the benefit stays deferred [L1, s. 7(1.5)]. This rule governs only the employment benefit; whether the capital gain is also deferred depends on separate rollover rules (see [Liquidity events](#liquidity-events)).
- **CCPC status is tested when the option is granted.** The Act's condition is that a CCPC "has agreed" to issue the share [L1, s. 7(1.1)], so a later IPO or acquisition does not remove the deferral for options already granted. See caveat 2.

### The stock option deduction

Two deductions, each **one half of the benefit**, are subtracted in computing taxable income [L2, s. 110(1)].

**Paragraph 110(1)(d), available to any employer type,** if all of these hold [L2, s. 110(1)(d)]:

1. The share is a **prescribed share**. Regulation 6204 sets this out: a share whose dividends and liquidation entitlement are not capped or fixed by formula, which the holder cannot force the company to buy back, and which is not expected to be redeemed within two years [L13]. In practice this describes an ordinary common share; preferred shares with fixed entitlements fail.
2. The exercise price is **not less than the fair market value of the share when the option was granted**, less anything paid for the option [L2, s. 110(1)(d)(ii)(A)].
3. The employee was **dealing at arm's length** with the employer and the issuing company immediately after the grant [L2, s. 110(1)(d)(ii)(B)]. This usually excludes founders and controlling shareholders.
4. The share is **not a "non-qualified security"** (the $200,000 limit below).

**Paragraph 110(1)(d.1), CCPC only,** if the benefit was deferred under 7(1.1), the employee did not sell or exchange the share within **two years after acquiring it** (death excepted), and did not claim 110(1)(d) for the same benefit [L2, s. 110(1)(d.1)]. This rescues CCPC options granted below fair market value, which is common when a startup's share value is hard to pin down.

**The $200,000 annual vesting limit.** For options granted by a "specified person", the shares whose fair market value at grant exceeds $200,000 per vesting year become non-qualified and earn no deduction [L2, s. 110(1.31)]. A specified person is a company that is **not a CCPC** and has consolidated group revenue, or its own gross revenue, above **$500 million** [L2, s. 110(0.1)]. The CRA dates the limit to options granted on or after **1 July 2021**, and requires the employer to tell the employee in writing within 30 days which shares are non-qualified [F2]. On non-qualified shares the employer may deduct the benefit instead [L2, s. 110(1)(e)].

**Cash-outs.** If the employer pays cash for the option instead of issuing shares, the employee keeps the 1/2 deduction only if the employer elects not to deduct the payment: "Either you or your employee can claim a deduction, not both" [F2][L2, s. 110(1.1)].

**Donations.** Donating option shares to a registered charity within 30 days of exercise, in the same year, can earn a further deduction under 110(1)(d.01) [L2]; the details are in CRA guide P113 [F3]. Not read further here.

**Why the deduction matters to a projection.** With the deduction, half the benefit reaches taxable income, the same fraction as a capital gain under the current one-half inclusion rate [R1]. Without it (founders, options granted below value at a non-CCPC, non-qualified securities), the whole benefit is taxed like salary.

### Withholding, CPP and EI

The CRA's employer page says [F2]:

| Employer | Income tax withheld | CPP | EI |
|---|---|---|---|
| CCPC (deferred benefit) | No | No | No |
| Not a CCPC | Yes; may be reduced for the 110(1)(d) deduction | Yes | No |
| Any employer, option cashed out | Yes | Yes | Yes |

Withholding is a prepayment, not the final tax [R1]. In a sale year with a large CCPC benefit, nothing is withheld, so the whole tax falls due on filing and may trigger instalments in the following year (instalment thresholds are in the sibling primer [R1]; Budget 2026 proposes raising the $3,000 threshold to $7,500 [D3]).

### CCPC and other companies side by side

| | CCPC grants the option | Any other company grants the option |
|---|---|---|
| **When the benefit is taxed** | Year the shares are sold or exchanged [L1, s. 7(1.1)] | Year of exercise [L1, s. 7(1)(a)] |
| **Cash needed at exercise** | Exercise price only | Exercise price plus tax on the spread, with no sale proceeds unless shares are sold |
| **Withholding** | None [F2] | Income tax and CPP [F2] |
| **Route to the 1/2 deduction** | 110(1)(d) if price ≥ FMV at grant, **or** 110(1)(d.1) after a two-year hold [L2] | 110(1)(d) only; price ≥ FMV at grant is required [L2] |
| **$200,000 vesting cap** | Never applies [L2, s. 110(0.1)] | Only if group revenue > $500 million [L2][F2] |
| **Shares eligible for the LCGE** | Possibly, if still a qualifying CCPC at sale and held 24 months [L3] | No: the LCGE needs a CCPC [L3] |
| **Proposed Canada Growth Incentive** | Possibly, for shares issued after Budget Day 2026 (proposal) [D3] | No: needs a CCPC at issuance [D3] |
| **If the shares fall after exercise** | Benefit still taxed at sale; capital loss on the fall | Benefit already taxed at exercise; capital loss on the fall |

A startup can be a CCPC for one grant and not for a later one. A Canadian startup that takes foreign venture capital, or is reorganised under a foreign parent, may grant later options as a non-CCPC.

## Shares

### Capital gains on sale and the adjusted cost base

When an employee sells shares acquired through an option, two amounts can arise in the same year:

1. **The employment benefit** (spread at exercise), taxed as employment income less any 1/2 deduction. For a non-CCPC it was already taxed in the exercise year.
2. **A capital gain or loss**: proceeds minus ACB. Half of a capital gain is taxable [R1].

The ACB of option shares includes the benefit: paragraph 53(1)(j) adds to cost the amount of the benefit deemed received under section 7, or that would have been deemed received if 7(1.1) did not apply [L8, s. 53(1)(j)]. The CRA guide puts it as "the actual purchase price, plus any amount included in your income as a taxable employee option benefit" [F5]. This ensures the spread is not taxed twice.

**Identical shares.** Shares of the same class are "identical properties" whose costs are normally averaged. Two exceptions keep option shares separate: CCPC-deferred shares are treated as sold in the order acquired [L1, s. 7(1.3)], and shares sold within 30 days of exercise can be designated as the very shares just acquired [L1, s. 7(1.31)]. For a projection, tracking one ACB per lot is the safe model.

**Proceeds paid later.** When part of the price is payable in later years (for example an escrow or deferred payment), a seller can claim a reserve that spreads the gain over at most five years, at least one fifth a year cumulatively [L10, s. 40(1)(a)(iii)][F5].

**Losses on startup shares.** A loss on shares of a "small business corporation" (a CCPC with all or nearly all, 90% or more, of its asset value in an active business mainly in Canada [F5]) sold at arm's length, or deemed disposed of because the company went bankrupt or became insolvent and stopped business [L9, s. 50(1)], is a **business investment loss** [L9, s. 39(1)(c)]. Half of it, the allowable business investment loss, is deductible against any income, not just capital gains [L9, s. 38(c)]. Shares of a failed startup are the textbook case.

### The lifetime capital gains exemption

The LCGE is a deduction from taxable income for gains on qualified small business corporation shares (and farm or fishing property) [L3, s. 110.6(2.1)].

**Amount.** The Act states the limit as a taxable-gain figure of $625,000 (half of $1.25 million) [L3, s. 110.6(2)(a)], indexed for taxation years beginning after 2025 [L4, s. 117.1(1)(c)]. The CRA gives the **2026 exemption limit as $1,275,000** of gains ($637,500 of taxable gain), up from $1,250,000 for 2025, and notes that "Indexation of the LCGE would resume in 2026" [F1]. The limit is per person and lifetime: amounts claimed in earlier years reduce it [L3]. For **2027**, the CRA had not published a figure on 2026-11-12; applying the 2.6% factor the sibling primer derived [R1] gives about $1,308,150 (computed here).

**When startup shares qualify.** A share is a qualified small business corporation share at the time of sale (the "determination time") if [L3, s. 110.6(1)][F5]:

1. **At the time of sale**, it is a share of a small business corporation owned by the seller, their spouse or partner.
2. **Throughout the 24 months before the sale**, nobody owned it except the seller or a related person.
3. **Throughout that 24 months**, the company was a CCPC with more than 50% of the fair market value of its assets used in an active business carried on mainly in Canada (or in shares of connected companies meeting the test).

Points that matter for employee shares:

- **The clock starts at exercise.** Shares newly issued by a company are deemed to have been owned by an unrelated person before issue, unless issued for other shares, for a business, or as a stock dividend [L3, s. 110.6(14)(f)]. An employee who exercises and sells at once, as in many acquisitions, gets no LCGE on the shares; there is also no capital gain, since ACB equals value at exercise.
- **The company must still be a CCPC small business corporation at the moment of sale.** A sale on the public market after an IPO fails test 1, as does a sale after the company has been bought by a public or foreign company. A sale of the startup's own shares to an acquirer passes test 1 if the company is still a qualifying CCPC immediately before the sale.
- **Cash and investments built up from fundraising can fail the asset tests.** A startup holding a large share of its value in cash or portfolio investments may fail the 90% test at sale or the 50% test over 24 months [L3][F5]. Whether a given startup passes is a fact question the planner cannot answer.
- **An election at IPO.** When a small business corporation lists on a stock exchange, a shareholder can elect to be treated as having sold and bought back their shares at a chosen value up to fair market value, which lets them use the LCGE on growth up to the listing [L7, s. 48.1]. The election does not trigger the deferred employment benefit: it applies "except for the purposes of sections 7 and 35, paragraph 110(1)(d.1)" [L7].
- **AMT.** 30% of a gain sheltered by the LCGE still counts in adjusted taxable income: AMT counts gains in full and allows 7/5 of the LCGE deduction [L5, s. 127.52(1)(h)(ii)][R1].

**Why it matters to a projection.** For an employee who exercised early at a CCPC and holds 24 months, the LCGE can shelter most of a large gain from regular tax. That makes the household's after-tax outcome depend on facts (CCPC status at sale, asset mix, holding period, prior LCGE use) that a planner can only take as user-declared inputs.

### Other provisions met along the way (pointers only)

- **Small business share rollover.** Gains on eligible small business corporation shares held at least 185 days can be deferred by reinvesting the proceeds in other such shares; Budget 2026 proposes extending the replacement window to the year of sale and three following years, plus two more years for future-equity agreements, for dispositions from 2027-01-01 [D3]. Not researched further.
- **Death.** Unexercised options produce a benefit in the year of death [L1, s. 7(1)(e)]; shares held at death are subject to the general deemed-disposition rules covered with the survivor case. Not researched further here.

## Liquidity events

A liquidity event usually treats different holdings differently. The tax result depends on **what the employee holds** (unvested options, vested options, shares from an exercise) and **what they receive** (cash, acquirer shares, acquirer options, or a mix).

### Acquisition

| Holding | Received | Tax result |
|---|---|---|
| Vested options | Cash for the options | Employment benefit equal to the cash, in the year paid [L1, s. 7(1)(b), (b.1), (1.7)]; 1/2 deduction only if the employer elects to forgo its own deduction [L2, s. 110(1.1)][F2]; income tax, CPP and EI withheld [F2] |
| Vested options | Exercise and immediate sale for cash (cashless exercise) | Employment benefit on the spread at exercise, in that year; 1/2 deduction if the 110(1)(d) conditions hold [L2]; little or no capital gain, since ACB equals value at exercise [L8] |
| Options (vested or not) | Acquirer options in exchange | No tax if the new options' spread does not exceed the old [L1, s. 7(1.4)]; taxed later when exercised or sold. Whether the new options keep CCPC treatment depends on the acquirer's status; not researched |
| Shares | Cash | Capital gain (proceeds minus ACB); plus the deferred employment benefit if the shares came from a CCPC option [L1, s. 7(1.1)]. LCGE if the shares qualify (CCPC small business corporation immediately before the sale, 24-month hold) [L3] |
| Shares | Shares of a Canadian acquirer only | Automatic rollover: no gain, cost carries over [L6, s. 85.1(1)], unless the seller elects to report the gain. Lost if any non-share consideration is received [L6, s. 85.1(2)(d)]. Deferred CCPC benefit continues [L1, s. 7(1.5)] |
| Shares | Shares of a foreign acquirer | No section 85.1 rollover: it requires the purchaser to be a "Canadian corporation" [L6, s. 85.1(1)]. The employment-benefit deferral can continue [L1, s. 7(1.5)], but the capital gain is realised with no cash to pay it, unless the deal is structured otherwise (see caveat 6) |
| Shares | Mix of cash and shares | Section 85.1 does not apply [L6, s. 85.1(2)(d)]; deferring the share part needs a joint section 85 election with a Canadian buyer (not researched). The cash part is taxed |
| Any | Part of the price held back (escrow) or contingent (earn-out) | Proceeds payable after year-end can support the five-year reserve [L10, s. 40(1)(a)(iii)]; earn-out treatment not researched (caveat 7) |

### Secondary sale

A **secondary sale** is a sale of existing shares (or options) while the company stays private, typically to an investor in a later funding round or through a company-run **tender offer**.

- **Sale to a third party:** for shares, a capital gain plus any deferred CCPC benefit, as in an acquisition for cash. For options sold to an arm's-length buyer, an employment benefit [L1, s. 7(1)(b)].
- **Buy-back by the company itself:** the amount paid above the shares' paid-up capital (roughly, what the company originally received for them) is a **deemed dividend**, not a capital gain [L11, s. 84(3)]. Dividends get the gross-up and dividend tax credit [R1], which taxes them differently from capital gains and does not qualify for the LCGE. This is why tender offers are often run through investors rather than the company; how a given offer is structured is a fact the user would have to supply.

### Initial public offering

- **The company stops being a CCPC** when its shares are listed [L12, s. 125(7)(c)]. Options already granted keep CCPC deferral (caveat 2); options granted afterwards are taxed at exercise.
- **The LCGE stops being available** for later sales, because a listed company is not a small business corporation. The section 48.1 election at listing is the one chance to use the exemption on growth up to that point [L7].
- **Sale restrictions** (lock-ups) commonly stop employees selling for a period after listing. These are contractual, not tax rules, and were not researched.
- **Proposed Canada Growth Incentive:** gains on qualifying shares sold after the company lists on a Canadian exchange would still qualify, but not a foreign listing [D3].

### Cash versus share consideration, in short

Cash crystallises tax in the year of the event. Shares of a Canadian acquirer usually defer it. Shares of a foreign acquirer can produce tax without cash. Options swapped for options defer it. The planner cannot know the form in advance, so it is a natural scenario input.

## BC-specific points

- **No separate BC rule for options or startup shares was found.** The BC Income Tax Act defines "taxable income" as having "the same meaning as in the federal Act" [B1, s. 1], so the 1/2 option deductions and the LCGE reduce BC taxable income as they do federal. BC rates and credits then apply as in the sibling primer [R1].
- **BC minimum tax** is computed from the federal AMT, scaled by the ratio of the lowest BC rate to the lowest federal rate [B1, s. 4.8]; the sibling primer gives 40% for 2026 [R1]. A year with a large option benefit or LCGE claim that triggers federal AMT also triggers BC minimum tax.
- **BC employee share ownership plan credit.** If an employer registers an employee share ownership plan under BC's Employee Investment Act, employees who buy newly issued equity shares for cash under it get a BC tax credit of 20% of the amount paid [B2, s. 7], capped at **$2,000 a year** of credit [B1, s. 13.1(2)]. The shares must be held in custody for three years [B2, s. 4(1)(d)(iv)]. The employer must be incorporated in BC, Canada or registered in BC, pay at least 25% of its payroll to employees working in BC, have no more than $500 million in assets with its affiliates, and raise no more than $5 million under such plans in two years [B2, s. 3]. This applies to share purchases, not options, and only where the employer has chosen to register a plan. Both Acts were current to 2026-11-10.
- **BC small business venture capital tax credit.** BC gives a tax credit to investors who receive a certificate for investing in a registered small business [B1, s. 21]. It is an investor incentive, not an employee one; not researched further.

## Modelling

### What makes this input unusual

A startup payout differs from every other input in a year-by-year projection:

- **Size is highly skewed.** Most outcomes are zero or small and a few are very large. A study of 20 years of US venture-backed high-tech companies found the reward to founders "zero in almost three quarters of the outcomes" [A1][A2]. Employees with common shares stand behind investors' preferred shares, which are usually paid back first in a sale (caveat 8), so even a sale at a headline price can return little to common shareholders.
- **Date is unknown,** and partly a choice: the employee can often exercise early, late, or never.
- **Form is unknown:** cash, acquirer shares, acquirer options, or a mix, with parts possibly paid later.
- **Tax character depends on the path.** The same dollar of growth can be employment income (half taxable, or fully taxable without the deduction), a capital gain (half taxable), an LCGE-sheltered gain (zero regular tax, 30% for AMT), or a deemed dividend.
- **It can cost money before it pays.** Exercising needs cash for the exercise price, and at a non-CCPC also for the tax on the spread.
- **It is undiversified:** the same company also pays the salary, so a failure can hit both at once.

### How existing planners represent it

| Approach | Where seen | What it captures | What it misses |
|---|---|---|---|
| One-time windfall at a chosen year | Every Dollar Counts calculator ("one-time windfalls") [P4] | Size and date as fixed inputs | Uncertainty; tax character unless entered separately |
| Income entry with a custom schedule | ProjectionLab: an "RSU Grant" income type; the user works out the vesting schedule and sets amounts over time [P1] | Timing of vesting income | Options; uncertainty |
| Income entry with a chosen tax character | Income Lab: "Other Income" where the user splits the amount into "tax-free, long-term capital gains, or ordinary income" [P2] | Tax mix, one-time or recurring | Uncertainty; the mix is the user's job |
| Asset with a planned sale | Income Lab: "Other Assets" with "Include a planned sale", entering "when the sale will occur, the sale price, and the adjusted basis at sale"; "only works when the amount will be received as a lump sum" [P2] | Sale year, proceeds, cost base, capital gain | Uncertainty; employment-benefit part |
| Deferred-compensation account | Income Lab: options or RSUs as an account with a balance, growth at the portfolio's return and a payout schedule, all treated as ordinary income [P2] | A balance growing until paid | Skew; growth at a portfolio rate understates risk |
| Exercise-decision comparison | Secfi Equity Planner: compares "exercising your equity now versus waiting until your company goes public" side by side; US tax [P3] | Choice of exercise timing | The household's wider plan; probability |

None of the planners or tools read for this primer weights a startup payout by probability or draws it at random. The sibling primer on existing planners describes their Monte Carlo layers as drawing investment returns [R2].

### Reasonable simplifications

Each option below is a fact pattern for a later decision ticket, not a recommendation.

1. **Leave it out of the base plan.** Project the household without the equity; the payout, if it comes, is upside. Costs nothing to build and matches the zero-in-most-outcomes evidence [A1]. It cannot show how much a payout would change the retirement date, which is likely the question the household cares about.
2. **One deterministic payout.** The user enters a year, a gross amount and a tax path; the engine taxes it in that year. Simple, consistent with the planners above, and easy to explain. It hides the uncertainty unless the user is told to enter a cautious figure.
3. **A few named payout scenarios.** For example "no payout", "modest exit in year X" and "large exit in year Y", each a separate scenario in the glossary's sense, compared side by side. Fits the planner's scenario model, shows the range, and needs no probabilities. The user still chooses the figures.
4. **Probability-weighted single figure.** Multiply each outcome by its probability and enter the sum. Easy, but the result is a figure that almost never occurs, and in a projection it smooths a cliff into a slope. Generally weaker than option 3 for a skewed outcome.
5. **A random exit event in a Monte Carlo layer.** In each trial, an exit happens in a given year with some probability, and its size is drawn from a skewed distribution (for example a point mass at zero plus a long tail). Shows a success-rate effect but needs probabilities and a distribution the household cannot know; the result is only as good as those guesses. Only makes sense if v1 has a Monte Carlo layer for returns.

**Inputs any of these needs**, per grant or lot: number of options or shares; exercise price; vesting dates; whether the grantor is a CCPC; whether the exercise price was at least fair market value at grant (deduction eligibility); exercise date or "exercise at the event"; fair market value at exercise (for early-exercised shares); assumed price per share at the event; event year; form of consideration; and, for the LCGE, the date the shares were acquired and the person's LCGE already used.

**A tax path the engine can compute** from those inputs, per person and per year:

1. Employment benefit = (value at exercise − exercise price) × number, in the year of exercise (non-CCPC) or sale (CCPC). Add to net income.
2. Deduction = 1/2 of the benefit if eligible, from taxable income.
3. Capital gain = (proceeds − value at exercise) × number, in the year of sale. Half to net income.
4. LCGE = up to the remaining lifetime limit, from taxable income, if the user declares the shares qualify.
5. AMT check: benefit at 100%, gain at 100% less 70% of any LCGE-sheltered part [L5][R1].
6. Cash: exercise price paid out in the exercise year; at a non-CCPC, tax on the benefit falls in the exercise year too.

### An invented example

An invented employee holds 10,000 options at a $1 exercise price, granted at fair market value. The company is sold for $20 a share in cash three years later. All figures are computed here.

| Path | Benefit (employment income) | Taxable after 1/2 deduction | Capital gain | Taxable gain before LCGE | Regular taxable income added in sale year |
|---|---|---|---|---|---|
| **A.** CCPC, exercise at sale | $190,000 in sale year | $95,000 | $0 | $0 | **$95,000** |
| **B.** CCPC, exercised early when shares were worth $3, held over 24 months | $20,000, deferred to sale year | $10,000 | $170,000 | $85,000; LCGE can remove it if the shares qualify | **$10,000** with LCGE; $95,000 without |
| **C.** Not a CCPC, exercised early at $3 | $20,000 in exercise year (tax due then, with no sale) | $10,000 in exercise year | $170,000 | $85,000 (no LCGE) | **$85,000** (plus $10,000 in the earlier year) |

Path B costs $10,000 in exercise price two years or more before the sale and loses it if the company fails, with a business investment loss as consolation. Path C also costs tax on $10,000 of taxable income in the exercise year. In every path, net income rises by the full benefit plus the taxable half of any gain, which is what the OAS recovery tax and the age amount test [R1]. In path B, $51,000 (30% of the $170,000 gain) plus the full $20,000 benefit enter adjusted taxable income for AMT; the next section shows when that matters.

### When the alternative minimum tax matters

The federal AMT for an individual is 20.5% of adjusted taxable income above the start of the 29% bracket ($181,440 for 2026), minus a basic minimum tax credit [L14, s. 127.51][R1]. That credit is half of the ordinary personal credits (basic personal amount, age amount, CPP and EI credits, Canada employment amount and others), four fifths of the donation credit, and a few more [L14, s. 127.531]. A person pays the higher of regular tax and AMT; the excess "can normally be carried forward for up to seven years" and used "to the extent that the taxpayer's regular tax payable for that year exceeds their AMT" [D3]. BC adds a minimum tax computed from the federal figure [B1, s. 4.8][R1].

Invented 2026 cases, federal only, computed here with a throwaway script. Credits are limited to the basic personal amount (reduced for net incomes between $181,440 and $258,482 [R1]) plus the Canada employment amount in working years; CPP deductions and other credits are left out.

| Case | Net income | Taxable income | Adjusted taxable income | Regular federal tax | Federal AMT | AMT above regular |
|---|---|---|---|---|---|---|
| Salary $150,000; path A ($190,000 benefit) | $340,000 | $245,000 | $340,000 | $53,079 | $31,362 | $0 |
| Salary $150,000; path B ($20,000 benefit, $170,000 gain, LCGE) | $255,000 | $160,000 | $221,000 | $29,062 | $6,962 | $0 |
| Other income $40,000; $1,000,000 gain, LCGE | $540,000 | $40,000 | $340,000 | $3,524 | $31,467 | **$27,943** |
| Other income $40,000; $600,000 gain, LCGE | $340,000 | $40,000 | $220,000 | $3,524 | $6,867 | **$3,343** |
| Other income $40,000; $300,000 gain, LCGE | $190,000 | $40,000 | $130,000 | $3,322 | $0 | $0 |
| Other income $40,000; $500,000 benefit, exercise at sale | $540,000 | $290,000 | $540,000 | $67,600 | $72,467 | **$4,867** |
| Other income $40,000; $1,000,000 gain, no LCGE | $540,000 | $540,000 | $1,040,000 | $150,100 | $174,967 | **$24,867** |

What the cases show, as facts for the fidelity decision:

- **The LCGE is what makes AMT large.** It removes the gain from regular tax entirely but leaves 30% of it in adjusted taxable income. With $40,000 of other income, AMT exceeds regular tax once an exempt gain passes roughly $546,000 (computed here).
- **Working years with a high salary rarely trigger it,** because regular tax on the salary is already above AMT.
- **Recovery is not guaranteed.** The carry-forward can only be used in years when regular tax exceeds AMT [D3]. A person whose income stays at $40,000 afterwards pays about $3,300 of regular federal tax a year (full basic personal amount) and has no AMT in those years, so seven years would recover about $23,100 of the $27,943 (computed here); the rest would lapse unless income rose.
- **Net income jumps even when taxable income does not.** In the $1,000,000 exempt-gain case net income is $540,000 while taxable income is $40,000. A person receiving OAS in that year would face the full recovery tax, which is computed on net income [R1].

## Open questions and caveats

1. **Budget 2026's Canada Growth Incentive is a proposal.** It would exempt up to $15 million of gains per qualifying individual per business on CCPC shares issued "on or after Budget Day and before 2037", held 36 months, issued "solely for cash consideration or in exchange for employment services", by a company with no more than $100 million in assets at issuance, outside excluded sectors, with 30% of the exempt gain counted for AMT [D3]. Integrity rules "will be released at a later date" [D3]. The accompanying Notice of Ways and Means Motion carries no draft text for it, only a line saying the Act "is modified to give effect to the proposals ... as described in the budget documents" [D4]. Unclear from the annex: whether shares bought by exercising an option count as issued for cash or for services, and the exact Budget Day date (the annex page is dated 2026-11-05). Because of the 36-month hold, it cannot shelter a gain before late 2029. It should be modelled, if at all, as a scenario switch.
2. **When CCPC status is tested for the deferral.** The Act ties 7(1.1) to a CCPC that "has agreed" to issue the share [L1], which reads as the time of grant. The CRA's employer page lists CCPC requirements "at the end of the tax year" in a general definition box [F2]. The CRA bulletin that discussed this (IT-113R4, archived, last updated 1996) returned a 404 for its full text. Not confirmed from a current CRA source.
3. **Proposals withdrawn.** Budget 2024 proposed raising the capital gains inclusion rate to two thirds and, alongside it, reducing the option deduction to 1/3; the CRA notes that on 2025-03-21 the government said it would "not proceed with the proposed change", and allowed a top-up deduction (line 24901) for exercises from 2024-06-25 to 2024-12-31 reported at 1/3 [F2][F4]. Budget 2025 lists "Cancelling the Proposed Capital Gains Tax Increase and Related Measures", and its footnote says the cancellation includes "the cancellation of the Canadian Entrepreneurs' Incentive" [D1]. The Budget 2024 text itself was not read; the details of the withdrawn measures rest on the CRA and Budget 2025 pages.
4. **LCGE 2027 figure.** Not yet published by the CRA; the $1,308,150 above is computed here from the sibling primer's 2.6% factor [R1] and may differ by rounding.
5. **AMT examples are simplified.** The AMT table uses only the basic personal amount and the Canada employment amount as credits, ignores CPP deductions and the enhanced CPP deduction, leaves BC minimum tax uncomputed, and relies on the Budget 2026 annex's description of the carry-forward [D3] rather than the Act's section 120.2, which was not read. Treat the dollar figures as indications of size, not as test values.
6. **Foreign acquirers.** Cross-border deals often use "exchangeable shares" (shares of a Canadian subsidiary of the acquirer, exchangeable for the acquirer's shares) to keep a rollover. This is known practice but was not traced to a primary source here. Cross-border matters are out of the map's scope.
7. **Earn-outs and escrows.** Beyond the five-year reserve [L10], the CRA's treatment of contingent earn-out proceeds was not researched.
8. **Liquidation preferences and dilution.** That venture investors' preferred shares are usually paid back before common shares, and that later funding rounds dilute existing holders, are standard features of venture financing but were not traced to a primary source here. Both reduce what a headline sale price means for an employee's common shares.
9. **The outcome statistics are US and old.** The "almost three quarters" figure is from a US study of venture-backed companies over roughly 1987 to 2008, quoted from the paper's abstract as reproduced on a law-school forum summary [A1][A2]; the full paper was not read (the PDF could not be rendered here). It concerns founders, not employees, and no Canadian equivalent was found.
10. **Restricted share units (RSUs) and other plans** were not in the ticket's scope. RSUs settled in newly issued shares fall under section 7, but the 110(1)(d) deduction requires an exercise price at least equal to value at grant [L2], which an RSU's zero price fails; CCPC RSUs might reach 110(1)(d.1). Not researched; the salary deferral arrangement rules may also apply.
11. **CPP on a deferred CCPC benefit.** The CRA page says a CCPC withholds no CPP on the benefit [F2]. Whether the benefit is pensionable earnings when recognised was not confirmed. In most cases the employee's salary already reaches the CPP maximum, so the effect is small.
12. **Summarised pages.** Canada.ca pages were read through a fetch tool that returns a summary [F1]–[F5]. Every rule in this primer also rests on the Income Tax Act, its Regulations, the BC statutes and the Budget annexes, which were read as full text on 2026-11-12, except where a CRA page is the only source: the withholding table, the 1 July 2021 start date and the 30-day notice for the vesting limit, the 2024 reporting codes [F2][F4], and the 2026 LCGE dollar figure [F1] (which matches the Act's $625,000 indexed by 2.0%).

## Sources

Income Tax Act and Regulations, consolidated to 2026-10-19 (Justice Laws website):

- [L1] Income Tax Act, section 7: agreement to issue securities to employees; 7(1.1) CCPC deferral; 7(1.3), (1.31) ordering; 7(1.4) exchange of options; 7(1.5) exchange of shares; 7(1.7) cancelled rights; 7(3), (4). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-7.html
- [L2] Income Tax Act, section 110: 110(0.1) "specified person" and "vesting year"; 110(1)(d), (d.01), (d.1), (e); 110(1.1) employer election on cash-outs; 110(1.3)–(1.44) the $200,000 limit. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-110.html
- [L3] Income Tax Act, section 110.6: "qualified small business corporation share"; 110.6(2)(a) the $625,000 figure; 110.6(2.1) deduction; 110.6(14)(f) newly issued shares. Amended 2026, c. 3. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-110.6.html
- [L4] Income Tax Act, section 117.1(1)(c): indexing of the $625,000 "for a taxation year that begins after 2025". https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-117.1.html
- [L5] Income Tax Act, section 127.52(1)(h): deductions allowed in adjusted taxable income (110(1)(d) and (d.1) absent; 7/5 of 110.6(2.1)). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-127.52.html
- [L6] Income Tax Act, section 85.1: share-for-share exchange. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-85.1.html
- [L7] Income Tax Act, section 48.1: election when a small business corporation becomes public. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-48.1.html
- [L8] Income Tax Act, section 53(1)(j): option benefit added to adjusted cost base. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-53.html
- [L9] Income Tax Act, sections 38(c) (allowable business investment loss is 1/2), 39(1)(c) (business investment loss), 50(1) (shares of a bankrupt or insolvent corporation). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-38.html , https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-39.html , https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-50.html
- [L10] Income Tax Act, section 40(1)(a)(iii): capital gains reserve. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-40.html
- [L11] Income Tax Act, section 84(3): deemed dividend on redemption or purchase of shares by the corporation. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-84.html
- [L12] Income Tax Act, section 125(7): "Canadian-controlled private corporation". https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-125.html
- [L13] Income Tax Regulations, section 6204: prescribed share. https://laws-lois.justice.gc.ca/eng/regulations/C.R.C.,_c._945/section-6204.html
- [L14] Income Tax Act, sections 127.51 (minimum amount: 20.5% of adjusted taxable income above the 117(2)(d) threshold, less the basic minimum tax credit) and 127.531 (basic minimum tax credit). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-127.51.html , https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-127.531.html

Canada Revenue Agency (read through a summarising fetch tool):

- [F1] "Indexation adjustment for personal income tax and benefit amounts", date modified 2026-03-12: LCGE $1,275,000 (2026) and $1,250,000 (2025); footnote "Indexation of the LCGE would resume in 2026". https://www.canada.ca/en/revenue-agency/services/tax/individuals/frequently-asked-questions-individuals/adjustment-personal-income-tax-benefit-amounts.html
- [F2] "Security options" (employers' payroll page), date modified 2026-03-26: timing by employer type, withholding, the $200,000 limit, cash-outs, 2024 and 2025 reporting. https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/payroll/benefits-allowances/security-options.html
- [F3] "Line 24900 – Security options deductions", page details 2026-05-04 (2025 tax year), with links to Form T1212 and Guide P113. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-24900-security-options-deductions.html
- [F4] "Line 24901 – Additional security options deduction", page details 2025-03-03. https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-24901-additional-security-options-deduction.html
- [F5] Guide T4037, "Capital Gains – 2025" (Rev. 25): small business corporation, qualified small business corporation share tests, cost of option shares, reserves. First 100,000 of 243,069 characters read. https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/t4037/capital-gains.html

Department of Finance:

- [D1] Budget 2025, "Annex 1: Details of economic and fiscal projections", date modified 2025-11-04: "Cancelling the Proposed Capital Gains Tax Increase and Related Measures" and footnote 3. https://budget.canada.ca/2025/report-rapport/anx1-en.html
- [D2] Budget 2025, "Tax measures: Supplementary information", date modified 2025-11-04: the government intends to proceed with "The proposed increase in the Lifetime Capital Gains Exemption to apply to up to $1.25 million of eligible capital gains". https://budget.canada.ca/2025/report-rapport/tm-mf-en.html
- [D3] Budget 2026, "Tax measures: Supplementary information", date modified 2026-11-05: "Canada Growth Incentive – Capital Gains Exemption", "Canada Growth Incentive – Rollover for Investments in Small Businesses", instalment threshold. https://budget.canada.ca/2026/report-rapport/tm-mf-en.html
- [D4] Budget 2026, "Notice of Ways and Means Motion to Amend the Income Tax Act and the Income Tax Regulations": the Canada Growth Incentive entries. https://budget.canada.ca/2026/report-rapport/nwmm-amvm-1-en.html

British Columbia:

- [B1] Income Tax Act (British Columbia), RSBC 1996, c. 215, current to 2026-11-10: section 1 ("taxable income"), 4.8 (minimum tax), 13.1 (net employee investment tax credit), 21 (small business venture capital tax credit). https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96215_01
- [B2] Employee Investment Act, RSBC 1996, c. 112, current to 2026-11-10: sections 3 (corporation eligibility), 4 (plan conditions), 7 (tax credit). https://www.bclaws.gov.bc.ca/civix/document/id/complete/statreg/96112_01

Planners and tools (vendor documentation, describing their own features):

- [P1] ProjectionLab help, "How would I model things like stock / RSU grants?", 2023-09-02. https://projectionlab.com/help/rsu-grants
- [P2] Income Lab help, "How to add stock options, RSUs, defined benefit plans, etc.", last published 2025-08-29. https://help.incomelaboratory.com/faqs/how-to-add-stock-options-rsus-defined-benefit-plans-etc
- [P3] Secfi, "Equity Planner". https://secfi.com/tools/equity-planner
- [P4] Every Dollar Counts FIRE calculator, inputs as described in the sibling primer on existing planners [R2]. https://everydollarcounts.ca/calculators/fire

Research:

- [A1] Hall, R. E. and Woodward, S. E., "The Burden of the Nondiversifiable Risk of Entrepreneurship", *American Economic Review* 100(3), 2010, pp. 1163–94; NBER Working Paper 14219, August 2008 (abstract read). https://www.nber.org/papers/w14219
- [A2] Harvard Law School Forum on Corporate Governance, "The Risk Burden of Entrepreneurship", 2009-07-29: an editor's summary of [A1] quoting "zero in almost three quarters of the outcomes" and data from "venture funding from 1987 to the present". Secondary; used only to locate the figure in [A1]. https://corpgov.law.harvard.edu/2009/07/29/the-risk-burden-of-entrepreneurship/

Sibling primers in this repository:

- [R1] "BC tax rules for a retirement projection, and yearly figures" (ticket #4): inclusion rate, cancelled two-thirds increase, dividends, OAS recovery tax and age amount on net income, AMT rate, exemption ($181,440 for 2026) and full inclusion of gains, BC minimum tax 40% for 2026, instalments, 2027 indexation factor. https://github.com/gartholomew/retirement-planning/blob/research/bc-tax-rules/docs/research/bc-tax-rules.md
- [R2] "Existing planners and reference calculators" (ticket #7). https://github.com/gartholomew/retirement-planning/blob/research/existing-planners/docs/research/existing-planners.md
