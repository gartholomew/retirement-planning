import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useRef, type ReactNode } from "react";
import { dollars } from "@/ui/dollarFormat";
import { DollarField } from "@/ui/householdSetup/DollarField";
import type { WorkItOutAmounts } from "@/ui/householdSetup/workItOutAmounts";

/**
 * An account's contribution room left. "Work it out" opens two fields to work it out from: the contribution room the CRA
 * stated on a past day, and what was contributed since.
 */
export function ContributionRoomField({
  value,
  onChange,
  refusal,
  helperText,
  whereStated,
  workItOutAmounts,
  onWorkItOutAmountsChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  refusal: string | undefined;
  helperText: ReactNode;
  /** Help text saying which contribution room the CRA stated, and where. */
  whereStated: string;
  /** The amounts typed in "Work it out", or undefined while it's closed. */
  workItOutAmounts: WorkItOutAmounts | undefined;
  onWorkItOutAmountsChange: (amounts: WorkItOutAmounts | undefined) => void;
}) {
  const fieldRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <DollarField
        label="Contribution room left"
        value={value}
        onChange={onChange}
        refusal={refusal}
        helperText={helperText}
        inputRef={fieldRef}
      />
      <Button
        aria-expanded={workItOutAmounts !== undefined}
        endIcon={workItOutAmounts ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        onClick={() => {
          onWorkItOutAmountsChange(
            workItOutAmounts
              ? undefined
              : { statedContributionRoom: null, contributedSince: null },
          );
        }}
        sx={{ alignSelf: "flex-start" }}
      >
        Work it out
      </Button>
      {workItOutAmounts && (
        <ContributionRoomCalculator
          amounts={workItOutAmounts}
          onAmountsChange={onWorkItOutAmountsChange}
          whereStated={whereStated}
          onUse={(contributionRoomLeft) => {
            onChange(contributionRoomLeft);
            onWorkItOutAmountsChange(undefined);
            // The calculator is about to go away, and the focus would go with it. The field reads out its new amount.
            fieldRef.current?.focus();
          }}
        />
      )}
    </>
  );
}

function ContributionRoomCalculator({
  amounts,
  onAmountsChange,
  whereStated,
  onUse,
}: {
  amounts: WorkItOutAmounts;
  onAmountsChange: (amounts: WorkItOutAmounts) => void;
  whereStated: string;
  onUse: (contributionRoomLeft: number) => void;
}) {
  const { statedContributionRoom, contributedSince } = amounts;
  const contributionRoomLeft =
    statedContributionRoom === null
      ? null
      : statedContributionRoom - (contributedSince ?? 0);
  const isUsable = contributionRoomLeft !== null && contributionRoomLeft >= 0;
  const applyContributionRoomLeft = () => {
    if (isUsable) onUse(contributionRoomLeft);
  };
  return (
    <Stack
      spacing={2}
      onKeyDown={(event) => {
        // Enter in either field would otherwise press the step's "Next" without using the amounts.
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
          event.preventDefault();
          applyContributionRoomLeft();
        }
      }}
    >
      <DollarField
        label="Contribution room stated"
        value={statedContributionRoom}
        onChange={(changedContributionRoom) => {
          onAmountsChange({
            ...amounts,
            statedContributionRoom: changedContributionRoom,
          });
        }}
        helperText={whereStated}
      />
      <DollarField
        label="Contributed since"
        value={contributedSince}
        onChange={(changedContributions) => {
          onAmountsChange({
            ...amounts,
            contributedSince: changedContributions,
          });
        }}
        refusal={
          contributionRoomLeft !== null && contributionRoomLeft < 0
            ? "More than the contribution room stated"
            : undefined
        }
      />
      <Button
        variant="outlined"
        disabled={!isUsable}
        onClick={applyContributionRoomLeft}
        sx={{ alignSelf: "flex-start" }}
      >
        {isUsable ? `Use ${dollars.format(contributionRoomLeft)}` : "Use"}
      </Button>
    </Stack>
  );
}
