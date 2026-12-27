import Alert from "@mui/material/Alert";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Link from "@mui/material/Link";
import { totalTfsaDollarLimitsAt } from "@/engine";
import { calendarYearFormat } from "@/ui/calendarYearFormat";
import { dollars } from "@/ui/dollarFormat";
import { ContributionRoomField } from "@/ui/householdSetup/ContributionRoomField";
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
  refusalAt,
  workItOutAmountsAt,
  onWorkItOutAmountsChange,
}: PersonFieldsProps) {
  return (
    <OutlinedGroup name="RRSP or RRIF" headingLevel="h3">
      <DollarField
        label="Balance"
        value={rrsp.balance}
        onChange={(balance) => {
          onPersonChange({ rrsp: { ...rrsp, balance } });
        }}
        refusal={refusalAt("rrsp.balance")}
        helperText="Count a spousal RRSP under the person who owns it."
      />
      <ContributionRoomField
        value={rrsp.contributionRoomLeft}
        onChange={(contributionRoomLeft) => {
          onPersonChange({ rrsp: { ...rrsp, contributionRoomLeft } });
        }}
        refusal={refusalAt("rrsp.contributionRoomLeft")}
        workItOutAmounts={workItOutAmountsAt("rrsp.contributionRoomLeft")}
        onWorkItOutAmountsChange={(amounts) => {
          onWorkItOutAmountsChange("rrsp.contributionRoomLeft", amounts);
        }}
        helperText={
          <>
            The available RRSP contribution room on the {balanceDate.year - 1}{" "}
            notice of assessment in <CraAccountLink />, less anything
            contributed since.
          </>
        }
        whereStated={`The available RRSP contribution room on the ${String(balanceDate.year - 1)} notice of assessment`}
      />
    </OutlinedGroup>
  );
}

function TfsaFields({
  person: { born, tfsa },
  balanceDate,
  onPersonChange,
  refusalAt,
  workItOutAmountsAt,
  onWorkItOutAmountsChange,
}: PersonFieldsProps) {
  return (
    <OutlinedGroup name="TFSA" headingLevel="h3">
      <DollarField
        label="Balance"
        value={tfsa.balance}
        onChange={(balance) => {
          onPersonChange({ tfsa: { ...tfsa, balance } });
        }}
        refusal={refusalAt("tfsa.balance")}
      />
      <ContributionRoomField
        value={tfsa.contributionRoomLeft}
        onChange={(contributionRoomLeft) => {
          onPersonChange({ tfsa: { ...tfsa, contributionRoomLeft } });
        }}
        refusal={refusalAt("tfsa.contributionRoomLeft")}
        workItOutAmounts={workItOutAmountsAt("tfsa.contributionRoomLeft")}
        onWorkItOutAmountsChange={(amounts) => {
          onWorkItOutAmountsChange("tfsa.contributionRoomLeft", amounts);
        }}
        helperText={
          <>
            The TFSA contribution room on January 1, {balanceDate.year} in{" "}
            <CraAccountLink />, less anything contributed since.
          </>
        }
        whereStated={`The TFSA contribution room on January 1, ${String(balanceDate.year)} in CRA My Account`}
      />
      {born && (
        <TfsaContributionRoomWarning
          contributionRoomLeft={tfsa.contributionRoomLeft ?? 0}
          totalTfsaDollarLimits={totalTfsaDollarLimitsAt(balanceDate, born)}
        />
      )}
    </OutlinedGroup>
  );
}

function TfsaContributionRoomWarning({
  contributionRoomLeft,
  totalTfsaDollarLimits,
}: {
  contributionRoomLeft: number;
  totalTfsaDollarLimits: number;
}) {
  if (contributionRoomLeft <= totalTfsaDollarLimits) return null;
  return (
    <Alert severity="warning">
      Check the contribution room left. At this age, the yearly TFSA dollar
      limits add up to at most {dollars.format(totalTfsaDollarLimits)}. Only
      withdrawals in earlier years can bring contribution room above that.
    </Alert>
  );
}

function NonRegisteredFields({
  person: { nonRegistered },
  onPersonChange,
  refusalAt,
}: PersonFieldsProps) {
  return (
    <OutlinedGroup name="Non-registered" headingLevel="h3">
      <DollarField
        label="Value, including cash"
        value={nonRegistered.balance}
        onChange={(balance) => {
          onPersonChange({ nonRegistered: { ...nonRegistered, balance } });
        }}
        refusal={refusalAt("nonRegistered.balance")}
        helperText="Include US holdings at their value in Canadian dollars."
      />
      <DollarField
        label="Book value"
        value={nonRegistered.bookValue}
        onChange={(bookValue) => {
          onPersonChange({ nonRegistered: { ...nonRegistered, bookValue } });
        }}
        refusal={refusalAt("nonRegistered.bookValue")}
        helperText="What was paid in, as shown on the statement. If unsure, leave it blank. Tax is then overstated, because the whole value counts as a gain."
      />
    </OutlinedGroup>
  );
}

function EmployerSharesFields({
  person: { born, employerShares },
  balanceDate,
  onPersonChange,
  refusalAt,
}: PersonFieldsProps) {
  const purchaseYearRefusal = refusalAt("employerShares.purchaseYear");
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
          error={purchaseYearRefusal !== undefined}
          helperText={
            purchaseYearRefusal ??
            "Used to check whether a sale qualifies for the lifetime capital gains exemption."
          }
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
