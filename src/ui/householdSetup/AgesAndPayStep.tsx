import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import TextField from "@mui/material/TextField";
import { DollarField } from "@/ui/householdSetup/DollarField";
import { MonthField } from "@/ui/householdSetup/MonthField";
import {
  PersonGroups,
  type PersonFieldsProps,
} from "@/ui/householdSetup/PersonGroups";
import type { StepProps } from "@/ui/householdSetup/topicContents";

/** Each person's name, birth month, and whether and what they're paid. */
export function AgesAndPayStep(props: StepProps) {
  return <PersonGroups {...props} Fields={AgesAndPayFields} />;
}

function AgesAndPayFields({
  partnerKey,
  person,
  onPersonChange,
  refusalTextAt,
}: PersonFieldsProps) {
  const retiredHelpId = `${partnerKey}-retired-help`;
  return (
    <>
      <TextField
        label="First name or nickname"
        value={person.name}
        onChange={(event) => {
          onPersonChange({ name: event.target.value });
        }}
        error={refusalTextAt("name") !== undefined}
        helperText={refusalTextAt("name")}
      />
      <MonthField
        label="Born"
        value={person.born}
        onChange={(born) => {
          onPersonChange({ born });
        }}
        refusalText={refusalTextAt("born")}
      />
      <FormControl error={refusalTextAt("isRetired") !== undefined}>
        <RadioGroup
          aria-label="Working or retired"
          aria-describedby={retiredHelpId}
          value={person.isRetired ? "retired" : "working"}
          onChange={(event) => {
            onPersonChange({ isRetired: event.target.value === "retired" });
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
          {refusalTextAt("isRetired")}
        </FormHelperText>
      </FormControl>
      <DollarField
        label={
          person.isRetired ? "Annual gross part-time pay" : "Annual gross pay"
        }
        value={person.pay}
        onChange={(pay) => {
          onPersonChange({ pay });
        }}
        refusalText={refusalTextAt("pay")}
        helperText={
          person.isRetired
            ? "Leave blank if not working. Each scenario sets how many more years it lasts."
            : "Like you'd see on a T4. Assumed to grow with average wages until retirement."
        }
      />
    </>
  );
}
