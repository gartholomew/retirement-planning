import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useRef, useState, type ReactNode } from "react";
import { dollars } from "@/ui/dollarFormat";
import { DollarField } from "@/ui/householdSetup/DollarField";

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
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  refusal: string | undefined;
  helperText: ReactNode;
  /** Help text saying which contribution room the CRA stated, and where. */
  whereStated: string;
}) {
  const [isWorkingOut, setIsWorkingOut] = useState(false);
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
        aria-expanded={isWorkingOut}
        endIcon={isWorkingOut ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        onClick={() => {
          setIsWorkingOut(!isWorkingOut);
        }}
        sx={{ alignSelf: "flex-start" }}
      >
        Work it out
      </Button>
      {isWorkingOut && (
        <ContributionRoomCalculator
          whereStated={whereStated}
          onUse={(contributionRoomLeft) => {
            onChange(contributionRoomLeft);
            setIsWorkingOut(false);
            // The calculator is about to go away, and the focus would go with it. The field reads out its new amount.
            fieldRef.current?.focus();
          }}
        />
      )}
    </>
  );
}

function ContributionRoomCalculator({
  whereStated,
  onUse,
}: {
  whereStated: string;
  onUse: (contributionRoomLeft: number) => void;
}) {
  const [statedContributionRoom, setStatedContributionRoom] = useState<
    number | null
  >(null);
  const [contributedSince, setContributedSince] = useState<number | null>(null);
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
        onChange={setStatedContributionRoom}
        helperText={whereStated}
      />
      <DollarField
        label="Contributed since"
        value={contributedSince}
        onChange={setContributedSince}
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
