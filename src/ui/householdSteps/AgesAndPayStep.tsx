import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import TextField from "@mui/material/TextField";
import { dollarFormat } from "@/ui/dollarFormat";
import {
  PersonGroups,
  type PersonFieldsProps,
} from "@/ui/householdSteps/PersonGroups";
import type { StepProps } from "@/ui/householdSteps/topicContents";
import { MonthField } from "@/ui/MonthField";
import { NumberField } from "@/ui/NumberField";

/** Each person's name, birth month, and whether and what they're paid. */
export function AgesAndPayStep(props: StepProps) {
  return <PersonGroups {...props} Fields={AgesAndPayFields} />;
}

function AgesAndPayFields({
  partner,
  person,
  onPersonChange,
  refusalAt,
}: PersonFieldsProps) {
  const retiredHelpId = `${partner}-retired-help`;
  return (
    <>
      <TextField
        label="First name or nickname"
        value={person.name}
        onChange={(event) => {
          onPersonChange({ name: event.target.value });
        }}
        error={refusalAt("name") !== undefined}
        helperText={refusalAt("name")}
      />
      <MonthField
        label="Born"
        value={person.born}
        onChange={(born) => {
          onPersonChange({ born });
        }}
        refusal={refusalAt("born")}
      />
      <FormControl error={refusalAt("retired") !== undefined}>
        <RadioGroup
          aria-label="Working or retired"
          aria-describedby={retiredHelpId}
          value={person.retired ? "retired" : "working"}
          onChange={(event) => {
            onPersonChange({ retired: event.target.value === "retired" });
          }}
        >
          <FormControlLabel
            value="working"
            control={<Radio />}
            label="Still working in their career job"
          />
          <FormControlLabel
            value="retired"
            control={<Radio />}
            label="Retired, maybe working part-time"
          />
        </RadioGroup>
        <FormHelperText id={retiredHelpId} sx={{ "&:empty": { m: 0 } }}>
          {refusalAt("retired")}
        </FormHelperText>
      </FormControl>
      <NumberField
        label={
          person.retired ? "Annual gross part-time pay" : "Annual gross pay"
        }
        value={person.pay}
        onValueChange={(pay) => {
          onPersonChange({ pay });
        }}
        format={dollarFormat}
        min={0}
        step={1_000}
        error={refusalAt("pay") !== undefined}
        helperText={
          refusalAt("pay") ??
          (person.retired
            ? "Leave blank if not working. Each scenario sets how many more years it lasts."
            : "Like you'd see on a T4. It's assumed to grow with average wages until retirement.")
        }
      />
    </>
  );
}
