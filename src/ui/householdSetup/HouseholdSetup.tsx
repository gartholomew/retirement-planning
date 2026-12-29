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
import { GitHubAndColorSchemeButtons } from "@/ui/GitHubAndColorSchemeButtons";
import { blankDraft } from "@/ui/householdSetup/householdDraft";
import { ReviewStep } from "@/ui/householdSetup/ReviewStep";
import {
  householdWizard,
  householdSetupTopics,
  type HouseholdSetupStep,
  type HouseholdWizardProgress,
} from "@/ui/householdSetup/householdWizard";
import { topicContents } from "@/ui/householdSetup/topicContents";

/**
 * Setting up the household: one topic per step, both people side by side, then "Review". "Next" checks the step and
 * won't continue until it passes.
 */
export function HouseholdSetup({
  onFinish,
}: {
  onFinish: (householdProfile: HouseholdProfile) => void;
}) {
  const [balanceDate, setBalanceDate] = useState(clockMonth);
  const [draft, setDraft] = useState(blankDraft);
  const [progress, setProgress] = useState<HouseholdWizardProgress>({
    currentStep: "Ages and pay",
    areMissingFieldsMarked: false,
  });
  const { refusals } = householdDraftCheck(draft, balanceDate);
  const wizard = householdWizard(progress, refusals);
  const { steps, currentStepIndex, previousStep } = wizard;
  const topicContent =
    wizard.currentTopic && topicContents[wizard.currentTopic];

  const goTo = (step: HouseholdSetupStep) => {
    setProgress(wizard.goTo(step));
  };
  const next = () => {
    // Setup marks every balance as updated in the month setup finishes, so each press of "Next", "Skip for now" or "Open
    // the workspace" checks the draft against the current month. A new month can bring a new refusal, such as for someone
    // working who turns 70 in the new year, and "Review" lists that refusal.
    const currentMonth = clockMonth();
    setBalanceDate(currentMonth);
    if (wizard.currentTopic) {
      setProgress(wizard.next());
      return;
    }
    const { householdProfile } = householdDraftCheck(draft, currentMonth);
    if (householdProfile) onFinish(householdProfile);
  };

  return (
    <>
      <Stack
        component="header"
        direction="row"
        sx={{ justifyContent: "flex-end", p: 1 }}
      >
        <GitHubAndColorSchemeButtons />
      </Stack>
      <Container component="main" maxWidth="lg" sx={{ pb: 4 }}>
        <Typography variant="h4" component="h1">
          Set up the household
        </Typography>
        {/* Below MUI's md breakpoint, 900px, the stepper gives way to a line and the columns stack. */}
        <Stepper
          activeStep={currentStepIndex}
          sx={{ display: { xs: "none", md: "flex" }, my: 3 }}
        >
          {steps.map((step) => (
            <Step key={step}>
              <StepLabel>{step}</StepLabel>
            </Step>
          ))}
        </Stepper>
        <Typography sx={{ display: { md: "none" }, my: 2 }}>
          Step {currentStepIndex + 1} of {steps.length}: {progress.currentStep}
        </Typography>
        {/* A form, so Enter in a one-line field does what "Next" does. noValidate leaves refusals to the planner. */}
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            next();
          }}
        >
          {topicContent ? (
            <topicContent.Form
              draft={draft}
              balanceDate={balanceDate}
              onDraftChange={setDraft}
              refusalTextAt={wizard.refusalTextAt}
            />
          ) : (
            <ReviewStep
              topics={householdSetupTopics}
              draft={draft}
              balanceDate={balanceDate}
              refusalsIn={wizard.refusalsIn}
              onGoToTopic={goTo}
            />
          )}
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: "flex-end", mt: 3 }}
          >
            {previousStep && (
              <Button
                onClick={() => {
                  goTo(previousStep);
                }}
              >
                Back
              </Button>
            )}
            {topicContent?.isSkippable?.(draft) && (
              <Button type="submit">Skip for now</Button>
            )}
            <Button type="submit" variant="contained">
              {wizard.currentTopic ? "Next" : "Open the workspace"}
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
