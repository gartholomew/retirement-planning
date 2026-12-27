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
  type FieldPath,
  type HouseholdDraft,
  type HouseholdProfile,
  type YearMonth,
} from "@/engine";
import { GitHubAndColorSchemeButtons } from "@/ui/GitHubAndColorSchemeButtons";
import { blankDraft } from "@/ui/householdSetup/householdDraft";
import { ReviewStep } from "@/ui/householdSetup/ReviewStep";
import {
  householdWizard,
  householdSetupTopics,
  type HouseholdWizardProgress,
} from "@/ui/householdSetup/householdWizard";
import { topicContents } from "@/ui/householdSetup/topicContents";
import {
  amountsNotUsedRefusals,
  type WorkItOutAmounts,
  type WorkItOutAmountsByPath,
} from "@/ui/householdSetup/workItOutAmounts";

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
  const [workItOutAmountsByPath, setWorkItOutAmountsByPath] =
    useState<WorkItOutAmountsByPath>(() => new Map());
  const [progress, setProgress] = useState<HouseholdWizardProgress>({
    currentStep: 0,
    wasNextBlocked: false,
  });
  const { refusals } = householdDraftCheck(draft, balanceDate);
  const wizard = householdWizard(progress, householdSetupTopics, [
    // The wizard shows a field's last refusal, so a refusal of the field's own value replaces one of these.
    ...amountsNotUsedRefusals(workItOutAmountsByPath),
    ...refusals,
  ]);
  const { currentStep } = progress;
  const topicContent =
    wizard.currentTopic && topicContents[wizard.currentTopic];
  const titles = [...householdSetupTopics, "Review"];

  const changeWorkItOutAmounts = (
    path: FieldPath<HouseholdDraft>,
    amounts: WorkItOutAmounts | undefined,
  ) => {
    const changedAmountsByPath = new Map(workItOutAmountsByPath);
    if (amounts) changedAmountsByPath.set(path, amounts);
    else changedAmountsByPath.delete(path);
    setWorkItOutAmountsByPath(changedAmountsByPath);
  };
  const goTo = (step: number) => {
    setProgress(wizard.goTo(step));
  };
  const next = () => {
    // Setup marks every balance as updated in the month it finishes. If that month refuses something, such as someone
    // working who turns 70 in a new year, "Review" lists it.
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
          {topicContent ? (
            <topicContent.Form
              draft={draft}
              balanceDate={balanceDate}
              onDraftChange={setDraft}
              refusalAt={wizard.refusalAt}
              workItOutAmountsAt={(path) => workItOutAmountsByPath.get(path)}
              onWorkItOutAmountsChange={changeWorkItOutAmounts}
            />
          ) : (
            <ReviewStep
              topics={householdSetupTopics}
              draft={draft}
              balanceDate={balanceDate}
              refusalsIn={wizard.refusalsIn}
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
