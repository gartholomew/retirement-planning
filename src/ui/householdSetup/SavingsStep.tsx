import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Link from "@mui/material/Link";
import { calendarYearFormat } from "@/ui/calendarYearFormat";
import { DollarField } from "@/ui/householdSetup/DollarField";
import { OutlinedGroup } from "@/ui/householdSetup/OutlinedGroup";
import {
  PersonGroups,
  type PersonFieldsProps,
} from "@/ui/householdSetup/PersonGroups";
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

function RrspFields({
  person: { rrsp },
  balanceDate,
  onPersonChange,
  refusalTextAt,
}: PersonFieldsProps) {
  return (
    <OutlinedGroup name="RRSP or RRIF" headingLevel="h3">
      <DollarField
        label="Balance"
        value={rrsp.balance}
        onChange={(balance) => {
          onPersonChange({ rrsp: { ...rrsp, balance } });
        }}
        refusalText={refusalTextAt("rrsp.balance")}
        helperText="Count a spousal RRSP under the person who owns it."
      />
      <DollarField
        label="Contribution room left"
        value={rrsp.contributionRoomLeft}
        onChange={(contributionRoomLeft) => {
          onPersonChange({ rrsp: { ...rrsp, contributionRoomLeft } });
        }}
        refusalText={refusalTextAt("rrsp.contributionRoomLeft")}
        helperText={
          <>
            The available RRSP contribution room on the {balanceDate.year - 1}{" "}
            notice of assessment in <CraAccountLink />, less anything
            contributed since.
          </>
        }
      />
    </OutlinedGroup>
  );
}

function TfsaFields({
  person: { tfsa },
  balanceDate,
  onPersonChange,
  refusalTextAt,
}: PersonFieldsProps) {
  return (
    <OutlinedGroup name="TFSA" headingLevel="h3">
      <DollarField
        label="Balance"
        value={tfsa.balance}
        onChange={(balance) => {
          onPersonChange({ tfsa: { ...tfsa, balance } });
        }}
        refusalText={refusalTextAt("tfsa.balance")}
      />
      <DollarField
        label="Contribution room left"
        value={tfsa.contributionRoomLeft}
        onChange={(contributionRoomLeft) => {
          onPersonChange({ tfsa: { ...tfsa, contributionRoomLeft } });
        }}
        refusalText={refusalTextAt("tfsa.contributionRoomLeft")}
        helperText={
          <>
            The TFSA contribution room on January 1, {balanceDate.year} in{" "}
            <CraAccountLink />, less anything contributed since.
          </>
        }
      />
    </OutlinedGroup>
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
