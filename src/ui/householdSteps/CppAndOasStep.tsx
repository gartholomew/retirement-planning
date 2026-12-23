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
        refusal ?? "OAS pays in full after 40 years in Canada from 18"
      }
    />
  );
}
