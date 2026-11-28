import {
  monthsSinceYearZero,
  perPartner,
  yearMonthSchema,
  z,
  type YearMonth,
} from "@/engine";
import type { Upgrade } from "@/plan/migrations";

// Version 3 kept an update month for each balance field, as `positionUpdateMonths`. Version 4 keeps one per person,
// as `updateMonths`, and the balance date must be the latest of them.
export const upgrade: Upgrade = {
  from: 3,
  apply: (storedPlan) => {
    const v3 = v3StoredPlan.safeParse(storedPlan);
    // A plan this can't read is left for the current schema to refuse.
    return v3.success ? { ...v3.data, schemaVersion: 4 } : storedPlan;
  },
};

const v3RoomMonths = z.looseObject({
  balance: yearMonthSchema,
  roomLeft: yearMonthSchema,
});
const v3PersonMonths = z
  .looseObject({
    rrsp: v3RoomMonths,
    tfsa: v3RoomMonths,
    nonRegistered: z.looseObject({
      balance: yearMonthSchema,
      bookValue: yearMonthSchema,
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
      people: perPartner(v3PersonMonths),
      mortgageBalance: z.unknown(),
    }),
  })
  .transform(({ positionUpdateMonths, ...storedPlan }) => ({
    ...storedPlan,
    updateMonths: positionUpdateMonths,
  }));

function latest(months: YearMonth[]) {
  return months.reduce((latest, month) =>
    monthsSinceYearZero(month) > monthsSinceYearZero(latest) ? month : latest,
  );
}
