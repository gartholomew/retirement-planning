import type { ProjectionYear } from "@/engine";

/** Says which months a short opening year covers, since its amounts are lower than a whole year's. */
export function openingYearNote(
  openingYear: Pick<ProjectionYear, "year" | "months"> | undefined,
) {
  if (!openingYear || openingYear.months === 12) return undefined;
  const { months } = openingYear;
  const year = String(openingYear.year);
  if (months === 1) return `${year} covers December only.`;
  const firstMonth = monthName.format(new Date(openingYear.year, 12 - months));
  return `${year} covers ${firstMonth} to December.`;
}

const monthName = new Intl.DateTimeFormat("en-CA", { month: "long" });
