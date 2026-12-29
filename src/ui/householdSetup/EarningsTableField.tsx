import Alert from "@mui/material/Alert";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import {
  cppAt65,
  readEarningsTable,
  type FlaggedEarningsTableRow,
  type YearMonth,
} from "@/engine";
import { dollars } from "@/ui/dollarFormat";

/** The box for a person's earnings record, pasted or typed, above what the planner read from it and the CPP at 65 it gives. */
export function EarningsTableField({
  value,
  onChange,
  born,
  balanceDate,
  refusalText,
}: {
  value: string;
  onChange: (value: string) => void;
  born: YearMonth | null;
  balanceDate: YearMonth;
  refusalText: string | undefined;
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
        error={refusalText !== undefined}
        helperText={
          <>
            {refusalText}
            {refusalText !== undefined && <br />}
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
        {/* A row the planner can't read would leave its year's earnings out of the pension. */}
        {born &&
          yearsRead.length > 0 &&
          flaggedEarningsTableRows.length === 0 && (
            <>
              <Typography variant="body2">
                CPP at 65:{" "}
                {dollars.format(cppAt65({ born, earningsRecord, balanceDate }))}{" "}
                a month
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Compare it with the age-65 estimate in My Service Canada
                Account.
              </Typography>
            </>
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
