import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Paper from "@mui/material/Paper";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { partners, type FieldPath, type PersonDraft } from "@/engine";
import { dollarFormat } from "@/ui/dollarFormat";
import type { StepProps } from "@/ui/householdSteps/topics";
import { personLabel, personPath } from "@/ui/householdSteps/householdDraft";
import { MonthField } from "@/ui/MonthField";
import { NumberField } from "@/ui/NumberField";

/** Each person's name, birth month, and whether and what they're paid. */
export function AgesAndPayStep({ draft, onDraftChange, refusalAt }: StepProps) {
  return (
    <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
      {partners.map((partner) => {
        const person = draft.people[partner];
        const setPerson = (facts: Partial<PersonDraft>) => {
          onDraftChange({
            ...draft,
            people: { ...draft.people, [partner]: { ...person, ...facts } },
          });
        };
        const refusal = (field: FieldPath<PersonDraft>) =>
          refusalAt(personPath(partner, field));
        const headingId = `${partner}-person`;
        const retiredHelpId = `${partner}-retired-help`;
        return (
          <Paper
            key={partner}
            variant="outlined"
            role="group"
            aria-labelledby={headingId}
            sx={{ p: 2, flex: 1, minWidth: 0 }}
          >
            <Typography
              variant="h6"
              component="h2"
              id={headingId}
              sx={{ mb: 2 }}
            >
              {personLabel(draft, partner)}
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="First name or nickname"
                value={person.name}
                onChange={(event) => {
                  setPerson({ name: event.target.value });
                }}
                error={refusal("name") !== undefined}
                helperText={refusal("name")}
              />
              <MonthField
                label="Born"
                value={person.born}
                onChange={(born) => {
                  setPerson({ born });
                }}
                refusal={refusal("born")}
              />
              <FormControl error={refusal("retired") !== undefined}>
                <RadioGroup
                  aria-label="Working or retired"
                  aria-describedby={retiredHelpId}
                  value={person.retired ? "retired" : "working"}
                  onChange={(event) => {
                    setPerson({ retired: event.target.value === "retired" });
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
                  {refusal("retired")}
                </FormHelperText>
              </FormControl>
              <NumberField
                label={
                  person.retired
                    ? "Annual gross part-time pay"
                    : "Annual gross pay"
                }
                value={person.pay}
                onValueChange={(pay) => {
                  setPerson({ pay });
                }}
                format={dollarFormat}
                min={0}
                step={1_000}
                error={refusal("pay") !== undefined}
                helperText={
                  refusal("pay") ??
                  (person.retired
                    ? "Leave blank if not working. Each scenario sets how many more years it lasts."
                    : "Like you'd see on a T4. It's assumed to grow with average wages until retirement.")
                }
              />
            </Stack>
          </Paper>
        );
      })}
    </Stack>
  );
}
