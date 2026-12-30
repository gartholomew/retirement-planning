import type { HouseholdProfile } from "@/engine/householdProfile";
import { defaultAssumptionValues } from "@/engine/defaultAssumptions";
import type { Scenario } from "@/engine/scenario";

// A fictional household, built in so the planner can be explored before anything real is entered. Every figure but the
// default assumptions is invented.
export const exampleScenario: Scenario = {
  levers: {
    solvedFor: "sustainableSpending",
    retirementSpending: 60_000,
    people: {
      partnerA: {
        plannedRetirementYear: 2050,
        partTimeYears: 0,
        partTimePay: 0,
        cppStartAge: 65,
        oasStartAge: 65,
      },
      partnerB: {
        plannedRetirementYear: 2052,
        partTimeYears: 0,
        partTimePay: 0,
        cppStartAge: 65,
        oasStartAge: 65,
      },
    },
  },
  assumptions: {
    ...defaultAssumptionValues,
    // TODO(https://github.com/gartholomew/retirement-planning/issues/77): shortcut: death ages set by hand, where
    // every other assumption here is a default; use the default death ages from the planning-age table.
    deathAges: { partnerA: 95, partnerB: 97 },
  },
  oneTimeEvents: {
    equityPayout: null,
    mortgagePrepayments: [],
    oneTimeCosts: [],
  },
};

// Earnings records follow the Statement of Contributions' layout: before 2019 a row holds the base contribution, the
// total and base earnings; 2019 to 2023 add the first additional portions; 2024 on add the second.
const statementHeader = [
  "Year\tYour contributions\tYour pensionable earnings",
  "\tBase portion\tFirst additional portion\tSecond additional portion\tTotal\tBase portion\tFirst additional portion\tSecond additional portion",
];

export const exampleHouseholdProfile: HouseholdProfile = {
  people: {
    partnerA: {
      name: "Alex",
      born: { year: 1985, month: 3 },
      isRetired: false,
      pay: 72_000,
      cppEarningsTable: [
        ...statementHeader,
        "2007\t$1,311.75\t$1,311.75\t$30,000.00",
        "2008\t$1,375.61\t$1,375.61\t$31,290.00",
        "2009\t$1,442.43\t$1,442.43\t$32,640.00",
        "2010\t$1,511.73\t$1,511.73\t$34,040.00",
        "2011\t$1,584.00\t$1,584.00\t$35,500.00",
        "2012\t$1,659.74\t$1,659.74\t$37,030.00",
        "2013\t$1,738.44\t$1,738.44\t$38,620.00",
        "2014\t$1,820.61\t$1,820.61\t$40,280.00",
        "2015\t$1,906.25\t$1,906.25\t$42,010.00",
        "2016\t$1,995.84\t$1,995.84\t$43,820.00",
        "2017\t$2,089.40\t$2,089.40\t$45,710.00",
        "2018\t$2,186.42\t$2,186.42\t$47,670.00",
        "2019\t$2,287.89\t$69.33\t$2,357.22\t$49,720.00\t$49,720.00",
        "2020\t$2,393.82\t$145.08\t$2,538.90\t$51,860.00\t$51,860.00",
        "2021\t$2,504.21\t$252.95\t$2,757.16\t$54,090.00\t$54,090.00",
        "2022\t$2,619.05\t$396.83\t$3,015.88\t$56,410.00\t$56,410.00",
        "2023\t$2,739.33\t$553.40\t$3,292.73\t$58,840.00\t$58,840.00",
        "2024\t$2,864.57\t$578.70\t$0.00\t$3,443.27\t$61,370.00\t$61,370.00\t$0.00",
        "2025\t$2,995.25\t$605.10\t$0.00\t$3,600.35\t$64,010.00\t$64,010.00\t$0.00",
      ].join("\n"),
      yearsAbroad: 0,
      rrsp: {
        balance: 145_000,
        statedContributionRoom: 21_400,
        uncountedContributions: 0,
      },
      tfsa: {
        balance: 68_000,
        statedContributionRoom: 12_500,
        uncountedContributions: 0,
      },
      nonRegistered: { balance: 42_000, bookValue: 35_500 },
      employerShares: { purchaseYear: 2023 },
    },
    partnerB: {
      name: "Sam",
      born: { year: 1987, month: 8 },
      isRetired: false,
      pay: 64_000,
      cppEarningsTable: [
        ...statementHeader,
        "2010\t$1,113.75\t$1,113.75\t$26,000.00",
        "2011\t$1,178.10\t$1,178.10\t$27,300.00",
        "2012\t$1,245.92\t$1,245.92\t$28,670.00",
        "2013\t$1,316.70\t$1,316.70\t$30,100.00",
        "2014\t$1,390.95\t$1,390.95\t$31,600.00",
        "2015\t$1,469.16\t$1,469.16\t$33,180.00",
        "2016\t$1,551.33\t$1,551.33\t$34,840.00",
        "2017\t$1,637.46\t$1,637.46\t$36,580.00",
        "2018\t$1,728.05\t$1,728.05\t$38,410.00",
        "2019\t$1,823.09\t$55.25\t$1,878.34\t$40,330.00\t$40,330.00",
        "2020\t$1,923.08\t$116.55\t$2,039.63\t$42,350.00\t$42,350.00",
        "2021\t$2,028.02\t$204.85\t$2,232.87\t$44,470.00\t$44,470.00",
        "2022\t$2,137.91\t$323.93\t$2,461.84\t$46,690.00\t$46,690.00",
        "2023\t$2,253.74\t$455.30\t$2,709.04\t$49,030.00\t$49,030.00",
        "2024\t$2,375.01\t$479.80\t$0.00\t$2,854.81\t$51,480.00\t$51,480.00\t$0.00",
        "2025\t$2,502.23\t$505.50\t$0.00\t$3,007.73\t$54,050.00\t$54,050.00\t$0.00",
      ].join("\n"),
      yearsAbroad: 3,
      rrsp: {
        balance: 98_000,
        statedContributionRoom: 34_800,
        uncountedContributions: 0,
      },
      tfsa: {
        balance: 61_000,
        statedContributionRoom: 23_000,
        uncountedContributions: 0,
      },
      nonRegistered: { balance: 6_000, bookValue: 6_000 },
      employerShares: null,
    },
  },
  spendingWhileWorking: 56_000,
  mortgage: {
    balance: 385_000,
    rate: 0.0419,
    regularPayment: 2_100,
    paymentsPerYear: 12,
    termEnd: { year: 2028, month: 6 },
    amountFirstBorrowed: 480_000,
  },
  balanceDate: { year: 2026, month: 9 },
};
