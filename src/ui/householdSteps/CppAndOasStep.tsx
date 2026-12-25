import Link from "@mui/material/Link";
import {
  PersonGroups,
  type PersonFieldsProps,
} from "@/ui/householdSteps/PersonGroups";
import type { StepProps } from "@/ui/householdSteps/topics";
import { NumberField } from "@/ui/NumberField";

/** The years each person lived outside Canada, which their OAS pension depends on. */
export function CppAndOasStep(props: StepProps) {
  return <PersonGroups {...props} Fields={CppAndOasFields} />;
}

function CppAndOasFields({
  person,
  onPersonChange,
  refusalAt,
}: PersonFieldsProps) {
  const refusal = refusalAt("yearsAbroad");
  return (
    <NumberField
      label="Years lived outside Canada since turning 18"
      value={person.yearsAbroad}
      onValueChange={(yearsAbroad) => {
        onPersonChange({ yearsAbroad });
      }}
      min={0}
      error={refusal !== undefined}
      helperText={
        refusal ?? (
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
  );
}

const oasAmountUrl =
  "https://www.canada.ca/en/services/benefits/publicpensions/old-age-security/benefit-amount.html";
