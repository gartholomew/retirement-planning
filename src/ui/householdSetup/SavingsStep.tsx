import Alert from "@mui/material/Alert";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Link from "@mui/material/Link";
import { maxTotalTfsaDollarLimitsAt } from "@/engine";
import { calendarYearFormat } from "@/ui/calendarYearFormat";
import { dollars } from "@/ui/dollarFormat";
import { DollarField } from "@/ui/householdSetup/DollarField";
import { OutlinedGroup } from "@/ui/householdSetup/OutlinedGroup";
import {
  PersonGroups,
  type PersonFieldsProps,
} from "@/ui/householdSetup/PersonGroups";
import { RegisteredAccountFields } from "@/ui/householdSetup/RegisteredAccountFields";
import type { StepProps } from "@/ui/householdSetup/topicContents";
import { NumberField } from "@/ui/NumberField";

/** What each person's accounts hold, their RRSP and TFSA contribution room left, and any employer shares. */
export function SavingsStep(props: StepProps) {
  return <PersonGroups {...props} Fields={SavingsFields} />;
}

function SavingsFields(props: PersonFieldsProps) {
  return (
    <>
      <RrspFields {...props} />
      <TfsaFields {...props} />
      <NonRegisteredFields {...props} />
      <EmployerSharesFields {...props} />
    </>
  );
}

function RrspFields(props: PersonFieldsProps) {
  return (
    <RegisteredAccountFields
      {...props}
      accountKind="rrsp"
      name="RRSP or RRIF"
      balanceHelp="Count a spousal RRSP under the person who owns it."
      wording={{
        statedContributionRoomLabel: "RRSP contribution room",
        statedContributionRoomHelp: (
          <>
            In <CraAccountLink />. Use the contribution room, not the deduction
            limit.
          </>
        ),
        uncountedContributionsLabel: "Contributed since",
        uncountedContributionsHelp:
          "RRSP contributions that weren't on the latest assessed tax return.",
      }}
    />
  );
}

function TfsaFields(props: PersonFieldsProps) {
  const {
    person: { born, tfsa },
    balanceDate,
  } = props;
  return (
    <RegisteredAccountFields
      {...props}
      accountKind="tfsa"
      name="TFSA"
      wording={{
        statedContributionRoomLabel: "TFSA contribution room",
        statedContributionRoomHelp: (
          <>
            On January 1, {balanceDate.year}, in <CraAccountLink />.
          </>
        ),
        uncountedContributionsLabel: "Contributed since",
        uncountedContributionsHelp:
          "This year's TFSA contributions, and any from last year that the CRA hasn't counted yet.",
      }}
    >
      {born && (
        <TfsaContributionRoomWarning
          birthYear={born.year}
          statedContributionRoom={tfsa.statedContributionRoom ?? 0}
          maxTotalTfsaDollarLimits={maxTotalTfsaDollarLimitsAt(
            balanceDate,
            born,
          )}
        />
      )}
    </RegisteredAccountFields>
  );
}

function TfsaContributionRoomWarning({
  birthYear,
  statedContributionRoom,
  maxTotalTfsaDollarLimits,
}: {
  birthYear: number;
  statedContributionRoom: number;
  maxTotalTfsaDollarLimits: number;
}) {
  if (statedContributionRoom <= maxTotalTfsaDollarLimits) return null;
  return (
    <Alert severity="warning">
      Check the TFSA contribution room. For someone born in {birthYear}, the
      TFSA dollar limits add up to at most{" "}
      {dollars.format(maxTotalTfsaDollarLimits)}. Only withdrawals in earlier
      years can raise contribution room above that.
    </Alert>
  );
}

function NonRegisteredFields({
  person: { nonRegistered },
  onPersonChange,
  refusalTextAt,
}: PersonFieldsProps) {
  return (
    <OutlinedGroup name="Non-registered" headingLevel="h3">
      <DollarField
        label="Value, including cash"
        value={nonRegistered.balance}
        onChange={(balance) => {
          onPersonChange({ nonRegistered: { ...nonRegistered, balance } });
        }}
        refusalText={refusalTextAt("nonRegistered.balance")}
        helperText="Include US holdings at their value in Canadian dollars."
      />
      <DollarField
        label="Book value"
        value={nonRegistered.bookValue}
        onChange={(bookValue) => {
          onPersonChange({ nonRegistered: { ...nonRegistered, bookValue } });
        }}
        refusalText={refusalTextAt("nonRegistered.bookValue")}
        helperText="What was paid in, as shown on the statement. If unsure, leave blank (tax is then overstated because the whole value counts as a gain)."
      />
    </OutlinedGroup>
  );
}

function EmployerSharesFields({
  person: { born, employerShares },
  balanceDate,
  onPersonChange,
  refusalTextAt,
}: PersonFieldsProps) {
  const purchaseYearRefusalText = refusalTextAt("employerShares.purchaseYear");
  return (
    <>
      <FormControlLabel
        control={
          <Checkbox
            checked={employerShares !== null}
            onChange={(_event, holdsShares) => {
              onPersonChange({
                employerShares: holdsShares ? { purchaseYear: null } : null,
              });
            }}
          />
        }
        label="Holds shares in an employer"
      />
      {employerShares && (
        <NumberField
          label="Year of the most recent purchase"
          value={employerShares.purchaseYear}
          onValueChange={(purchaseYear) => {
            onPersonChange({ employerShares: { purchaseYear } });
          }}
          format={calendarYearFormat}
          // From a blank field, the up and down buttons start at the birth year, which "Ages and pay" requires first.
          min={born?.year}
          max={balanceDate.year}
          // The planner, not the field, refuses a typed year outside this range.
          allowOutOfRange
          error={purchaseYearRefusalText !== undefined}
          helperText={purchaseYearRefusalText}
        />
      )}
    </>
  );
}

function CraAccountLink() {
  return (
    <Link href={craSignInUrl} target="_blank" rel="noreferrer">
      CRA My Account
    </Link>
  );
}

const craSignInUrl =
  "https://www.canada.ca/en/revenue-agency/services/e-services/cra-login-services.html";
