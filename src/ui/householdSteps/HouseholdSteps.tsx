import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import type { HouseholdProfile, YearMonth } from "@/engine";
import { ColorSchemeMenu } from "@/ui/ColorSchemeMenu";
import { CheckStep } from "@/ui/householdSteps/CheckStep";
import { entrySteps, fieldsOf } from "@/ui/householdSteps/entrySteps";
import {
  blankDraft,
  draftRefusals,
  householdProfileOf,
} from "@/ui/householdSteps/householdDraft";

/**
 * Setting up the household: one topic a step, both people side by side, then Check. Next checks the step and won't
 * continue until it passes.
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
  const refusals = draftRefusals(draft, balanceDate);
  const entryStep = entrySteps[currentStep];
  const titles = [...entrySteps.map(({ title }) => title), "Check"];

  const goTo = (step: number) => {
    setMissingMarked(false);
    setCurrentStep(step);
  };
  const next = () => {
    if (entryStep) {
      const blocked = fieldsOf(entryStep).some(({ path }) =>
        refusals.has(path),
      );
      if (blocked) setMissingMarked(true);
      else goTo(currentStep + 1);
      return;
    }
    // Setup counts every balance as updated in the month it finishes. If that month refuses something, such as
    // someone working who turns 70 in a new year, Check lists it.
    const finishedIn = clockMonth();
    setBalanceDate(finishedIn);
    if (draftRefusals(draft, finishedIn).size === 0)
      onFinish(householdProfileOf(draft, finishedIn));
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
        {entryStep ? (
          <entryStep.Form
            draft={draft}
            onDraftChange={setDraft}
            refusalAt={(path) => {
              const refusal = refusals.get(path);
              return refusal && (!refusal.isMissing || missingMarked)
                ? refusal.message
                : undefined;
            }}
          />
        ) : (
          <CheckStep draft={draft} refusals={refusals} onChangeStep={goTo} />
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
          <Button variant="contained" onClick={next}>
            {entryStep ? "Next" : "Open the workspace"}
          </Button>
        </Stack>
      </Container>
    </>
  );
}

function clockMonth(): YearMonth {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}
