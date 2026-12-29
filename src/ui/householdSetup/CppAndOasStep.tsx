import Link from "@mui/material/Link";
import { EarningsTableField } from "@/ui/householdSetup/EarningsTableField";
import {
  PersonGroups,
  type PersonFieldsProps,
} from "@/ui/householdSetup/PersonGroups";
import type { StepProps } from "@/ui/householdSetup/topicContents";
import { NumberField } from "@/ui/NumberField";

/** What each person's CPP and OAS pensions are worked out from. */
export function CppAndOasStep(props: StepProps) {
  return <PersonGroups {...props} Fields={CppAndOasFields} />;
}

function CppAndOasFields({
  person,
  balanceDate,
  onPersonChange,
  refusalTextAt,
}: PersonFieldsProps) {
  const yearsAbroadRefusalText = refusalTextAt("yearsAbroad");
  return (
    <>
      <EarningsTableField
        value={person.cppEarningsTable}
        onChange={(cppEarningsTable) => {
          onPersonChange({ cppEarningsTable });
        }}
        born={person.born}
        balanceDate={balanceDate}
        refusalText={refusalTextAt("cppEarningsTable")}
      />
      <NumberField
        label="Years lived outside Canada since turning 18"
        value={person.yearsAbroad}
        onValueChange={(yearsAbroad) => {
          onPersonChange({ yearsAbroad });
        }}
        min={0}
        error={yearsAbroadRefusalText !== undefined}
        helperText={
          yearsAbroadRefusalText ?? (
            <>
              OAS pays in full after{" "}
              <Link href={oasAmountUrl} target="_blank" rel="noreferrer">
                40 years in Canada
              </Link>{" "}
              from age 18
            </>
          )
        }
      />
    </>
  );
}

const oasAmountUrl =
  "https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/benefit-amount.html";
