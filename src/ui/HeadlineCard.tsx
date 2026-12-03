import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import {
  deathsOf,
  type HouseholdProfile,
  type Projection,
  type Scenario,
} from "@/engine";
import { dollarFormat } from "@/ui/dollarFormat";

/** Whether a scenario's money lasts, from its projection. */
export function HeadlineCard({
  householdProfile,
  scenario,
  projection: { yearMoneyRunsOut, lowestPoint, whatsLeft },
}: {
  householdProfile: HouseholdProfile;
  scenario: Scenario;
  projection: Projection;
}) {
  // "Lasts to" shows the year of the last death, the projection's last year.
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
        {/* TODO(https://github.com/gartholomew/retirement-planning/issues/84): shortcut: every scenario shows as a
            plain projection; show a solved scenario's headline in place of "Yup." or "Nope.", without "Lowest" and
            "Left at end". */}
        <Typography variant="h3" component="p" gutterBottom>
          {yearMoneyRunsOut === null ? "Yup." : "Nope."}
        </Typography>
        <Typography>
          {yearMoneyRunsOut === null ? (
            <>
              Lasts to <b>{lastDeathYear}</b>
            </>
          ) : (
            <>
              Runs out: <b>{yearMoneyRunsOut}</b>
            </>
          )}
        </Typography>
        {lowestPoint && (
          <Typography>
            Lowest: <b>{dollars.format(lowestPoint.amount)}</b> in{" "}
            <b>{lowestPoint.year}</b>
          </Typography>
        )}
        <Typography>
          Left at end: <b>{dollars.format(whatsLeft.amount)}</b> (
          <b>{dollars.format(whatsLeft.rrsp)}</b> untaxed RRSP/RRIF), before
          estate costs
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
