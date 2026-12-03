import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useId, type ReactNode } from "react";
import {
  partners,
  scenarioLimits,
  scenarioRefusals,
  type HouseholdProfile,
  type Partner,
  type PersonLevers,
} from "@/engine";
import type { SavedScenario } from "@/plan";
import { dollarFormat } from "@/ui/dollarFormat";
import { Lever } from "@/ui/Lever";

/** The levers of the scenario on screen. Each change the planner takes comes out as the whole changed scenario. */
export function LeversPanel({
  householdProfile,
  scenario,
  onScenarioChange,
}: {
  householdProfile: HouseholdProfile;
  scenario: SavedScenario;
  onScenarioChange: (scenario: SavedScenario) => void;
}) {
  const { levers } = scenario;
  const leverLimits = scenarioLimits(householdProfile, scenario).levers;
  // A lever's handlers, from how its value changes the scenario.
  const leverHandlers = (scenarioWith: (value: number) => SavedScenario) => ({
    // The saved scenario has no refusals, so any refusal of the changed one comes from the lever.
    refusalReasonOf: (value: number) =>
      scenarioRefusals(householdProfile, scenarioWith(value))[0]?.reason,
    onChange: (value: number) => {
      onScenarioChange(scenarioWith(value));
    },
  });
  // The scenario with one of a person's levers at a value.
  const scenarioWithPersonLever = (
    partner: Partner,
    lever: keyof PersonLevers,
    value: number,
  ): SavedScenario => ({
    ...scenario,
    levers: {
      ...levers,
      people: {
        ...levers.people,
        [partner]: { ...levers.people[partner], [lever]: value },
      },
    },
  });
  return (
    <Stack spacing={3} sx={{ p: 2 }}>
      <Lever
        label="Retirement spending"
        helperText="Per year, in today's dollars"
        format={dollarFormat}
        step={1_000}
        limits={leverLimits.retirementSpending}
        value={levers.retirementSpending}
        {...leverHandlers((retirementSpending) => ({
          ...scenario,
          levers: { ...levers, retirementSpending },
        }))}
      />
      {/* TODO(https://github.com/gartholomew/retirement-planning/issues/83): shortcut: no "One-time events" group,
          since no one-time event has a lever yet; add it after the people's groups, folding and open at first. */}
      {partners.map((partner) => {
        const { name, born } = householdProfile.people[partner];
        const personLevers = levers.people[partner];
        const retirementYearLimits =
          leverLimits.people[partner].plannedRetirementYear;
        return (
          <FoldingGroup key={partner} title={name}>
            {/* Someone already retired has no retirement date, and no limits on it. */}
            {personLevers.plannedRetirementYear === null ||
            retirementYearLimits === null ? (
              <Typography>
                Retired from career job: no retirement date to choose
              </Typography>
            ) : (
              <Lever
                label="Retirement date"
                helperText={`Turns ${String(personLevers.plannedRetirementYear - born.year)} that year`}
                format={calendarYearFormat}
                step={1}
                narrow
                limits={retirementYearLimits}
                value={personLevers.plannedRetirementYear}
                {...leverHandlers((plannedRetirementYear) =>
                  scenarioWithPersonLever(
                    partner,
                    "plannedRetirementYear",
                    plannedRetirementYear,
                  ),
                )}
              />
            )}
          </FoldingGroup>
        );
      })}
    </Stack>
  );
}

/** A folding group in the panel, open at first. */
function FoldingGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  // The summary names the group's levers by their id. The panel can be on the page twice, beside the results and in the
  // bottom sheet, so the id comes from useId.
  const id = useId();
  return (
    <Accordion
      defaultExpanded
      disableGutters
      variant="outlined"
      slotProps={{
        // One level under the page's level-one title.
        heading: { component: "h2" },
        // The WAI-ARIA accordion pattern makes the region role optional. With it, axe crashes the page in Firefox, as
        // e2e/fixtures.ts describes.
        region: { role: undefined },
      }}
    >
      <AccordionSummary
        aria-controls={`${id}-levers`}
        expandIcon={<ExpandMoreIcon />}
      >
        <Typography component="span">{title}</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={3}>{children}</Stack>
      </AccordionDetails>
    </Accordion>
  );
}

// A calendar year, such as 2050, without the thousands comma.
const calendarYearFormat: Intl.NumberFormatOptions = { useGrouping: false };
