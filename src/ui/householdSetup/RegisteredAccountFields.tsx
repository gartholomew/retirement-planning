import Typography from "@mui/material/Typography";
import type { ReactNode } from "react";
import { contributionRoomLeftIn, type RegisteredAccountDraft } from "@/engine";
import { dollars } from "@/ui/dollarFormat";
import { DollarField } from "@/ui/householdSetup/DollarField";
import { OutlinedGroup } from "@/ui/householdSetup/OutlinedGroup";
import type { PersonFieldsProps } from "@/ui/householdSetup/PersonGroups";

/** A person's RRSP or TFSA: its balance, the two amounts its contribution room left comes from, and that result. */
export function RegisteredAccountFields({
  accountKind,
  name,
  balanceHelp,
  wording,
  children,
  person,
  onPersonChange,
  refusalTextAt,
}: Pick<PersonFieldsProps, "person" | "onPersonChange" | "refusalTextAt"> & {
  accountKind: "rrsp" | "tfsa";
  /** The heading over the fields. */
  name: string;
  balanceHelp?: string;
  wording: ContributionRoomWording;
  /** Shown under the contribution room left, such as a warning about a field. */
  children?: ReactNode;
}) {
  const account = person[accountKind];
  const changeAccount = (facts: Partial<RegisteredAccountDraft>) => {
    onPersonChange({ [accountKind]: { ...account, ...facts } });
  };
  return (
    <OutlinedGroup name={name} headingLevel="h3">
      <DollarField
        label="Balance"
        value={account.balance}
        onChange={(balance) => {
          changeAccount({ balance });
        }}
        refusalText={refusalTextAt(`${accountKind}.balance`)}
        helperText={balanceHelp}
      />
      <DollarField
        label={wording.statedContributionRoomLabel}
        value={account.statedContributionRoom}
        onChange={(statedContributionRoom) => {
          changeAccount({ statedContributionRoom });
        }}
        refusalText={refusalTextAt(`${accountKind}.statedContributionRoom`)}
        helperText={wording.statedContributionRoomHelp}
      />
      <DollarField
        label={wording.uncountedContributionsLabel}
        value={account.uncountedContributions}
        onChange={(uncountedContributions) => {
          changeAccount({ uncountedContributions });
        }}
        refusalText={refusalTextAt(`${accountKind}.uncountedContributions`)}
        helperText={wording.uncountedContributionsHelp}
      />
      <Typography>
        Contribution room left:{" "}
        {dollars.format(contributionRoomLeftIn(account))}
      </Typography>
      {children}
    </OutlinedGroup>
  );
}

/** How an account's fields ask for its contribution room and the contributions the CRA hasn't subtracted from it yet. */
interface ContributionRoomWording {
  statedContributionRoomLabel: string;
  statedContributionRoomHelp: ReactNode;
  uncountedContributionsLabel: string;
  uncountedContributionsHelp: ReactNode;
}
