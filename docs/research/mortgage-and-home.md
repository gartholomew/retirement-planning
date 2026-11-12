# Mortgage, home equity and downsizing

How a mortgage, the equity in a home, and a later move to a cheaper home enter a year-by-year retirement projection for a household in British Columbia. Researched 2026-11-12 for [issue #10](https://github.com/gartholomew/retirement-planning/issues/10). Figures are for **2026** unless another year is named beside them.

This primer covers the home and the debt secured on it. Sibling primers cover the neighbouring topics, and this one points to them rather than repeating them:

- Account rules (RRSP, TFSA, RRIF, non-registered, contribution room, attribution between spouses): `docs/research/account-types.md` on branch `research/account-types`.
- Tax rates, the capital gains inclusion rate, the OAS recovery tax: `docs/research/bc-tax-rules.md` on branch `research/bc-tax-rules`.
- Return and inflation assumptions: `docs/research/returns-longevity-spending.md` on branch `research/returns-longevity-spending`.

Every household, mortgage and dollar amount in the examples is invented, for a fictional household. Source labels in square brackets, such as [L1], are listed under **Sources** at the end.

## Findings

- **A Canadian fixed-rate mortgage compounds twice a year, not monthly.** The Interest Act voids interest on a blended-payment mortgage unless the contract states the rate "calculated yearly or half-yearly, not in advance" [L1], and the FCAC's model disclosure for a fixed-rate mortgage says the interest "is compounded twice per year but charged monthly" [F7]. A monthly payment therefore uses the monthly rate i = (1 + j/2)^(1/6) − 1, where j is the quoted annual rate. The FCAC's own example ($300,000 at 2.50% over 25 years, $1,343.90 a month [F3]) matches this formula to the cent; monthly compounding would give $1,345.85.
- **The term and the amortization are different clocks.** The *term* is how long the contract and its rate last, from a few months to five years or more; the *amortization* is how long the whole debt takes to repay [F1]. The household must renew at the end of each term [F4], so a 25-year mortgage is a chain of terms, each at a rate nobody knows in advance. A projection needs a renewal-rate assumption, and recomputes the payment at each renewal over the remaining amortization.
- **Paying off a closed mortgage early costs a penalty, usually the greater of three months' interest and the interest rate differential (IRD)** [F5][F7]. Each lender sets its own IRD method [F9]. Within the term, penalty-free prepayment is capped by the contract's *prepayment privileges*, for example 10% of the original amount as a lump sum and a 10% payment increase each year in the FCAC's model contract [F7]. For a mortgage whose term is longer than five years, the Interest Act caps the penalty at three months' interest once five years have passed (not for corporate borrowers) [L1].
- **Interest on a home mortgage is not tax-deductible,** because the Income Tax Act allows interest only on money borrowed to earn income from a business or property [L4]. So prepaying earns a certain, after-tax return equal to the mortgage rate. "Pay down or invest" compares that with the after-tax, risk-bearing return of the account the money would otherwise go to. A fair comparison sends the same cash out of the household in both scenarios, carries both to the same horizon, and counts deferred tax on RRSP balances.
- **Selling a home that was the family's principal residence for every year owned is tax-free, but only if the sale is reported.** The exempt share of the gain is (1 + years designated) ÷ years owned [L2][C2]. Only one home per family unit can be designated for each year after 1981 [C1][C2]. Since 2016 the exemption is allowed only when the sale and designation are reported on Schedule 3 and Form T2091(IND) [C1]; a late designation can cost $100 a month, up to $8,000 [C3][L3]. A loss on a home is deemed nil [C2]. The "plus one" lets a household that sells one home and buys another in the same year shelter both [C2].
- **Downsizing in BC costs a few per cent of the sale price, spread across both transactions.** The buyer pays BC property transfer tax: 1% of fair market value up to $200,000, 2% to $2,000,000, 3% above that, and a further 2% on residential value over $3,000,000 [B1]; the seller pays none on the sale. A qualifying newly built home used as a principal residence is exempt up to $1,100,000, phased out by $1,150,000 [B2]. Real estate commission has no standard rate in BC and is negotiated [R1]. Legal fees for a BC conveyance carry 7% PST [B4], and residential real estate services are outside the PST [B5]. In the invented example below the costs come to about 4.5% of the sale price.
- **Proceeds of a fully sheltered sale are not income.** They do not raise net income, so they do not trigger the OAS recovery tax; what the household earns on the released money afterwards is taxed under the rules of the account it lands in. Proceeds create no RRSP room; they can fill unused TFSA room or go to a non-registered account (see the account-types primer). Two flipping rules can catch a home held only briefly: the federal rule taxes a gain on a home held under 365 days as business income without the exemption, unless a listed life event applies [C1][C2], and the BC home flipping tax applies to profit on a home held under 730 days, at up to 20% [B3].
- **Planners can treat home equity in four ways, and the choice decides whether a household's largest asset funds retirement at all.** Home equity is the home's value less the debts secured on it. A planner can (1) leave it out of retirement assets, as a reserve or bequest; (2) count only the housing it provides (no rent to pay), which Statistics Canada estimated adds 10% to 13% to the income of homeowners aged 60 to 69 [S1]; (3) model a dated sale (downsizing) that turns part of it into investable money; or (4) borrow against it. The borrowing routes are a HELOC (up to 65% of value) [F10], a reverse mortgage (usually from age 55, up to 55% of value) [F11], and the BC property tax deferment program (from age 55, at least 25% equity, prime plus 2% compounded monthly for taxes deferred from 2026 onward) [B6][B7][B8].
- **No official source supplies a home-price growth assumption.** The planning guidelines and data sets the returns primer read cover financial assets and inflation, not housing. A projection that values the home, or a future sale, needs its own assumption about house prices and should show how sensitive the result is to it.

## Terms

- **Mortgage:** a loan secured on real property. In a *closed* mortgage, prepayment is limited and breaking the contract costs a penalty; an *open* mortgage can be repaid at any time without penalty, usually at a higher rate [F2][F5].
- **Blended payment:** a regular payment that covers both interest and principal, so the interest share falls and the principal share rises over time. This is the standard Canadian residential mortgage, and the case section 6 of the Interest Act addresses [L1].
- **Term:** the period the mortgage contract and its rate are in effect [F1].
- **Amortization (period):** the time it would take to repay the whole debt at the current rate and payment [F1].
- **Renewal:** a new contract at the end of a term, on the remaining balance, at a new rate [F4].
- **Prepayment privilege:** the amount the contract lets the borrower prepay each year without penalty [F2][F5].
- **Interest rate differential (IRD):** a penalty measuring the interest the lender loses over the rest of the term because current rates are below the contract rate [F5].
- **Posted rate / discounted rate:** the rate a lender advertises, and a lower rate actually offered to a borrower [F3].
- **Principal residence exemption (PRE):** the reduction in a capital gain on a home that was designated as the owner's principal residence [L2][C1].
- **Family unit:** for the PRE, a person, their spouse or common-law partner, and their unmarried minor children [C2].
- **Fair market value (FMV):** the price a willing buyer would pay a willing seller in the open market [B1].
- **Property transfer tax (PTT):** BC's tax on registering an interest in land at the Land Title Office, paid by the person acquiring the interest [B1]. It is not the annual property tax.
- **Home equity:** the home's market value less every debt secured on it.
- **HELOC:** a home equity line of credit, a revolving loan secured on the home [F10].
- **Reverse mortgage:** a loan secured on the home that needs no regular payments; interest is added to the balance, which is repaid when the home is sold, the borrower moves out or the last borrower dies [F11].

## Mortgage mechanics

### The compounding convention

**The rule.** Section 6 of the Interest Act says that when a mortgage on real property is repaid by blended payments, "no interest whatever shall be chargeable" unless the mortgage states the principal and "the rate of interest chargeable on that money, calculated yearly or half-yearly, not in advance" [L1]. Section 7 caps the interest at that stated rate [L1]. So the quoted rate of a Canadian residential mortgage is a nominal annual rate compounded twice a year (or once). "Not in advance" means interest is charged at the end of each period on the balance owed during it.

**Current practice.** The FCAC's model information box for a fixed-rate mortgage (5.60%, five-year closed term, 20-year amortization, monthly payments) says: "This interest is compounded twice per year but charged monthly" [F7]. Its model box for a variable-rate mortgage uses the same wording [F8]. Lenders' own variable-rate contracts are said to differ: web searches surfaced lender disclosures and standard contract clauses that compound some rates monthly and state the equivalent half-yearly rate for Interest Act purposes, but none was read directly (see Open questions). The household's mortgage contract says which applies.

**A check against a regulator's figure.** The FCAC's interest-rate page gives a monthly payment of $1,343.90 for a $300,000 mortgage at 2.50% over 25 years [F3]. The formulas below give $1,343.8987 with half-yearly compounding (rounds to $1,343.90) and $1,345.85 with monthly compounding (computed here). This makes a good first unit test.

**Why it matters to a projection.** Using a plain j/12 monthly rate overstates the payment and the interest. On the worked example below the error is $3.63 a month. Small, but it makes the engine disagree with every bank statement and every official calculator.

### Payment and balance formulas

These are standard annuity formulas, written out here for the half-yearly convention. Let:

- L = amount borrowed (or the balance at the start of a term)
- j = quoted annual rate as a decimal (for example 0.04)
- m = compounding periods per year in the contract (2 for half-yearly; 12 if a variable-rate contract compounds monthly)
- p = payments per year (12 monthly, 26 bi-weekly, 52 weekly)
- n = number of payments in the amortization (years × p)

**Rate per payment period:**

> i = (1 + j/m)^(m/p) − 1

For monthly payments on a half-yearly rate this is i = (1 + j/2)^(1/6) − 1.
The **effective annual rate** is (1 + j/m)^m − 1.

**Level payment that repays L over n payments:**

> P = L × i / (1 − (1 + i)^(−n))

**Balance after k payments of P:**

> B_k = L × (1 + i)^k − P × ((1 + i)^k − 1) / i

**Interest paid in a stretch of payments** (for example one calendar year of 12 payments, from k₀ to k₁): payments made minus the fall in balance,

> interest = P × (k₁ − k₀) − (B_k₀ − B_k₁)

**At renewal**, the payment is recomputed with the same formula, using the balance at the end of the term as L, the new rate, and the remaining amortization as n (unless the household chooses a different amortization) [F4].

**Payment frequencies.** The FCAC defines them all from the monthly payment [F2]:

| Frequency | Payment |
| --- | --- |
| Monthly | P |
| Semi-monthly | P ÷ 2, twice a month |
| Bi-weekly | P × 12 ÷ 26 |
| Weekly | P × 12 ÷ 52 |
| Accelerated bi-weekly | P ÷ 2, every two weeks |
| Accelerated weekly | P ÷ 4, every week |

The accelerated forms pay the equivalent of one extra monthly payment a year [F2][F6], which shortens the amortization. For a non-monthly schedule, use i with the matching p (26 or 52).

**Rounding.** Lenders round the payment to the cent, and some compute interest daily, so a lender's schedule can differ from the closed form by cents per payment, and the final payment absorbs the difference. A yearly projection does not need that precision, but a test that compares against a bank statement does.

**Variable rate with fixed payments, and the trigger rate.** With a variable-rate mortgage whose payment is fixed, a rising rate moves more of each payment to interest; past a point none goes to principal and the balance grows [F2][F3]. The contract states the *trigger rate* at which the lender may raise the payment [F3]. The point where interest equals the payment is where i × B = P, so i = P/B; converted to a quoted rate (computed here) that is j = 2 × ((1 + P/B)^6 − 1) for half-yearly compounding, or j = 12 × P/B for monthly.

### Worked example (invented)

A fictional household borrows **$200,000** at a fixed **4.00%** a year, compounded half-yearly, over a **25-year** amortization, with **monthly** payments and a **five-year term**. Everything below is computed here and can be checked with a calculator.

1. Effective annual rate: 1.02² − 1 = **4.04%**.
2. Monthly rate: i = 1.02^(1/6) − 1 = **0.0033058903** (about 0.3306% a month).
3. Payments: n = 25 × 12 = 300.
4. Payment: P = 200,000 × 0.0033058903 ÷ (1 − 1.0033058903^(−300)) = **$1,052.04**.
5. First payment: interest 200,000 × 0.0033058903 = **$661.18**; principal 1,052.04 − 661.18 = **$390.86**; balance **$199,609.14**.
6. Balance at the end of the term (k = 60): B₆₀ = 200,000 × 1.0033058903⁶⁰ − 1,052.04 × (1.0033058903⁶⁰ − 1) ÷ 0.0033058903 = **$174,107.86**. A month-by-month schedule with interest rounded to the cent gives the same figure.
7. Interest paid over the term: 60 × 1,052.04 − (200,000 − 174,107.86) = 63,122.40 − 25,892.14 = **$37,230.26**.
8. Renewal for the remaining 20 years (n = 240) on $174,107.86: at 5.50% the payment becomes **$1,191.58**; at 3.00% it becomes **$963.98**. The renewal rate moves the payment by more than 10% either way.
9. If the engine wrongly compounded monthly, step 4 would give **$1,055.67**.
10. Paying the accelerated bi-weekly amount instead (1,052.04 ÷ 2 = $526.02 every two weeks, at the bi-weekly rate 1.02^(2/26) − 1) repays the loan in about **21.9 years** rather than 25.
11. If this were a variable-rate, fixed-payment mortgage compounding half-yearly, the trigger point at the start would be j = 2 × ((1 + 1,052.04 ÷ 200,000)^6 − 1) ≈ **6.40%**.

### Term, renewal and switching lenders

**What it is.** A term ends; the household then renews with its lender, switches to another, or pays off the balance [F4].

- A federally regulated lender, such as a bank, must send a renewal statement **at least 21 days** before the term ends, and must give the same notice if it will not renew. The statement gives the balance, rate, payment frequency, term and charges, and the offered rate cannot rise before the renewal date [F4].
- With no action, the mortgage may renew automatically, possibly not at the best rate [F4].
- Switching lenders means a new approval on the new lender's criteria, and may involve discharge, registration, appraisal and other fees [F4]. OSFI does not expect federally regulated lenders to apply the minimum qualifying rate (the "stress test": the greater of the contract rate plus 2% and 5.25%) to an uninsured mortgage switched to another federally regulated lender with no increase in the amount or the amortization [O1]. OSFI's announcement of that exemption dates it to 21 November 2024 [O2].
- Maximum amortization on a new mortgage with less than 20% down is 25 years, or 30 years for a first-time buyer or a new build; with 20% or more down, the lender sets the maximum [F1].

**A public rate series.** The Bank of Canada publishes the chartered banks' posted rate for a five-year conventional mortgage as a weekly series (V80691335), machine-readable through its Valet API; it stood at 6.19% for the week of 2026-11-04 [K1]. It is a *posted* rate: borrowers are often offered a discount below it [F3], and lenders may use posted rates in IRD penalties [F5]. Reuse is subject to the Bank's terms of use, linked from each response [K1].

**Why it matters to a projection.** Each renewal is a rate reset. The engine needs either one assumed rate for the whole remaining amortization (simple; ignores rate risk) or a renewal-rate path (an assumption per term, or one drawn from the same economic scenario as investment returns). The term end date is a household-profile input. A household that retires before its mortgage is paid off may also face a renewal on retirement income; the published sources speak of approval criteria, not of retirees specifically.

### Prepayment privileges and penalties

**Privileges.** A closed mortgage usually limits how much extra the household may pay each year; the limit is in the contract and varies by lender [F2][F5]. The FCAC's model contract uses "10+10": once a year, raise the payment by 10% of the original payment and pay a lump sum of up to 10% of the original amount [F7]. Unused privileges usually do not carry over [F5]. Increased payments normally cannot be lowered again until the term ends [F6].

**Penalties.** Paying more than the privilege allows, or paying off the mortgage within the term, costs a penalty [F7]. The FCAC says it "will usually be the higher of" three months' interest on the balance and the IRD, and that the lender usually uses the IRD when the household's rate is above current rates and the contract is under five years old [F5]. The IRD compares the interest left in the term at two rates; each lender chooses which (posted rate, contract rate, or posted rate less the original discount) [F5]. The FCAC's worked example [F5]:

| Input | Value |
| --- | --- |
| Balance | $200,000 |
| Contract rate | 6% |
| Months left in the term | 36 |
| Posted rate for a 36-month term today | 4% |
| Three months' interest | about $3,000 (200,000 × 6% × 3/12) |
| IRD | about $12,000 (200,000 × 2% × 3 years) |
| Penalty | $12,000, plus possibly an administration fee |

The FCAC's industry Code of Conduct requires federally regulated lenders to explain their method, disclose the comparison rate and remaining term used, and post a penalty calculator on their website [F9].

**The five-year rule.** Under section 10 of the Interest Act, when principal or interest on a mortgage is not due until more than five years after the mortgage's date, anyone liable may, after those five years, pay off the principal and interest "together with three months further interest in lieu of notice", and no further interest is chargeable [L1]. It does not apply to a mortgage given by a corporation [L1]. In practice this caps the penalty on a term longer than five years at three months' interest after year five.

**Porting.** A portable mortgage lets the household carry its rate and terms to a new home, which avoids breaking the contract [F5]. This matters for downsizing within a term.

**Why it matters to a projection.** Extra payments in a "pay down" scenario must respect the yearly privilege, and a sale in mid-term (downsizing) needs a penalty estimate unless the mortgage is open, ported or at term end. The engine can approximate three months' interest exactly from balance and rate; the IRD depends on a future posted rate and on the lender's method, so it is at best an estimate from an assumed rate.

## Pay down or invest

**How the comparison is framed.** Money that could prepay the mortgage could instead go into a TFSA, an RRSP or a non-registered account. The two sides differ in four ways:

1. **Return.** Prepaying saves interest at the mortgage rate. Because interest on money borrowed to buy one's own home is not deductible (the Act allows interest only on money borrowed "for the purpose of earning income from a business or property" [L4]), the saving is an after-tax return equal to the mortgage rate. The investment side earns the account's return after the account's tax: tax-free in a TFSA; a deduction now and tax on withdrawal in an RRSP, so the outcome turns on the marginal rates at the two ends; taxed each year (interest and dividends) and on realised gains in a non-registered account. The account-types and BC tax primers hold those rules.
2. **Risk.** The prepayment return is certain for the rest of the term. An equity portfolio's expected return is higher and uncertain. Comparing a certain rate with an *expected* risky return is not like with like; a fairer comparison is either against a similar-risk asset (such as a bond or GIC yield) or across the whole range of outcomes the engine already simulates for returns.
3. **Liquidity.** Money in a TFSA can be withdrawn at any time; money in home equity can only be reached by selling or borrowing against the home (see Home equity). Prepayment is capped each year by the privilege, and unused privilege usually does not carry over [F5].
4. **Room.** TFSA and RRSP room are limited and per person; the mortgage is not. Once room is full, the comparison is against the non-registered account.

**What a projection needs to make the comparison fair.**

- **Equal cash out in both scenarios.** The extra dollars go either to the mortgage or to the chosen account, so household spending is identical.
- **What happens after payoff.** In the pay-down scenario, the mortgage ends sooner; the freed payment should then flow to investments, or the comparison is biased toward investing.
- **A common horizon and a common measure.** Compare after-tax net worth (investments, plus home equity, less debt) at the same date, with the deferred tax on RRSP and RRIF balances deducted, or compare the sustainable spending each scenario supports. The drawdown primer discusses outcome measures.
- **Renewal rates.** Past the current term, the "return" from prepaying is the unknown renewal rate, so the comparison inherits the renewal-rate assumption.
- **RRSP refund.** An RRSP contribution produces a tax refund. The scenario has to say whether that refund is spent, invested, or used to prepay.
- **Interactions in retirement.** A household that enters retirement with no mortgage needs less income each year, so it withdraws less from RRSP and RRIF accounts; that lowers taxable income and, for some, the OAS recovery tax (see the BC tax primer). A per-person, after-tax engine captures this automatically; a shortcut comparison of rates does not.

Borrowing against the home to invest changes the tax answer, because interest on money borrowed to earn income from property can be deductible [L4]. That is a leverage strategy rather than a choice of where to put savings, and it is noted here only so a later ticket can rule it in or out.

## Principal residence exemption

**What it is.** When a person sells a home, any gain is a capital gain, but the principal residence exemption reduces it. Under paragraph 40(2)(b) of the Income Tax Act the taxable gain is A − (A × B ÷ C) − D, where [L2]:

- **A** is the gain otherwise calculated (proceeds less the adjusted cost base and the costs of selling);
- **B** is one plus the number of tax years, ending after the acquisition date, for which the property is designated as the person's principal residence while they were resident in Canada;
- **C** is the number of tax years, ending after the acquisition date, in which the person owned the property, alone or jointly;
- **D** only applies to people who made a 1994 capital gains election, and is zero for most.

**Conditions.** The person must own the home, alone or jointly; it must be "ordinarily inhabited" in the year by the person, their spouse or common-law partner, or child; and they must designate it [C1][C2]. Houses, cottages, condominiums, apartments, trailers and houseboats qualify [C1]. The land counts up to half a hectare unless more was needed to use the home [C2].

**One home per family per year.** For each year after 1981, a family unit (the person, their spouse or common-law partner, and unmarried minor children) can designate only one property [C1][C2]. A couple who own both a house and a cottage must choose which one shelters each year.

**The "plus one".** The extra year in B lets a household that sells one home and buys another in the same year treat both as principal residences for that year, though only one can be designated for it [C2].

**Reporting.** Since the 2016 tax year, the CRA allows the exemption only if the sale and designation are reported on the return [C1]: Schedule 3 and Form T2091(IND) [C1][C2]. A late designation can be accepted, with a penalty [C1] of the lesser of $8,000 and $100 for each complete month since the original due date [C3][L3].

**Losses.** A loss on a property used mainly as a residence is deemed nil, so it cannot offset other gains [C2].

**Change in use.** Turning all or part of the home into a rental can trigger a deemed sale at fair market value, with elections to defer it [C2]. Rental property is out of v1 scope.

**Flipping.** For sales on or after 1 January 2023, a gain on a home held less than 365 consecutive days is business income, fully taxable and not eligible for the exemption, unless a listed life event applies (death, a move at least 40 km closer to work or school, involuntary job loss, separation and others) [C1][C2].

**Examples (invented).**

- *Full shelter, with the plus one.* A fictional couple bought their house in 2000 and sell it in 2027, buying a condo the same year. C = 28 (tax years 2000 to 2027). Designating the house for 2000 to 2026 gives B = 1 + 27 = 28, so B ÷ C = 1 and the whole gain is exempt. 2027 stays free to designate the condo.
- *Partial shelter.* A fictional owner sells a property owned for 10 tax years, designated for 6 of them, for a $300,000 gain. Exempt part: 300,000 × (1 + 6) ÷ 10 = $210,000. Remaining gain: $90,000, of which half ($45,000) is taxable income at the 2026 inclusion rate (see the BC tax primer).

**Why it matters to a projection.** For a household with one home it has always lived in, the sale is tax-free and the engine can treat the proceeds as cash. The exemption only needs modelling when the household owns two residences (a cottage), has rented the home out, or sells soon after buying. A taxable portion would land in one year's income and could raise that year's tax and OAS recovery sharply.

## Downsizing

**What it is.** Selling the current home and buying a cheaper one (or renting) to release equity and often to lower carrying costs. In a projection it is a dated event that converts part of home equity into investable money, net of transaction costs.

### Costs on the sale

- **Real estate commission.** BC sets no rate. The BC Financial Services Authority says there is "no standard rate of commission" and the seller can negotiate any structure; charging commission on the difference between list and sale price is prohibited, and the listing agent must give the seller a form setting out the expected payments when each offer is presented [R1]. (BCFSA's site refused automated fetches; these points come from a search tool's excerpt of its consumer guide.)
- **GST on commission.** A GST-registered agent "has to charge and remit GST/HST on their commission", and the agent's services are "generally taxable even when the real property in question is exempt" [C5]. In BC that is 5% GST. BC's PST does not apply to residential real estate services: the planned extension of PST to *non-residential* real estate services, announced for 1 October 2026, is paused [B5].
- **Legal or notary fees.** Fees are not regulated; they are negotiated. Preparing conveyance documents is a legal service, and PST at 7% applies to legal services relating to BC property, on the fees and some charges but not on ordinary disbursements [B4]. GST at 5% also applies to the fees.
- **Mortgage payout.** The balance, plus a prepayment penalty if the mortgage is closed and mid-term, unless it is ported (see above) [F5]. The FCAC also lists discharge fees among switching costs [F4].
- **The seller pays no property transfer tax.**
- **GST on the price.** "Sales of used owner-occupied homes are usually exempt", because an owner who is not a builder is not selling a taxable supply [C4].

### Costs on the purchase

- **Property transfer tax** on the fair market value at registration [B1]:

| Portion of fair market value | Rate (2026) |
| --- | --- |
| Up to $200,000 | 1% |
| $200,000 to $2,000,000 | 2% |
| Above $2,000,000 | 3% |
| Residential value above $3,000,000 | a further 2% |

  A foreign national, foreign corporation or taxable trustee also pays the additional property transfer tax in specified areas [B1] (not relevant to a resident household).

- **Newly built home exemption.** A Canadian citizen or permanent resident buying a newly built home (including a new condo unit never occupied) as their principal residence pays no PTT if the fair market value is $1,100,000 or less, with a partial exemption phasing out by $1,150,000 (thresholds since 1 April 2024) [B2]. A downsizer buying a new condo may qualify.
- **First-time buyer exemption:** not available to a household that has owned a home.
- **GST on a new home.** "Only homes sold by builders are taxable" [C4], so a newly built home bought from a builder carries GST, while a resale home generally does not. (New housing GST rebates were not researched.)
- **Legal fees** as on the sale.

### Flipping rules after a downsizing

A household that buys a smaller home and then sells it soon after faces two separate rules:

- **Federal:** a home held under 365 consecutive days, unless a life-event exception applies: the gain is business income and the exemption is lost [C1][C2].
- **BC home flipping tax:** in force since 1 January 2025 under the *Residential Property (Short-Term Holding) Profit Tax Act*. It applies to profit on a BC residential property owned for less than 730 days, at 20% of net taxable income if sold within 365 days and declining to nil at 730 days [B3]. A seller who lived in the home for at least 365 days may deduct up to $20,000 under the primary residence deduction, subject to conditions [B3]. It is separate from income tax [B3].

### How the proceeds are treated

- **Tax.** If the home was the principal residence for every year owned, the gain is fully exempt [C1] and adds nothing to income. Exempt proceeds do not affect net income, so they do not affect the OAS recovery tax or other income-tested amounts in the year of sale.
- **Where they go.** The released money is ordinary capital. It creates no RRSP room (sale proceeds are not earned income). It can fill each partner's unused TFSA room, and the rest goes to non-registered accounts, where future income and gains are taxed, and attributed back if one partner gives money to the other. The account-types primer holds those rules.
- **Housing costs after the move.** A smaller home usually changes property tax, insurance, maintenance and, for a condo, adds strata fees. These are spending inputs, not tax rules.

### Worked example (invented)

A fictional couple sells their house for **$1,400,000** and buys a resale condo for **$800,000** in the same year. Their remaining mortgage is **$150,000** at 4%, mid-term, with a three-months'-interest penalty. Commission is an **invented 3%** of the price, not a quoted market rate; legal fees are an **invented $1,500** per transaction before tax.

| Item | Amount |
| --- | --- |
| Sale price | $1,400,000 |
| Commission (3%) | −$42,000 |
| GST on commission (5%) | −$2,100 |
| Legal fees on sale, with 7% PST and 5% GST | −$1,680 |
| Mortgage payout | −$150,000 |
| Penalty (150,000 × 4% × 3/12) | −$1,500 |
| **Cash from the sale** | **$1,202,720** |
| Condo price | −$800,000 |
| PTT: 1% × $200,000 + 2% × $600,000 | −$14,000 |
| Legal fees on purchase, with taxes | −$1,680 |
| **Equity released to invest** | **$387,040** |

Transaction costs total $62,960, about **4.5%** of the sale price, before moving costs. If the house was their principal residence for every year owned, none of the gain is taxed.

**Why it matters to a projection.** A downsizing event needs: a year, a sale price (or the home's projected value that year), a purchase price (or "rent instead"), the costs above, the mortgage balance and penalty at that date, and a rule for where the released money goes. PTT is fully determined by the purchase price and the rate table, so the engine can compute it exactly. Commission and legal fees are household assumptions.

## Home equity

**Whether to count it.** Home equity is often a household's largest asset, but it does not pay income while the household lives in the home. The sources read show four ways a planner can treat it:

1. **Leave it out of retirement assets.** Show it in net worth but not in the money available to spend. This treats the home as a reserve (for late-life care, or a survivor's needs) or as a bequest. It understates resources for a household that intends to downsize.
2. **Count the housing it provides.** An owner who has paid off the mortgage does not pay rent. Statistics Canada's 2010 study measured this as the value of housing services, mainly by a user-cost method, and found it raises the income of retirement-age homeowners by 10% to 13% for ages 60 to 69 and 12% to 15% for ages 70 and over [S1]. The study deliberately did not count drawing down equity as income ("This paper does not address this additional potential source of income"), and its estimates are sensitive to the assumed house-price growth [S1]. In a spending-based projection, this treatment is implicit: housing costs (property tax, insurance, upkeep) go in the spending input, and no rent does.
3. **Model a dated sale.** Count the equity only through a downsizing (or move to rental) event at a chosen age, net of costs (see Downsizing). This is the treatment closest to what the household controls.
4. **Borrow against it.** Turn equity into cash flow without selling:
   - A **HELOC** lends up to 65% of the home's value, usually at prime plus a margin, and the lender can change the rate at any time; interest-only payments never repay the loan [F10].
   - A **reverse mortgage** is usually for owners aged 55 or over and lends up to 55% of the home's current value, depending on the ages of those on title, the home and the lender. There are no regular payments; interest is added to the balance, rates are usually higher than for a mortgage or HELOC, and the balance is due when the home is sold, the owner moves out, or the last borrower dies. The estate may have a set period to repay [F11].
   - **BC property tax deferment** is a provincial loan that pays the annual property tax, secured by a lien on the home [B6]. The regular program is for owners aged 55 or over, surviving spouses and people with disabilities [B6], and requires at least 25% equity [B8]. For taxes deferred for 2026 and later years, interest is prime plus 2%, set quarterly and compounded monthly; taxes deferred for 2025 and earlier carry simple interest at no more than prime minus 2% [B7].

**How much equity can be turned into income.** A 2026 C.D. Howe Institute memo (a think-tank analysis, read here only through a search excerpt) estimates that in 2019 the average homeowner who converted their home into an annuity could have received about $1,750 a month, less than the national average rent of $1,940 at the time [S2]. The point for a planner is that home equity converted to income may not even cover the rent the household would then need to pay.

**Carrying costs in BC.** A projection that keeps the home needs its yearly costs. Two BC programs reduce property tax for a principal residence:

- The **home owner grant**: the grant threshold for 2026 is an assessed value of $2,075,000; above it the grant falls by $5 for each $1,000 of value [B9]. From 1 January 2027 the regular grant is $570 and the grant for owners aged 65 or over is $845 everywhere in BC, as the extra $200 for northern and rural properties ends [B9][B10]. A senior "must pay at least $100 in property taxes before claiming the home owner grant" [B10].
- **Property tax deferment**, above.

**What a projection needs.** For the home: today's value, an assumed growth rate (no official source supplies one; see Open questions), yearly carrying costs, the mortgage, and the household's treatment of the equity (one of the four above). For a sale: the event described under Downsizing. Showing net worth with and without home equity lets the household see both views.

## Open questions and caveats

1. **Variable-rate compounding may vary by lender.** The FCAC's model variable-rate disclosure compounds half-yearly [F8]; that some lenders compound variable rates monthly rests on search results, not on a lender document read directly. The household's own contract is the source; the engine should take compounding frequency as an input with half-yearly as the default.
2. **The IRD method is lender-specific** [F5][F9]. The engine can only estimate it from an assumed future posted rate. Whether v1 models it, or assumes sales happen at term end, is a scope choice.
3. **OSFI and renewal.** OSFI's minimum qualifying rate page (2026-01-29) was read directly and says the rate is reviewed "at least annually" [O1]; the 21 November 2024 effective date of the straight-switch exemption comes from a search excerpt of OSFI's announcement [O2]. The exemption covers federally regulated lenders only; provincially regulated lenders such as BC credit unions were not researched.
4. **Commission and legal fee levels.** No primary source states typical rates. BCFSA says commissions are negotiable [R1]; its pages could not be fetched directly and were read through search excerpts. Secondary write-ups quote tiered commission structures; none is used here. The worked example's rates are invented.
5. **Land title registration fees** (Land Title and Survey Authority) and mortgage discharge fees were not researched; both are small.
6. **House-price growth.** No official planning assumption for Canadian or BC house prices was found. The returns primer reports that the macrohistory data set it reviewed has empty housing-return columns for Canada. Statistics Canada's study assumed 6% a year for its main estimates and showed a 4% rate changes the results materially [S1]; that is a research assumption from 2010, not a recommendation.
7. **Capital gains inclusion rate.** The partial-shelter example uses the 2026 half inclusion; the BC tax primer owns that rule.
8. **New housing GST rebates** and the GST treatment of a substantially renovated home were not researched.
9. **The C.D. Howe estimate [S2]** was read only through a search excerpt of the memo: the PDF downloaded, but its text could not be extracted past the first paragraph. It is a think-tank analysis, not an official figure.
10. **Retirees qualifying for a new mortgage** (for example, a bridge loan while buying before selling) was not researched; the FCAC's renewal page speaks only of the new lender's criteria [F4].
11. **Home owner grant in 2026.** The pages read state the 2027 amounts and the 2026 threshold; the 2026 grant amounts for northern and rural properties were not stated beyond the $200 supplement that ends in 2027 [B9][B10].

## Sources

Primary sources first. Dates are each page's own "last updated" or "page details" date where shown.

**Federal legislation**

- [L1] *Interest Act*, R.S.C. 1985, c. I-15, ss. 6, 7 and 10. Last amended 2008-06-18. https://laws-lois.justice.gc.ca/eng/acts/I-15/FullText.html
- [L2] *Income Tax Act*, R.S.C. 1985, c. 1 (5th Supp.), s. 40, in particular 40(2)(b). https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-40.html
- [L3] *Income Tax Act*, s. 220(3.5), penalty for late, amended or revoked elections. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-220.html
- [L4] *Income Tax Act*, s. 20(1)(c), deduction of interest. https://laws-lois.justice.gc.ca/eng/acts/I-3.3/section-20.html

**Financial Consumer Agency of Canada (FCAC)**

- [F1] Mortgage terms and amortization (2025-10-15). https://www.canada.ca/en/financial-consumer-agency/services/mortgages/mortgage-terms-amortization.html
- [F2] Choosing a mortgage that is right for you (2025-10-15). https://www.canada.ca/en/financial-consumer-agency/services/mortgages/choose-mortgage.html
- [F3] Mortgage interest rates (2024-02-23). https://www.canada.ca/en/financial-consumer-agency/services/mortgages/interest-on-mortgages.html
- [F4] Renewing your mortgage (2025-10-15). https://www.canada.ca/en/financial-consumer-agency/services/mortgages/renew-mortgage.html
- [F5] Mortgage fees: prepayment penalties (2025-10-15). https://www.canada.ca/en/financial-consumer-agency/services/mortgages/reduce-prepayment-penalties.html
- [F6] Paying off your mortgage faster (2025-10-15). https://www.canada.ca/en/financial-consumer-agency/services/mortgages/pay-mortgage-faster.html
- [F7] Information box example: credit agreement for a fixed interest loan for a fixed amount (mortgage) (2025-10-07). https://www.canada.ca/en/financial-consumer-agency/services/industry/bulletins/information-box-examples/credit-agreement-fixed-mortgage.html
- [F8] Information box example: credit agreement for a variable interest loan for a fixed amount (mortgage) (2025-10-07). https://www.canada.ca/en/financial-consumer-agency/services/industry/bulletins/information-box-examples/credit-variable-fixed-mortgage.html
- [F9] Code of Conduct for Federally Regulated Financial Institutions: mortgage prepayment information (2025-09-24). https://www.canada.ca/en/financial-consumer-agency/services/industry/laws-regulations/mortgage-prepayment-information-code.html
- [F10] Home equity lines of credit (2025-10-15). https://www.canada.ca/en/financial-consumer-agency/services/mortgages/home-equity-line-credit.html
- [F11] Reverse mortgages (2025-10-15). https://www.canada.ca/en/financial-consumer-agency/services/mortgages/reverse-mortgages.html

**Office of the Superintendent of Financial Institutions (OSFI)**

- [O1] Minimum qualifying rate for uninsured mortgages (2026-01-29). https://www.osfi-bsif.gc.ca/en/supervision/financial-institutions/banks/minimum-qualifying-rate-uninsured-mortgages
- [O2] OSFI exempts uninsured mortgage straight switches from the prescribed MQR and implements portfolio LTI limits. Read through a search tool's excerpt. https://www.osfi-bsif.gc.ca/en/guidance/guidance-library/osfi-exempts-uninsured-mortgage-straight-switches-prescribed-mqr-implements-portfolio-lti-limits

**Bank of Canada**

- [K1] Valet API, series V80691335, "Conventional mortgage, 5-year" (weekly; observation dated 2026-11-04 read on 2026-11-12). https://www.bankofcanada.ca/valet/observations/V80691335/json ; terms of use: https://www.bankofcanada.ca/terms/

**Canada Revenue Agency (CRA)**

- [C1] Principal residence (2026-02-05). https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/personal-income/line-12700-capital-gains/principal-residence-other-real-estate.html
- [C2] Income Tax Folio S1-F3-C2, Principal Residence, ¶2.6.1–2.6.6, 2.9–2.20, 2.28, 2.31–2.35, 2.48–2.64. https://www.canada.ca/en/revenue-agency/services/tax/technical-information/income-tax/income-tax-folios-index/series-1-individuals/folio-3-family-unit-issues/income-tax-folio-s1-f3-c2-principal-residence.html
- [C3] Reporting the sale of your principal residence for individuals (other than trusts) (2021-06-26). https://www.canada.ca/en/revenue-agency/programs/about-canada-revenue-agency-cra/federal-government-budgets/budget-2016-growing-middle-class/reporting-sale-your-principal-residence-individuals.html
- [C4] GST/HST Info Sheet GI-004, Sales by Individuals of Owner-Occupied Homes (August 2004; page 2026-10-13). https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/gi-004/sales-individuals-owner-occupied-homes.html
- [C5] GST/HST in special cases, section "Real estate agents (services)" (2026-06-18). https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/charge-collect-special-cases.html

**Government of British Columbia**

- [B1] Property transfer tax (last updated 2025-12-03). https://www2.gov.bc.ca/gov/content/taxes/property-taxes/property-transfer-tax
- [B2] Newly built home exemption (last updated 2026-01-06). https://www2.gov.bc.ca/gov/content/taxes/property-taxes/property-transfer-tax/exemptions/newly-built-home-exemption
- [B3] BC home flipping tax (last updated 2026-06-08). https://www2.gov.bc.ca/gov/content/taxes/income-taxes/bc-home-flipping-tax
- [B4] PST Bulletin PST 106, Legal Services (issued March 2013, revised October 2026). https://www2.gov.bc.ca/assets/gov/taxes/sales-taxes/publications/pst-106-legal-services.pdf
- [B5] Notice 2026-001, Notice to providers of professional services (last updated 2026-09-21). https://www2.gov.bc.ca/gov/content/taxes/sales-taxes/pst/publications/notice-professional-services
- [B6] Property tax deferment program (last updated 2026-04-17). https://www2.gov.bc.ca/gov/content/taxes/property-taxes/annual-property-tax/defer-taxes
- [B7] Interest and fees for property tax deferment (last updated 2026-07-02). https://www2.gov.bc.ca/gov/content/taxes/property-taxes/annual-property-tax/property-tax-deferment-program/tax-deferment-interest-fees
- [B8] Understanding equity, property tax deferment (last updated 2026-03-17). https://www2.gov.bc.ca/gov/content/taxes/property-taxes/annual-property-tax/property-tax-deferment-program/understanding-equity
- [B9] Home owner grant (last updated 2026-09-22). https://www2.gov.bc.ca/gov/content/taxes/property-taxes/annual-property-tax/home-owner-grant
- [B10] Home owner grant for seniors (last updated 2026-07-03). https://www2.gov.bc.ca/gov/content/taxes/property-taxes/annual-property-tax/home-owner-grant/senior

**BC Financial Services Authority (BCFSA)**

- [R1] Consumer Guide to Remuneration. The site refused automated fetches (HTTP 403); read through a search tool's excerpt. https://www.bcfsa.ca/public-resources/real-estate/consumer-resources/consumer-guide-remuneration

**Research and analysis**

- [S1] Statistics Canada, *Incomes of Retirement-age and Working-age Canadians: Accounting for Home Ownership*, Economic Analysis Research Paper Series, catalogue 11F0027M, no. 64, July 2010. https://www150.statcan.gc.ca/n1/pub/11f0027m/2010064/part-partie1-eng.htm
- [S2] C.D. Howe Institute, memo on housing wealth and retirement income, June 2026. Think-tank analysis, read through a search tool's excerpt. https://cdhowe.org/wp-content/uploads/2026/06/Memo_0617_Stapleton-and-Busby_2026.pdf
