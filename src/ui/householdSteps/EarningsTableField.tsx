import Alert from "@mui/material/Alert";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import {
  readEarningsTable,
  type FlaggedEarningsTableRow,
  type YearMonth,
} from "@/engine";

/** The box for a person's earnings record, pasted or typed, above what the planner read from it. */
export function EarningsTableField({
  value,
  onChange,
  balanceDate,
  refusal,
}: {
  value: string;
  onChange: (value: string) => void;
  balanceDate: YearMonth;
  refusal: string | undefined;
}) {
  const {
    earningsRecord,
    missingYears,
    duplicateYears,
    flaggedEarningsTableRows,
  } = readEarningsTable(value, balanceDate);
  const yearsRead = [...earningsRecord.keys()];
  return (
    <>
      <TextField
        label="Earnings record"
        multiline
        minRows={4}
        maxRows={10}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        error={refusal !== undefined}
        helperText={
          <>
            {refusal}
            {refusal !== undefined && <br />}
            Copy the table from the{" "}
            <Link href={statementUrl} target="_blank" rel="noreferrer">
              Statement of Contributions
            </Link>{" "}
            in My Service Canada Account. Or type one "year amount" line per
            year.
          </>
        }
        // A row of the statement stays on one line, and the box scrolls sideways.
        slotProps={{ htmlInput: { wrap: "off" } }}
      />
      {flaggedEarningsTableRows.length > 0 && (
        <Alert severity="error">
          {flaggedEarningsTableRows.map((row) => (
            <Typography key={row.lineNumber} variant="body2">
              Line {row.lineNumber}
              {row.year !== null && `, ${String(row.year)}`}:{" "}
              {flaggedEarningsTableRowText(row)}
            </Typography>
          ))}
        </Alert>
      )}
      <Stack>
        {/* TODO(https://github.com/gartholomew/retirement-planning/issues/73): shortcut: leaves out the pension the record gives; show "CPP at 65" here. */}
        {value.trim() !== "" && yearsRead.length === 0 && (
          <Typography variant="body2">Years read: 0</Typography>
        )}
        {yearsRead.length > 0 && (
          <Typography variant="body2">
            Years read: {yearsRead.length}, from {Math.min(...yearsRead)} to{" "}
            {Math.max(...yearsRead)}
          </Typography>
        )}
        {missingYears.length > 0 && (
          <Typography variant="body2">
            Years missing, counted as zero: {missingYears.join(", ")}
          </Typography>
        )}
        {duplicateYears.length > 0 && (
          <Typography variant="body2">
            Years with more than one line, last line used:{" "}
            {duplicateYears.join(", ")}
          </Typography>
        )}
        {yearsRead.length === 0 && flaggedEarningsTableRows.length === 0 && (
          <Typography variant="body2">
            With no earnings record, every past year counts as zero.
          </Typography>
        )}
      </Stack>
    </>
  );
}

/** The planner's words for why it can't read a row. */
function flaggedEarningsTableRowText({
  reason,
}: FlaggedEarningsTableRow): string {
  switch (reason.kind) {
    case "unreadableYear":
      return "doesn't start with a year";
    case "yearOutOfRange":
      return `isn't a year from ${String(reason.earliest)} to ${String(reason.latest)}`;
    case "unexpectedAmountCount":
      return reason.found === 1
        ? `1 dollar amount where the statement has ${String(reason.expected)}. If it was typed in, leave out the cents.`
        : `${String(reason.found)} dollar amounts where the statement has ${String(reason.expected)}`;
    case "unreadableAmount":
      return "has an amount that can't be read";
  }
}

const statementUrl =
  "https://srv136.services.gc.ca/sc/msca-mdsc/portal-portail/pro/socv-vecc/socv/earnings-contributions?view";
