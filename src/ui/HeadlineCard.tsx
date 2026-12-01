import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { deathsOf, type HouseholdProfile, type Scenario } from "@/engine";
import { dollarFormat } from "@/ui/dollarFormat";
import { useProjection } from "@/ui/useProjection";

/** Whether a scenario's money lasts, from its projection. Shows nothing until the projection arrives. */
export function HeadlineCard({
  householdProfile,
  scenario,
}: {
  householdProfile: HouseholdProfile;
  scenario: Scenario;
}) {
  const projection = useProjection(householdProfile, scenario);
  if (!projection) return null;
  const { yearMoneyRunsOut, lowestPoint, whatsLeft } = projection;
  const { lastDeathYear } = deathsOf(householdProfile, scenario);
  return (
    // The one filled card on the page.
    <Card
      variant="elevation"
      elevation={0}
      sx={{ bgcolor: "headline.main", color: "headline.contrastText" }}
    >
      <CardContent>
        <Typography variant="overline" component="h2">
          Does the money last?
        </Typography>
        <Typography variant="h3" component="p" gutterBottom>
          {yearMoneyRunsOut === null ? "Yup." : "Nope."}
        </Typography>
        <Typography>
          {yearMoneyRunsOut === null
            ? `Lasts to ${String(lastDeathYear)}`
            : `Runs out: ${String(yearMoneyRunsOut)}`}
        </Typography>
        {lowestPoint && (
          <Typography>
            Lowest: {dollars.format(lowestPoint.amount)} in {lowestPoint.year}
          </Typography>
        )}
        <Typography>
          Left at end: {dollars.format(whatsLeft.amount)} (
          {dollars.format(whatsLeft.rrsp)} untaxed RRSP/RRIF), before estate
          costs
        </Typography>
      </CardContent>
    </Card>
  );
}

// The card's money is to the nearest $100, so it claims no more precision than the projection has.
const dollars = new Intl.NumberFormat("en-CA", {
  ...dollarFormat,
  roundingIncrement: 100,
});
