import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import {
  householdDraftCheck,
  type HouseholdProfile,
  type YearMonth,
} from "@/engine";
import { ColorSchemeMenu } from "@/ui/ColorSchemeMenu";
import { blankDraft, refusalsOf } from "@/ui/householdSteps/householdDraft";
import { ReviewStep } from "@/ui/householdSteps/ReviewStep";
import { fieldsOf, topics } from "@/ui/householdSteps/topics";

/**
 * Setting up the household: one topic per step, both people side by side, then "Review". "Next" checks the step and
 * won't continue until it passes.
 */
export function HouseholdSteps({
  onFinish,
}: {
  onFinish: (householdProfile: HouseholdProfile) => void;
}) {
  const [balanceDate, setBalanceDate] = useState(clockMonth);
  const [draft, setDraft] = useState(blankDraft);
  const [currentStep, setCurrentStep] = useState(0);
  const [missingMarked, setMissingMarked] = useState(false);
  const refusals = refusalsOf(draft, balanceDate);
  const topic = topics[currentStep];
  const titles = [...topics.map(({ title }) => title), "Review"];

  const goTo = (step: number) => {
    setMissingMarked(false);
    setCurrentStep(step);
  };
  const next = () => {
    if (topic) {
      const blocked = fieldsOf(topic).some(({ path }) => refusals.has(path));
      if (blocked) setMissingMarked(true);
      else goTo(currentStep + 1);
      return;
    }
    // Setup marks every balance as updated in the month it finishes. If the setup finish month refuses something,
    // such as someone working who turns 70 in a new year, "Review" lists it.
    const setupFinishMonth = clockMonth();
    setBalanceDate(setupFinishMonth);
    const { householdProfile } = householdDraftCheck(draft, setupFinishMonth);
    if (householdProfile) onFinish(householdProfile);
  };

  return (
    <>
      <Stack
        component="header"
        direction="row"
        sx={{ justifyContent: "flex-end", p: 1 }}
      >
        <ColorSchemeMenu />
      </Stack>
      <Container component="main" maxWidth="lg" sx={{ pb: 4 }}>
        <Typography variant="h4" component="h1">
          Set up the household
        </Typography>
        {/* Below MUI's md breakpoint, 900px, the stepper gives way to a line and the columns stack. */}
        <Stepper
          activeStep={currentStep}
          sx={{ display: { xs: "none", md: "flex" }, my: 3 }}
        >
          {titles.map((title) => (
            <Step key={title}>
              <StepLabel>{title}</StepLabel>
            </Step>
          ))}
        </Stepper>
        <Typography sx={{ display: { md: "none" }, my: 2 }}>
          Step {currentStep + 1} of {titles.length}: {titles[currentStep]}
        </Typography>
        {/* A form, so Enter in a one-line field does what "Next" does. noValidate leaves refusals to the planner. */}
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            next();
          }}
        >
          {topic ? (
            <topic.Form
              draft={draft}
              balanceDate={balanceDate}
              onDraftChange={setDraft}
              refusalAt={(path) => {
                const refusal = refusals.get(path);
                return refusal && (!refusal.isMissing || missingMarked)
                  ? refusal.text
                  : undefined;
              }}
            />
          ) : (
            <ReviewStep
              draft={draft}
              balanceDate={balanceDate}
              refusals={refusals}
              onChangeStep={goTo}
            />
          )}
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: "flex-end", mt: 3 }}
          >
            {currentStep > 0 && (
              <Button
                onClick={() => {
                  goTo(currentStep - 1);
                }}
              >
                Back
              </Button>
            )}
            {topic?.isSkippable?.(draft) && (
              <Button type="submit">Skip for now</Button>
            )}
            <Button type="submit" variant="contained">
              {topic ? "Next" : "Open the workspace"}
            </Button>
          </Stack>
        </form>
      </Container>
    </>
  );
}

function clockMonth(): YearMonth {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}
