import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useId, type ReactNode } from "react";
import {
  deathsOf,
  defaultAssumptions,
  minimumPrepayment,
  partners,
  realReturn,
  scenarioLimits,
  scenarioRefusals,
  type HouseholdProfile,
  type Partner,
  type PersonLevers,
} from "@/engine";
import type { SavedScenario } from "@/plan";
import { dollarFormat, dollars } from "@/ui/dollarFormat";
import { SliderField } from "@/ui/SliderField";
import { SourcedField, SourcesProvider } from "@/ui/assumptionSources.prototype";

// PROTOTYPE: the labels the assumption fields show.
const prototypeLabels = {
  investmentReturn: "Investment return",
  inflation: "Inflation",
  wageGrowth: "Wage growth",
  survivorSpending: "Survivor spending",
  nonRegisteredInterestShare: "Non-registered growth taxed as interest",
  mortgageRenewalRate: "Renewal rate",
  mortgagePrepaymentPrivilege: "Prepayment privilege",
};

interface LeversPanelProps {
  householdProfile: HouseholdProfile;
  scenario: SavedScenario;
  /** Called with the whole changed scenario, for each change the planner takes. */
  onScenarioChange: (scenario: SavedScenario) => void;
}

/** The levers and assumptions of the scenario on screen. */
export function LeversPanel(props: LeversPanelProps) {
  const { householdProfile, scenario } = props;
  const { levers } = scenario;
  const leverLimits = scenarioLimits(householdProfile, scenario).levers;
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
      <SliderField
        label="Retirement spending"
        helperText="Per year, in today's dollars"
        format={dollarFormat}
        step={1_000}
        limits={leverLimits.retirementSpending}
        value={levers.retirementSpending}
        {...sliderFieldHandlers(props, (retirementSpending) => ({
          ...scenario,
          levers: { ...levers, retirementSpending },
        }))}
      />
      {/* TODO(https://github.com/gartholomew/retirement-planning/issues/83): shortcut: no "One-time events" group,
          since no one-time event has a field yet; add it after the people's groups, folding and open at first. */}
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
              <SliderField
                label="Retirement date"
                helperText={`Turns ${String(personLevers.plannedRetirementYear - born.year)} that year`}
                format={calendarYearFormat}
                step={1}
                narrow
                limits={retirementYearLimits}
                value={personLevers.plannedRetirementYear}
                {...sliderFieldHandlers(props, (plannedRetirementYear) =>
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
      <AssumptionsGroup {...props} />
    </Stack>
  );
}

/** Every assumption: each rate and share with its default and source, and each person's death age. */
function AssumptionsGroup(props: LeversPanelProps) {
  const { householdProfile, scenario } = props;
  const { assumptions } = scenario;
  const assumptionLimits = scenarioLimits(
    householdProfile,
    scenario,
  ).assumptions;
  // The field for an assumption with a default, which is a rate or a share. None without limits, such as a mortgage
  // assumption without a mortgage.
  const assumptionField = (
    assumption: keyof typeof defaultAssumptions,
    label: string,
    note?: string,
  ) => {
    const limits = assumptionLimits[assumption];
    const { value: defaultValue } = defaultAssumptions[assumption];
    return (
      limits && (
        <SourcedField
          assumption={assumption}
          label={label}
          labels={labels}
          field={(source) => (
            <SliderField
              label={label}
              helperText={
                <>
                  {note && (
                    <>
                      {note}
                      <br />
                    </>
                  )}
                  Default: {percent.format(defaultValue)}
                  {source}
                </>
              }
              format={percentFormat}
              step={stepByAssumption[assumption]}
              limits={limits}
              value={assumptions[assumption]}
              {...sliderFieldHandlers(props, (value) => ({
                ...scenario,
                assumptions: { ...assumptions, [assumption]: value },
              }))}
            />
          )}
        />
      )
    );
  };
  // PROTOTYPE: each shown default's label, for the side panel and footnotes.
  const labels = Object.fromEntries(
    Object.entries(prototypeLabels).filter(
      ([assumption]) =>
        assumptionLimits[assumption as keyof typeof defaultAssumptions],
    ),
  );
  return (
    <FoldingGroup title="Assumptions">
      <SourcesProvider labels={labels}>
      {assumptionField(
        "investmentReturn",
        "Investment return",
        `Real return: ${percent.format(realReturn(assumptions.investmentReturn, assumptions.inflation))}`,
      )}
      {assumptionField("inflation", "Inflation")}
      {assumptionField("wageGrowth", "Wage growth")}
      {assumptionField(
        "survivorSpending",
        "Survivor spending",
        "Of the couple's retirement spending",
      )}
      {assumptionField(
        "nonRegisteredInterestShare",
        "Non-registered growth taxed as interest",
        // The guidelines take a third of equity return as dividends, p.19, which the planner taxes as interest. FP Canada
        // Standards Council and Institute of Financial Planning, Projection Assumption Guidelines 2026:
        // https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026.pdf
        "About 33% for an all-stock account",
      )}
      {partners.map((partner) => (
        <SliderField
          key={partner}
          label={`${householdProfile.people[partner].name}'s death age`}
          // TODO(https://github.com/gartholomew/retirement-planning/issues/77): shortcut: a death age shows no
          // default or source; label it with its default's source.
          helperText={`Dies in ${String(deathsOf(householdProfile, scenario).yearByPerson[partner])}`}
          format={ageFormat}
          step={1}
          narrow
          limits={assumptionLimits.deathAges[partner]}
          value={assumptions.deathAges[partner]}
          {...sliderFieldHandlers(props, (deathAge) => ({
            ...scenario,
            assumptions: {
              ...assumptions,
              deathAges: { ...assumptions.deathAges, [partner]: deathAge },
            },
          }))}
        />
      ))}
      {assumptionField(
        "mortgageRenewalRate",
        "Renewal rate",
        "For every term after the current one",
      )}
      {assumptionField(
        "mortgagePrepaymentPrivilege",
        "Prepayment privilege",
        `Of the amount first borrowed, each year. Each prepayment is at least ${dollars.format(minimumPrepayment)}.`,
      )}
      </SourcesProvider>
    </FoldingGroup>
  );
}

/** A default assumption's source label, with the guidelines it names, such as "PAG 2026", linked to their page. */
function SourceLabel({ label }: { label: string }) {
  // Splitting on a captured pattern keeps what it matched: "Worked out from PAG 2026" gives "Worked out from ",
  // "PAG 2026" and "".
  const [before, guidelines, after] = label.split(/(PAG \d{4})/);
  if (guidelines === undefined) return label;
  return (
    <>
      {before}
      {/* A new tab leaves the planner open as it is, which matters most for the example household, whose edits
          aren't saved. */}
      <Link href={pagUrl} target="_blank" rel="noreferrer">
        {guidelines}
      </Link>
      {after}
    </>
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
  // The summary names the group's fields by their id. The panel can be on the page twice, beside the results and in the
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
        aria-controls={`${id}-fields`}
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

/** A slider field's handlers, from how its value changes the scenario. */
function sliderFieldHandlers(
  { householdProfile, onScenarioChange }: LeversPanelProps,
  scenarioWith: (value: number) => SavedScenario,
) {
  return {
    // The saved scenario has no refusals, so any refusal of the changed one comes from the field.
    refusalReasonOf: (value: number) =>
      scenarioRefusals(householdProfile, scenarioWith(value))[0]?.reason,
    onChange: (value: number) => {
      onScenarioChange(scenarioWith(value));
    },
  };
}

// A calendar year, such as 2050, without the thousands comma.
const calendarYearFormat: Intl.NumberFormatOptions = { useGrouping: false };
// An age, such as 95.
const ageFormat: Intl.NumberFormatOptions = {};
// A rate or share, such as 4.8% for 0.048.
const percentFormat: Intl.NumberFormatOptions = {
  style: "percent",
  maximumFractionDigits: 1,
};
const percent = new Intl.NumberFormat("en-CA", percentFormat);
// A rate moves by a tenth of a point, and a share by a whole point.
const rateStep = 0.001;
const shareStep = 0.01;
const stepByAssumption: Record<keyof typeof defaultAssumptions, number> = {
  investmentReturn: rateStep,
  inflation: rateStep,
  wageGrowth: rateStep,
  mortgageRenewalRate: rateStep,
  survivorSpending: shareStep,
  nonRegisteredInterestShare: shareStep,
  mortgagePrepaymentPrivilege: shareStep,
};
// The Projection Assumption Guidelines' page, which links each year's guidelines.
const pagUrl = "https://institutpf.org/en/projection-assumption-guidelines";
