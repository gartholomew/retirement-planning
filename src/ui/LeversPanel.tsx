import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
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
    // TODO(https://github.com/gartholomew/retirement-planning/issues/61): shortcut: shows the scenario schema's
    // refusals, such as a blank field's, in Zod's words; word them in the planner's voice.
    refusalOf: (value: number) =>
      scenarioRefusals(householdProfile, scenarioWith(value))[0]?.message,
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
      {/* TODO(https://github.com/gartholomew/retirement-planning/issues/61): shortcut: each person's name starts the
          labels of their levers and their retired line; put each person's levers in their own folding group, with
          "Retirement date" and "Retired from career job: no retirement date to choose" left without the name. */}
      {partners.map((partner) => {
        const { name, born } = householdProfile.people[partner];
        const personLevers = levers.people[partner];
        const retirementYearLimits =
          leverLimits.people[partner].plannedRetirementYear;
        // Someone already retired has no retirement date, and no limits on it.
        if (
          personLevers.plannedRetirementYear === null ||
          retirementYearLimits === null
        )
          return (
            <Typography key={partner}>
              {name}: retired from career job, no retirement date to choose
            </Typography>
          );
        return (
          <Lever
            key={partner}
            label={`${name}'s retirement date`}
            helperText={`Turns ${String(personLevers.plannedRetirementYear - born.year)} that year`}
            format={calendarYearFormat}
            step={1}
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
        );
      })}
    </Stack>
  );
}

// A calendar year, such as 2050, without the thousands comma.
const calendarYearFormat: Intl.NumberFormatOptions = { useGrouping: false };
