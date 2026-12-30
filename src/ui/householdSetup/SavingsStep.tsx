import Alert from "@mui/material/Alert";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { maxTotalTfsaDollarLimitsAt } from "@/engine";
import { calendarYearFormat } from "@/ui/calendarYearFormat";
import { dollars } from "@/ui/dollarFormat";
import {
  rrspContributionRoomWording,
  tfsaContributionRoomWording,
} from "@/ui/householdSetup/contributionRoomWording";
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
  return (
    <Stack spacing={2}>
      <Typography>
        For contribution room,{" "}
        <Link href={craSignInUrl} target="_blank" rel="noreferrer">
          sign in to CRA My Account
        </Link>
        , then open{" "}
        <Link href={craSavingsPlansUrl} target="_blank" rel="noreferrer">
          Savings and pension plans
        </Link>
        .
      </Typography>
      <PersonGroups {...props} Fields={SavingsFields} />
    </Stack>
  );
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
      wording={rrspContributionRoomWording(props.balanceDate, props.person)}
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
      wording={tfsaContributionRoomWording(balanceDate)}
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
            onChange={(_event, hasShares) => {
              onPersonChange({
                employerShares: hasShares ? { purchaseYear: null } : null,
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

const craSignInUrl =
  "https://www.canada.ca/en/revenue-agency/services/e-services/cra-login-services.html";
/** Shows the contribution rooms once signed in. Signed out, it stays on "Loading". */
const craSavingsPlansUrl =
  "https://apps1.ams-sga.cra-arc.gc.ca/gol-ged/mima/ngbeta/#/ind/savings/savings-plan-summary";
