import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  ageReachedIn,
  deathsOf,
  defaultAssumptions,
  minimumPrepayment,
  partners,
  realReturn,
  scenarioField,
  type HouseholdProfile,
  type ScenarioField,
  type ScenarioFieldPath,
} from "@/engine";
import type { SavedScenario } from "@/storedPlan";
import { dollarFormat, dollars } from "@/ui/dollarFormat";
import { SliderField } from "@/ui/SliderField";

interface LeversPanelProps {
  householdProfile: HouseholdProfile;
  scenario: SavedScenario;
  /** Called with the whole changed scenario, for each change the planner takes. */
  onScenarioChange: (scenario: SavedScenario) => void;
}

/** The levers and assumptions of the scenario on screen. */
export function LeversPanel(props: LeversPanelProps) {
  return (
    <Stack spacing={3} sx={{ p: 2 }}>
      <ScenarioSliderField
        {...props}
        path="levers.retirementSpending"
        label="Retirement spending"
        helperTextOf={() => "Per year, in today's dollars"}
        format={dollarFormat}
        step={1_000}
      />
      {/* TODO(https://github.com/gartholomew/retirement-planning/issues/83): shortcut: no "One-time events" group,
          since no one-time event has a field yet; add it after the people's groups, folding and open at first. */}
      {partners.map((partner) => {
        const { name, born, retired } = props.householdProfile.people[partner];
        return (
          <FoldingGroup key={partner} title={name}>
            {retired ? (
              <Typography>
                Retired from career job: no retirement date to choose
              </Typography>
            ) : (
              <ScenarioSliderField
                {...props}
                path={`levers.people.${partner}.plannedRetirementYear`}
                label="Retirement date"
                helperTextOf={({ value }) =>
                  `Turns ${String(ageReachedIn(born, value))} that year`
                }
                format={calendarYearFormat}
                step={1}
                narrow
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
  const { householdProfile, scenario, onScenarioChange } = props;
  const { investmentReturn, inflation } = scenario.assumptions;
  // The slider field for an assumption with a default, which is a rate or a share.
  const assumptionSliderField = (
    assumption: keyof typeof defaultAssumptions,
    label: string,
    note?: string,
  ) => (
    <ScenarioSliderField
      {...props}
      path={`assumptions.${assumption}`}
      label={label}
      helperTextOf={(field) => (
        <>
          {note && (
            <>
              {note}
              <br />
            </>
          )}
          <AssumptionDefault
            assumption={assumption}
            label={label}
            value={field.value}
            onReset={(defaultValue) => {
              onScenarioChange(field.scenarioWith(defaultValue));
            }}
          />
        </>
      )}
      format={percentFormat}
      step={stepByAssumption[assumption]}
    />
  );
  return (
    <FoldingGroup title="Assumptions">
      {assumptionSliderField(
        "investmentReturn",
        "Investment return",
        `Real return: ${percent.format(realReturn(investmentReturn, inflation))}`,
      )}
      {assumptionSliderField("inflation", "Inflation")}
      {assumptionSliderField("wageGrowth", "Wage growth")}
      {assumptionSliderField(
        "survivorSpending",
        "Survivor spending",
        "Of the couple's retirement spending",
      )}
      {assumptionSliderField(
        "nonRegisteredInterestShare",
        "Non-registered growth taxed as interest",
        "About 33% for an all-stock account",
      )}
      {partners.map((partner) => (
        <ScenarioSliderField
          key={partner}
          {...props}
          path={`assumptions.deathAges.${partner}`}
          label={`${householdProfile.people[partner].name}'s death age`}
          // TODO(https://github.com/gartholomew/retirement-planning/issues/77): shortcut: a death age shows no
          // default; show it with its source and a reset, as the other assumptions do.
          helperTextOf={() =>
            `Dies in ${String(deathsOf(householdProfile, scenario).yearByPerson[partner])}`
          }
          format={ageFormat}
          step={1}
          narrow
        />
      ))}
      {assumptionSliderField(
        "mortgageRenewalRate",
        "Renewal rate",
        "For every term after the current one",
      )}
      {assumptionSliderField(
        "mortgagePrepaymentPrivilege",
        "Prepayment privilege",
        `Of the amount first borrowed, each year. Each prepayment is at least ${dollars.format(minimumPrepayment)}.`,
      )}
    </FoldingGroup>
  );
}

/**
 * An assumption's default, with a button that shows its source in a box under it and, while the field holds another
 * value, one that puts the default back.
 */
function AssumptionDefault({
  assumption,
  label,
  value,
  onReset,
}: {
  assumption: keyof typeof defaultAssumptions;
  /** The label of the assumption's field. */
  label: string;
  /** The field's value. */
  value: number;
  /** Called with the default, as the reset button is pressed. */
  onReset: (defaultValue: number) => void;
}) {
  const { value: defaultValue, source } = defaultAssumptions[assumption];
  const sourceButtonRef = useRef<HTMLButtonElement>(null);
  // The element the source box hangs from while it's open, and null while it's closed.
  const [sourceBoxAnchor, setSourceBoxAnchor] = useState<HTMLElement | null>(
    null,
  );
  // The button's and the box's name, for a screen reader.
  const sourceAccessibleName = `Source of the ${label.toLowerCase()} default`;
  const defaultText = percent.format(defaultValue);
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center" }}>
      Default: {defaultText}
      <Tooltip title="Source">
        <IconButton
          ref={sourceButtonRef}
          size="small"
          aria-label={sourceAccessibleName}
          aria-haspopup="dialog"
          onClick={(event) => {
            setSourceBoxAnchor(event.currentTarget);
          }}
          sx={helperTextIconButtonStyle}
        >
          <InfoOutlinedIcon sx={helperTextIconStyle} />
        </IconButton>
      </Tooltip>
      {value !== defaultValue && (
        <Tooltip title={`Reset to ${defaultText}`}>
          <IconButton
            size="small"
            aria-label={`Reset ${label.toLowerCase()} to ${defaultText}`}
            onClick={() => {
              // A default is inside its assumption's limits, which are the same for every household, so the planner
              // takes it.
              onReset(defaultValue);
              // The reset button goes once the default is back, so the focus moves to the button beside it.
              sourceButtonRef.current?.focus();
            }}
            sx={helperTextIconButtonStyle}
          >
            <RestartAltIcon sx={helperTextIconStyle} />
          </IconButton>
        </Tooltip>
      )}
      <Popover
        open={sourceBoxAnchor !== null}
        anchorEl={sourceBoxAnchor}
        onClose={() => {
          setSourceBoxAnchor(null);
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-label": sourceAccessibleName,
            sx: { p: 2, maxWidth: 360 },
          },
        }}
      >
        <Stack spacing={1}>
          <Typography variant="body2">{source.reasoning}</Typography>
          {source.citations.map(({ publisher, title, year, url }) => (
            <Typography key={url} variant="body2">
              {/* A new tab leaves the planner open as it is, which matters most for the example household, whose
                  edits aren't saved. */}
              <Link href={url} target="_blank" rel="noreferrer">
                {publisher}, {title}, {year}
              </Link>
            </Typography>
          ))}
        </Stack>
      </Popover>
    </Box>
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
  // MUI names the region around the group's fields by the summary's id, and the summary's aria-controls names that
  // region's id. The panel can be on the page twice, beside the results and in the bottom sheet, so both ids are built
  // from useId.
  const id = useId();
  return (
    <Accordion
      defaultExpanded
      disableGutters
      variant="outlined"
      slotProps={{
        // One level under the page's level-one title.
        heading: { component: "h2" },
      }}
    >
      <AccordionSummary
        id={`${id}-summary`}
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

/**
 * A slider field for a lever or an assumption of the scenario on screen. Shows nothing for one that doesn't apply, such
 * as a mortgage assumption without a mortgage.
 */
function ScenarioSliderField({
  householdProfile,
  scenario,
  onScenarioChange,
  path,
  helperTextOf,
  ...sliderFieldProps
}: LeversPanelProps &
  Pick<
    ComponentProps<typeof SliderField>,
    "label" | "format" | "step" | "narrow"
  > & {
    path: ScenarioFieldPath;
    /** The text shown under the field while it holds no refusal. */
    helperTextOf: (field: ScenarioField<SavedScenario>) => ReactNode;
  }) {
  const field = scenarioField(householdProfile, scenario, path);
  return (
    field && (
      <SliderField
        // Another scenario gets a new field, so a refused value typed for one never shows in another.
        key={scenario.id}
        {...sliderFieldProps}
        helperText={helperTextOf(field)}
        limits={field.limits}
        value={field.value}
        refusalReasonOf={(value) => field.refusalOf(value)?.reason}
        onChange={(value) => {
          onScenarioChange(field.scenarioWith(value));
        }}
      />
    )
  );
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
// The style of an icon button that fits in a line of help text, and of its icon.
const helperTextIconButtonStyle = { p: 0.25, ml: 0.25, color: "inherit" };
const helperTextIconStyle = { fontSize: 16 };
