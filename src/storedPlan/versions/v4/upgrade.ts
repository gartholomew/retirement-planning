import { z } from "@/engine";
import type { Upgrade } from "@/storedPlan/migrations";

// Version 3 kept the month each balance field was last updated, as `positionUpdateMonths`. Version 4 keeps one month
// for each person's balances and one for the mortgage balance, as `balancesLastUpdated`.
export const upgrade: Upgrade = {
  from: 3,
  apply: (storedPlan) => {
    const v3 = v3StoredPlan.safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    return v3.success ? { ...v3.data, schemaVersion: 4 } : storedPlan;
  },
};

const v3YearMonth = z.strictObject({
  year: z.int(),
  // 1 for January to 12 for December.
  month: z.int().min(1).max(12),
});
const v3RoomMonths = z.looseObject({
  balance: v3YearMonth,
  roomLeft: v3YearMonth,
});
const v3PersonMonths = z
  .looseObject({
    rrsp: v3RoomMonths,
    tfsa: v3RoomMonths,
    nonRegistered: z.looseObject({
      balance: v3YearMonth,
      bookValue: v3YearMonth,
    }),
  })
  .transform(({ rrsp, tfsa, nonRegistered }) =>
    latest([
      rrsp.balance,
      rrsp.roomLeft,
      tfsa.balance,
      tfsa.roomLeft,
      nonRegistered.balance,
      nonRegistered.bookValue,
    ]),
  );
const v3StoredPlan = z
  .looseObject({
    positionUpdateMonths: z.looseObject({
      people: z.strictObject({ first: v3PersonMonths, second: v3PersonMonths }),
      mortgageBalance: z.unknown(),
    }),
  })
  .transform(
    ({ positionUpdateMonths: { people, mortgageBalance }, ...storedPlan }) => ({
      ...storedPlan,
      balancesLastUpdated: { people, mortgage: mortgageBalance },
    }),
  );

function latest(months: z.infer<typeof v3YearMonth>[]) {
  return months.reduce((latest, month) =>
    monthsSinceYearZero(month) > monthsSinceYearZero(latest) ? month : latest,
  );
}

function monthsSinceYearZero({ year, month }: z.infer<typeof v3YearMonth>) {
  return year * 12 + month - 1;
}
