import Link from "@mui/material/Link";
import { EarningsTableField } from "@/ui/householdSteps/EarningsTableField";
import {
  PersonGroups,
  type PersonFieldsProps,
} from "@/ui/householdSteps/PersonGroups";
import type { StepProps } from "@/ui/householdSteps/topicContents";
import { NumberField } from "@/ui/NumberField";

/** What each person's CPP and OAS pensions are worked out from. */
export function CppAndOasStep(props: StepProps) {
  return <PersonGroups {...props} Fields={CppAndOasFields} />;
}

function CppAndOasFields({
  person,
  balanceDate,
  onPersonChange,
  refusalAt,
}: PersonFieldsProps) {
  const yearsAbroadRefusal = refusalAt("yearsAbroad");
  return (
    <>
      <EarningsTableField
        value={person.cppEarningsTable}
        onChange={(cppEarningsTable) => {
          onPersonChange({ cppEarningsTable });
        }}
        balanceDate={balanceDate}
        refusal={refusalAt("cppEarningsTable")}
      />
      <NumberField
        label="Years lived outside Canada since turning 18"
        value={person.yearsAbroad}
        onValueChange={(yearsAbroad) => {
          onPersonChange({ yearsAbroad });
        }}
        min={0}
        error={yearsAbroadRefusal !== undefined}
        helperText={
          yearsAbroadRefusal ?? (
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
